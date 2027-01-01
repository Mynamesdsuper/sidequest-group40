import {
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  Validators,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';
import type {
  MissionDetail,
  MissionInput,
  MissionMode,
  MissionVisibility,
  ParticipationType,
  VerificationType,
} from './missions.api';

// The create/edit form of a mission (R02): how it is built, its client-side rules, and the mapping from and to the
// backend shapes. Pure functions, unit-tested without a browser. The backend checks the same rules again
// (Validator + MissionRules + database CHECKs): these only give a quicker message.

export const MAX_OBJECTIVES = 20;
export const MAX_TEAM_SIZE = 6;

export type ObjectiveGroup = FormGroup<{
  id: FormControl<string>;
  title: FormControl<string>;
  description: FormControl<string>;
  verificationType: FormControl<VerificationType>;
  answer: FormControl<string>;
  points: FormControl<number>;
  /** True for an ANSWER objective loaded from the server: its answer is stored and need not be retyped. */
  hasStoredAnswer: FormControl<boolean>;
}>;

export function buildMissionForm(fb: NonNullableFormBuilder) {
  const form = fb.group(
    {
      title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      teaser: ['', [Validators.required, Validators.maxLength(280)]],
      description: ['', [Validators.required, Validators.maxLength(5000)]],
      categoryId: ['', Validators.required],
      mode: fb.control<MissionMode>('ORDINARY'),
      /** In minutes in the form; the backend stores seconds (60 .. 7 days). */
      timeLimitMin: fb.control<number | null>(null, [Validators.min(1), Validators.max(10080)]),
      lat: fb.control<number | null>(null, [Validators.min(-90), Validators.max(90)]),
      lng: fb.control<number | null>(null, [Validators.min(-180), Validators.max(180)]),
      placeName: ['', Validators.maxLength(120)],
      conditions: ['', Validators.maxLength(1000)],
      visibility: fb.control<MissionVisibility>('PUBLIC'),
      participationType: fb.control<ParticipationType>('INDIVIDUAL'),
      minTeamSize: fb.control<number | null>(null, [Validators.min(1), Validators.max(MAX_TEAM_SIZE)]),
      maxTeamSize: fb.control<number | null>(null, [Validators.min(1), Validators.max(MAX_TEAM_SIZE)]),
      minContributors: fb.control<number | null>(null, [Validators.min(1), Validators.max(MAX_TEAM_SIZE)]),
      maxParticipants: fb.control<number | null>(null, [Validators.min(1)]),
      maxAttempts: [1, [Validators.required, Validators.min(1), Validators.max(3)]],
      objectives: fb.array<ObjectiveGroup>([]),
    },
    { validators: missionRules },
  );
  syncTeamControls(form);
  form.controls.participationType.valueChanges.subscribe(() => syncTeamControls(form));
  return form;
}

export type MissionForm = ReturnType<typeof buildMissionForm>;

const TEAM_CONTROLS = ['minTeamSize', 'maxTeamSize', 'minContributors'] as const;

/**
 * The team sizes count only for a TEAM mission: otherwise they are disabled, so a value left there (even an invalid
 * one) does not keep the form invalid with no field marked (review of #116). `emitEvent: false` avoids a loop.
 */
export function syncTeamControls(form: MissionForm): void {
  const team = form.controls.participationType.value === 'TEAM';
  for (const name of TEAM_CONTROLS) {
    const control = form.controls[name];
    if (team) control.enable({ emitEvent: false });
    else control.disable({ emitEvent: false });
  }
  form.updateValueAndValidity({ emitEvent: false });
}

export function buildObjective(
  fb: NonNullableFormBuilder,
  value?: Partial<ReturnType<ObjectiveGroup['getRawValue']>>,
): ObjectiveGroup {
  return fb.group(
    {
      id: [value?.id ?? ''],
      title: [value?.title ?? '', [Validators.required, Validators.maxLength(120)]],
      description: [value?.description ?? '', [Validators.required, Validators.maxLength(2000)]],
      verificationType: fb.control<VerificationType>(value?.verificationType ?? 'SELF'),
      answer: [value?.answer ?? '', Validators.maxLength(200)],
      points: [value?.points ?? 10, [Validators.required, Validators.min(0), Validators.max(100)]],
      hasStoredAnswer: [value?.hasStoredAnswer ?? false],
    },
    { validators: answerRule },
  ) as ObjectiveGroup;
}

/** O2: a new ANSWER objective needs its answer (an existing one keeps the stored answer). */
function answerRule(group: AbstractControl): ValidationErrors | null {
  const v = (group as ObjectiveGroup).getRawValue();
  return v.verificationType === 'ANSWER' && !v.answer.trim() && !v.hasStoredAnswer
    ? { answerRequired: true }
    : null;
}

/** M1-M3 on the client: the same messages the backend sends, so the form shows them in the same place. */
function missionRules(control: AbstractControl): ValidationErrors | null {
  const v = (control as MissionForm).getRawValue();
  const errors: Record<string, string> = {};
  if (v.mode === 'SECRET_TIMED' && v.timeLimitMin === null)
    errors['timeLimitSec'] = 'is required for a SECRET_TIMED mission';
  if ((v.lat === null) !== (v.lng === null)) errors['location'] = 'needs both lat and lng';
  // A place name alone would be dropped when saving: ask for the point instead (review of #116).
  if (v.lat === null && v.lng === null && v.placeName.trim())
    errors['placeName'] = 'needs a point: click on the map or type the coordinates';
  if (v.participationType === 'TEAM') {
    const { minTeamSize: min, maxTeamSize: max, minContributors: c } = v;
    if (min === null || max === null || c === null)
      errors['participationType'] = 'a TEAM mission needs minTeamSize, maxTeamSize and minContributors';
    else {
      if (min > max) errors['minTeamSize'] = 'must not be greater than maxTeamSize';
      if (c > min) errors['minContributors'] = 'must not be greater than minTeamSize';
    }
  }
  return Object.keys(errors).length ? { rules: errors } : null;
}

/** The message of a rule of `missionRules` for one field, or null. */
export function ruleError(form: MissionForm, field: string): string | null {
  const rules = form.errors?.['rules'] as Record<string, string> | undefined;
  return rules?.[field] ?? null;
}

/** Form value -> request body. Team sizes only for TEAM; empty texts become null. */
export function toMissionInput(form: MissionForm): MissionInput {
  const v = form.getRawValue();
  const team = v.participationType === 'TEAM';
  const text = (s: string) => (s.trim() ? s.trim() : null);
  return {
    title: v.title.trim(),
    teaser: v.teaser.trim(),
    description: v.description.trim(),
    categoryId: v.categoryId,
    mode: v.mode,
    timeLimitSec: v.timeLimitMin === null ? null : Math.round(v.timeLimitMin * 60),
    location:
      v.lat === null || v.lng === null
        ? null
        : { lat: v.lat, lng: v.lng, ...(text(v.placeName) ? { placeName: v.placeName.trim() } : {}) },
    conditions: text(v.conditions),
    visibility: v.visibility,
    participationType: v.participationType,
    minTeamSize: team ? v.minTeamSize : null,
    maxTeamSize: team ? v.maxTeamSize : null,
    minContributors: team ? v.minContributors : null,
    maxParticipants: v.maxParticipants,
    maxAttempts: v.maxAttempts,
    objectives: v.objectives.map((o) => ({
      ...(o.id ? { id: o.id } : {}),
      title: o.title.trim(),
      description: o.description.trim(),
      verificationType: o.verificationType,
      ...(o.verificationType === 'ANSWER' && o.answer.trim() ? { answer: o.answer.trim() } : {}),
      points: o.points,
    })),
  };
}

/** Backend detail -> form value, for the edit page. Answers are never sent by the server (O2). */
export function fillMissionForm(form: MissionForm, fb: NonNullableFormBuilder, m: MissionDetail): void {
  form.patchValue({
    title: m.title,
    teaser: m.teaser,
    description: m.description ?? '',
    categoryId: m.category.id,
    mode: m.mode,
    timeLimitMin: m.timeLimitSec === null ? null : m.timeLimitSec / 60,
    lat: m.location?.lat ?? null,
    lng: m.location?.lng ?? null,
    placeName: m.location?.placeName ?? '',
    conditions: m.conditions ?? '',
    visibility: m.visibility,
    participationType: m.participationType,
    minTeamSize: m.minTeamSize,
    maxTeamSize: m.maxTeamSize,
    minContributors: m.minContributors,
    maxParticipants: m.maxParticipants,
    maxAttempts: m.maxAttempts,
  });
  const objectives = form.controls.objectives as FormArray<ObjectiveGroup>;
  objectives.clear();
  for (const o of m.objectives ?? [])
    objectives.push(
      buildObjective(fb, {
        id: o.id,
        title: o.title,
        description: o.description,
        verificationType: o.verificationType,
        points: o.points,
        hasStoredAnswer: o.verificationType === 'ANSWER',
      }),
    );
}

/** Backend field paths ("objectives[1].answer", "location") -> the same keys the template asks for. */
export function backendFieldKey(path: string): string {
  return path.replace(/^body\./, '');
}
