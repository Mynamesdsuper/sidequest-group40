import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { fieldErrors } from '../../core/auth';
import { MapPicker, type MapPoint } from '../../shared/map';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { FormField } from '../../shared/ui/form-field';
import { LoadingSpinner } from '../../shared/ui/loading-spinner';
import { PageHeader } from '../../shared/ui/page-header';
import { ToastService } from '../../shared/ui/toast.service';
import {
  MAX_OBJECTIVES,
  backendFieldKey,
  buildMissionForm,
  buildObjective,
  fillMissionForm,
  ruleError,
  toMissionInput,
  type ObjectiveGroup,
} from './mission-form';
import { MissionsApi, type Category, type MissionDetail } from './missions.api';

/**
 * Create a DRAFT mission, or edit one (R02, A-06). Route /missions/new, or /missions/:id/edit with the `id` input
 * (withComponentInputBinding). Field errors come from the client rules first, then from the backend
 * (VALIDATION_ERROR or MISSION_LOCKED details.fields), shown next to the same field.
 */
@Component({
  selector: 'app-mission-form-page',
  imports: [ReactiveFormsModule, RouterLink, PageHeader, FormField, ErrorBanner, LoadingSpinner, MapPicker],
  templateUrl: './mission-form-page.html',
  styles: `
    form {
      display: grid;
      gap: var(--space-5);
      max-width: 48rem;
    }
    fieldset {
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md, 0.5rem);
      padding: var(--space-4);
      display: grid;
      gap: var(--space-3);
      margin: 0;
    }
    legend {
      font-weight: 600;
      padding-inline: var(--space-2);
    }
    .row {
      display: grid;
      gap: var(--space-3);
      grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    }
    .error {
      color: var(--color-danger);
    }
    .objective {
      border-inline-start: 3px solid var(--color-primary);
    }
    .radios {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-4);
    }
    .radios label {
      display: flex;
      gap: var(--space-2);
      align-items: center;
      font-weight: 400;
    }
  `,
})
export class MissionFormPage implements OnInit {
  /** From the route (/missions/:id/edit); empty on /missions/new. */
  readonly id = input<string>();

  private readonly api = inject(MissionsApi);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly categories = signal<Category[]>([]);
  protected readonly categoriesError = signal(false);
  protected readonly form = buildMissionForm(this.fb);
  protected readonly maxObjectives = MAX_OBJECTIVES;

  protected readonly mission = signal<MissionDetail | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly serverErrors = signal<Record<string, string>>({});
  protected readonly formError = signal<string | null>(null);

  protected readonly editing = computed(() => !!this.id());
  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly point = computed<MapPoint | null>(() => {
    const v = this.value();
    return v.lat != null && v.lng != null ? { lat: v.lat, lng: v.lng } : null;
  });
  protected readonly isSecret = computed(() => this.value().mode === 'SECRET_TIMED');
  protected readonly isTeam = computed(() => this.value().participationType === 'TEAM');

  ngOnInit(): void {
    this.loadCategories();
    if (this.editing()) this.load();
  }

  /** A failed request shows a message with Retry, instead of an error thrown in the template (review of #116). */
  protected loadCategories(): void {
    this.categoriesError.set(false);
    this.api.categories().subscribe({
      next: (list) => this.categories.set(list),
      error: () => this.categoriesError.set(true),
    });
  }

  protected get objectives(): FormArray<ObjectiveGroup> {
    return this.form.controls.objectives;
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.api.get(this.id()!).subscribe({
      next: (m) => {
        this.mission.set(m);
        fillMissionForm(this.form, this.fb, m);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('This mission does not exist, or you cannot edit it.');
        this.loading.set(false);
      },
    });
  }

  protected addObjective(): void {
    if (this.objectives.length < MAX_OBJECTIVES) this.objectives.push(buildObjective(this.fb));
  }

  protected removeObjective(i: number): void {
    this.objectives.removeAt(i);
  }

  protected moveObjective(i: number, delta: -1 | 1): void {
    const j = i + delta;
    if (j < 0 || j >= this.objectives.length) return;
    const control = this.objectives.at(i);
    this.objectives.removeAt(i);
    this.objectives.insert(j, control);
  }

  protected pick(p: MapPoint): void {
    this.form.patchValue({ lat: p.lat, lng: p.lng });
  }

  protected clearLocation(): void {
    this.form.patchValue({ lat: null, lng: null, placeName: '' });
  }

  /** Server error first (it is the authority), then the client rule, then the control's own validator. */
  protected error(field: string): string | null {
    const server = this.serverErrors()[field];
    if (server) return server;
    if (!this.submitted()) return null;
    const rule = ruleError(this.form, field);
    if (rule) return rule;
    const control = this.form.get(field);
    return control?.invalid ? describe(control.errors) : null;
  }

  protected objectiveError(i: number, field: string): string | null {
    const server = this.serverErrors()[`objectives[${i}].${field}`];
    if (server) return server;
    if (!this.submitted()) return null;
    const group = this.objectives.at(i);
    if (field === 'answer' && group.errors?.['answerRequired']) return 'is required for an ANSWER objective';
    const control = group.get(field);
    return control?.invalid ? describe(control.errors) : null;
  }

  protected save(): void {
    this.submitted.set(true);
    this.serverErrors.set({});
    this.formError.set(null);
    if (this.form.invalid) {
      this.formError.set('Some fields need your attention.');
      return;
    }
    this.saving.set(true);
    const input = toMissionInput(this.form);
    const current = this.mission();
    const request = current
      ? this.api.update(current.id, input, current.version ?? 0)
      : this.api.create(input);
    request.subscribe({
      next: (m) => {
        this.saving.set(false);
        this.toasts.success(current ? 'Mission saved.' : 'Draft created.');
        void this.router.navigate(['/missions', m.id]);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const { fields, code, message } = fieldErrors(err);
        this.serverErrors.set(
          Object.fromEntries(Object.entries(fields).map(([k, v]) => [backendFieldKey(k), v])),
        );
        if (code === 'VERSION_CONFLICT')
          this.formError.set('Somebody changed this mission in the meantime. Reload it and try again.');
        else if (code === 'MISSION_LOCKED')
          this.formError.set('Somebody already accepted this mission: some fields can no longer change.');
        else this.formError.set(message);
      },
    });
  }
}

function describe(errors: Record<string, unknown> | null): string | null {
  if (!errors) return null;
  if (errors['required']) return 'is required';
  if (errors['minlength'])
    return `must be at least ${(errors['minlength'] as { requiredLength: number }).requiredLength} characters`;
  if (errors['maxlength'])
    return `must be at most ${(errors['maxlength'] as { requiredLength: number }).requiredLength} characters`;
  if (errors['min']) return `must be at least ${(errors['min'] as { min: number }).min}`;
  if (errors['max']) return `must be at most ${(errors['max'] as { max: number }).max}`;
  return 'is not valid';
}
