import { TestBed } from '@angular/core/testing';
import { NonNullableFormBuilder } from '@angular/forms';
import { buildMissionForm, buildObjective, fillMissionForm, ruleError, toMissionInput } from './mission-form';
import { availableActions } from './mission-status';
import type { MissionDetail } from './missions.api';

// R02 (P1): the form rules and mappings of the mission pages, and the buttons of each state.

function setup() {
  const fb = TestBed.inject(NonNullableFormBuilder);
  const form = buildMissionForm(fb);
  form.patchValue({
    title: 'The lost fountain',
    teaser: 'Find it',
    description: 'Walk around',
    categoryId: 'c1',
  });
  return { fb, form };
}

describe('mission form', () => {
  it('is valid with the required fields, and maps empty optional fields to null', () => {
    const { form } = setup();
    expect(form.valid).toBe(true);
    expect(toMissionInput(form)).toMatchObject({
      title: 'The lost fountain',
      mode: 'ORDINARY',
      timeLimitSec: null,
      location: null,
      conditions: null,
      minTeamSize: null,
      maxParticipants: null,
      maxAttempts: 1,
      objectives: [],
    });
  });

  it('M1: a secret mission needs a time limit, sent in seconds', () => {
    const { form } = setup();
    form.patchValue({ mode: 'SECRET_TIMED' });
    expect(ruleError(form, 'timeLimitSec')).toBe('is required for a SECRET_TIMED mission');
    form.patchValue({ timeLimitMin: 30 });
    expect(form.valid).toBe(true);
    expect(toMissionInput(form).timeLimitSec).toBe(1800);
  });

  it('M2: latitude and longitude come together, with the place name', () => {
    const { form } = setup();
    form.patchValue({ lat: 40.85 });
    expect(ruleError(form, 'location')).toBe('needs both lat and lng');
    form.patchValue({ lng: 14.27, placeName: ' Piazza ' });
    expect(toMissionInput(form).location).toEqual({ lat: 40.85, lng: 14.27, placeName: 'Piazza' });
  });

  it('M3: team sizes only for TEAM missions, and consistent', () => {
    const { form } = setup();
    form.patchValue({ minTeamSize: 3 });
    expect(toMissionInput(form).minTeamSize).toBeNull(); // ignored for INDIVIDUAL
    form.patchValue({ participationType: 'TEAM' });
    expect(ruleError(form, 'participationType')).not.toBeNull();
    form.patchValue({ minTeamSize: 3, maxTeamSize: 2, minContributors: 4 });
    expect(ruleError(form, 'minTeamSize')).not.toBeNull();
    expect(ruleError(form, 'minContributors')).not.toBeNull();
    form.patchValue({ maxTeamSize: 4, minContributors: 2 });
    expect(form.valid).toBe(true);
  });

  it('O2: a new ANSWER objective needs its answer; a stored one does not, and is sent with its id only', () => {
    const { fb, form } = setup();
    const fresh = buildObjective(fb, { title: 'Q', description: 'Q?', verificationType: 'ANSWER' });
    form.controls.objectives.push(fresh);
    expect(form.valid).toBe(false);
    fresh.patchValue({ answer: ' Vesuvio ' });
    expect(form.valid).toBe(true);
    const stored = buildObjective(fb, {
      id: 'o1',
      title: 'Q2',
      description: 'Q?',
      verificationType: 'ANSWER',
      hasStoredAnswer: true,
    });
    form.controls.objectives.push(stored);
    expect(form.valid).toBe(true);
    expect(toMissionInput(form).objectives).toEqual([
      { title: 'Q', description: 'Q?', verificationType: 'ANSWER', answer: 'Vesuvio', points: 10 },
      { id: 'o1', title: 'Q2', description: 'Q?', verificationType: 'ANSWER', points: 10 },
    ]);
  });

  it('fills the edit form from the server, with stored answers marked as kept', () => {
    const { fb, form } = setup();
    const detail = {
      id: 'm1',
      title: 'Secret castle',
      teaser: 'Three riddles',
      description: 'Go',
      category: { id: 'c2', name: 'Puzzle' },
      mode: 'SECRET_TIMED',
      timeLimitSec: 1800,
      location: { lat: 40.83, lng: 14.25, placeName: 'Lungomare', approximate: false },
      conditions: null,
      visibility: 'PUBLIC',
      participationType: 'INDIVIDUAL',
      minTeamSize: null,
      maxTeamSize: null,
      minContributors: null,
      maxParticipants: 5,
      maxAttempts: 2,
      objectives: [
        {
          id: 'o1',
          position: 1,
          title: 'Volcano',
          description: 'Which?',
          verificationType: 'ANSWER',
          points: 20,
        },
      ],
    } as unknown as MissionDetail;
    fillMissionForm(form, fb, detail);
    expect(form.getRawValue()).toMatchObject({
      timeLimitMin: 30,
      lat: 40.83,
      placeName: 'Lungomare',
      maxAttempts: 2,
    });
    expect(form.controls.objectives.at(0).getRawValue()).toMatchObject({
      id: 'o1',
      hasStoredAnswer: true,
      answer: '',
    });
    expect(form.valid).toBe(true);
  });
});

describe('mission form, fixes from the review of #116', () => {
  it('team sizes left after switching back to single players do not keep the form invalid', () => {
    const { form } = setup();
    form.patchValue({ participationType: 'TEAM' });
    form.patchValue({ minTeamSize: 9 }); // above the maximum of 6
    expect(form.valid).toBe(false);
    form.patchValue({ participationType: 'INDIVIDUAL' });
    expect(form.controls.minTeamSize.disabled).toBe(true);
    expect(form.valid).toBe(true);
    form.patchValue({ participationType: 'TEAM' });
    expect(form.controls.minTeamSize.enabled).toBe(true);
  });

  it('a place name without a point asks for the point instead of being dropped', () => {
    const { form } = setup();
    form.patchValue({ placeName: 'Lungomare' });
    expect(ruleError(form, 'placeName')).toContain('needs a point');
    form.patchValue({ lat: 40.83, lng: 14.25 });
    expect(ruleError(form, 'placeName')).toBeNull();
  });
});

describe('mission actions (A-05)', () => {
  it('the author gets the actions of each state', () => {
    expect(availableActions('DRAFT', true)).toEqual(['edit', 'publish', 'duplicate', 'delete']);
    expect(availableActions('PUBLISHED', true)).toEqual(['edit', 'close', 'duplicate']);
    expect(availableActions('CLOSED', true)).toEqual(['archive', 'duplicate']);
    expect(availableActions('ARCHIVED', true)).toEqual(['duplicate']);
  });

  it('an admin who is not the author may only close and archive', () => {
    expect(availableActions('PUBLISHED', false)).toEqual(['close']);
    expect(availableActions('CLOSED', false)).toEqual(['archive']);
    expect(availableActions('DRAFT', false)).toEqual([]);
  });
});
