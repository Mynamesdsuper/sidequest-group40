import bcrypt from 'bcryptjs';
import { OptimisticLockError, type Transaction } from 'sequelize';
import type { Clock } from '../../../shared/clock';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../../shared/errors';
import type { EventBus } from '../../../shared/events';
import { toLimitOffset, toPage, type Page } from '../../../shared/http/pagination';
import type { ParticipationQueryPort, Viewer } from '../../../shared/ports';
import type { UserSummary } from '../../users';
import type { EditableMission, EditPolicy } from '../domain/edit-policy';
import type { MissionAction, MissionLifecycle } from '../domain/mission-lifecycle';
import { normalizeAnswer, type MissionRules, type MissionSettings } from '../domain/mission-rules';
import type { ViewerFacts, VisibilityPolicy } from '../domain/visibility-policy';
import {
  toCategoryDto,
  toMissionDetailDto,
  toMissionInternal,
  toMissionSummaryDto,
  type CategoryDto,
  type CreateMissionBody,
  type MissionDetailDto,
  type MissionInternal,
  type MissionSummaryDto,
  type ObjectiveInput,
  type UpdateMissionBody,
} from '../dto/mission.dto';
import type { Mission, Objective } from '../models';
import type { MissionRepository, MissionValues, NewObjective } from './mission.repository';

/** bcrypt cost for objective answers: the same as the passwords (A-02). */
const ANSWER_HASH_COST = 10;

/** Objective points when the author does not choose (data model default). */
const DEFAULT_POINTS = 10;

/**
 * "Is anybody still playing this mission?" (A-05: archive only without ACTIVE or SUBMITTED participations).
 * The participations belong to `participations` (P2, R04), and ParticipationQueryPort has no such question yet:
 * the check is injected (Strategy), and the default answers "nobody", which is true until R04 exists.
 */
export interface RunningParticipationsCheck {
  hasRunning(missionId: string): Promise<boolean>;
}
export const nobodyRunning: RunningParticipationsCheck = { hasRunning: async () => false };

export interface MissionServiceDeps {
  missions: MissionRepository;
  lifecycle: MissionLifecycle;
  rules: MissionRules;
  editPolicy: EditPolicy;
  visibility: VisibilityPolicy;
  events: Pick<EventBus, 'publish'>;
  clock: Clock;
  /** Read at each call (getPort), so the strategy bound later by R04 is used. */
  participations: () => ParticipationQueryPort;
  /** users.getSummaries: author nicknames, through the public API of `users`. */
  authors: (ids: string[]) => Promise<Map<string, UserSummary>>;
  running?: RunningParticipationsCheck;
}

/**
 * Missions: creation, editing, lifecycle and detail (R02, A-05, A-06, A-07, A-16). Authorization is checked here,
 * not only in the routes, always in the same order: first "can the viewer see it?" (no: 404, so a hidden mission
 * does not leak), then "may the viewer do this?" (no: 403).
 */
export class MissionService {
  constructor(private readonly d: MissionServiceDeps) {}

  // --- Reading ---------------------------------------------------------------------------------------------

  async listCategories(): Promise<CategoryDto[]> {
    return (await this.d.missions.listCategories()).map(toCategoryDto);
  }

  /** Guests allowed. SECRET_TIMED: the preview without objectives unless author, admin or engaged (A-07). */
  async getDetail(id: string, viewer: Viewer | null): Promise<MissionDetailDto> {
    const mission = await this.d.missions.findById(id);
    const facts = mission ? await this.factsAbout(mission, viewer) : null;
    if (!mission || !facts || !this.d.visibility.canSee(mission, viewer, facts))
      throw new NotFoundError('Mission not found');
    return this.toDetail(mission, viewer, facts);
  }

  /** Public API (decision 4): the author's missions, every state, for "My missions" and the dashboard. */
  async listByAuthor(authorId: string): Promise<MissionSummaryDto[]> {
    const missions = await this.d.missions.listByAuthor(authorId);
    const authors = await this.d.authors([authorId]);
    return missions.map((m) => toMissionSummaryDto(m, authors.get(authorId) ?? null, true));
  }

  /** GET /missions?mine=true (contract-change #115): the caller's missions, every state, exact location. */
  async listMine(viewer: Viewer, page = 1, pageSize?: number): Promise<Page<MissionSummaryDto>> {
    const { limit, offset } = toLimitOffset(page, pageSize);
    const { rows, count } = await this.d.missions.pageByAuthor(viewer.id, limit, offset);
    const author = (await this.d.authors([viewer.id])).get(viewer.id) ?? null;
    return toPage(
      rows.map((m) => toMissionSummaryDto(m, author, true)),
      count,
      page,
      limit,
    );
  }

  /** Public API: the same rule as GET /missions/{id} (A-16). */
  async canView(viewer: Viewer | null, missionId: string): Promise<boolean> {
    const mission = await this.d.missions.findById(missionId);
    if (!mission) return false;
    return this.d.visibility.canSee(mission, viewer, await this.factsAbout(mission, viewer));
  }

  /** For the allow-list (R07): 404 if the viewer cannot see the mission, 403 if not its author. */
  requireAuthor(viewer: Viewer, missionId: string): Promise<Mission> {
    return this.authorized(missionId, viewer, 'AUTHOR');
  }

  /** Public API (decision 1): the caller's transaction and row lock, objectives with answerHash. Server only. */
  async getForParticipation(
    missionId: string,
    opts: { transaction?: Transaction; lock?: boolean } = {},
  ): Promise<MissionInternal> {
    const mission = await this.d.missions.findById(missionId, opts);
    if (!mission) throw new NotFoundError('Mission not found');
    return toMissionInternal(mission);
  }

  // --- Creating and editing (A-06) -------------------------------------------------------------------------

  async create(viewer: Viewer, body: CreateMissionBody): Promise<MissionDetailDto> {
    const values: MissionValues = {
      authorId: viewer.id, // always the caller, never a client-sent id
      title: body.title,
      teaser: body.teaser,
      description: body.description,
      categoryId: body.categoryId,
      mode: body.mode,
      timeLimitSec: body.timeLimitSec ?? null,
      lat: body.location?.lat ?? null,
      lng: body.location?.lng ?? null,
      placeName: body.location?.placeName ?? null,
      conditions: body.conditions ?? null,
      visibility: body.visibility ?? 'PUBLIC',
      participationType: body.participationType ?? 'INDIVIDUAL',
      minTeamSize: body.minTeamSize ?? null,
      maxTeamSize: body.maxTeamSize ?? null,
      minContributors: body.minContributors ?? null,
      maxParticipants: body.maxParticipants ?? null,
      maxAttempts: body.maxAttempts ?? 1,
    };
    const objectives = body.objectives ?? [];
    this.checkRules(values as MissionSettings, objectives, new Map());
    await this.checkCategory(values.categoryId);
    const rows = await this.toNewObjectives(objectives, new Map());

    const id = await this.d.missions.inTransaction((t) => this.d.missions.create(values, rows, t));
    return this.ownerDetail(id, viewer);
  }

  async update(viewer: Viewer, id: string, body: UpdateMissionBody): Promise<MissionDetailDto> {
    const result = await this.d.missions.inTransaction(async (transaction) => {
      // FOR UPDATE: an acceptance (R04) locks the same row, so "started" cannot change under this edit.
      const mission = await this.authorized(id, viewer, 'AUTHOR', { transaction, lock: true });
      if (!this.d.lifecycle.canEdit(mission.status))
        throw new ConflictError(`A ${mission.status} mission cannot be edited`, 'INVALID_STATE');
      if (body.version !== mission.version)
        throw new ConflictError('The mission was changed in the meantime: reload it', 'VERSION_CONFLICT', {
          currentVersion: mission.version,
        });

      const current = editableOf(mission);
      const wanted = applyPatch(current, body);
      const existing = new Map((mission.objectives ?? []).map((o) => [o.id, o]));
      const objectivesChanged =
        body.objectives !== undefined && !sameObjectives(mission.objectives ?? [], body.objectives);

      const started =
        mission.status === 'PUBLISHED' && (await this.d.participations().hasStarted(mission.id));
      const decision = this.d.editPolicy.check(current, wanted, started, objectivesChanged);
      if (!decision.ok)
        throw new ConflictError(
          'Part of this mission is locked: somebody already accepted it',
          'MISSION_LOCKED',
          {
            fields: decision.fields,
          },
        );

      this.checkRules(wanted as unknown as MissionSettings, body.objectives ?? [], existing);
      if (wanted.categoryId !== current.categoryId) await this.checkCategory(wanted.categoryId);

      const changes = changedFields(current, wanted);
      if (Object.keys(changes).length || objectivesChanged) {
        // Even a change of the objectives alone must bump `version`, so a stale form cannot overwrite them.
        mission.set(changes as Partial<Mission>);
        mission.changed('updatedAt', true);
        await this.saveWithLock(mission, transaction);
      }
      if (objectivesChanged)
        await this.d.missions.replaceObjectives(
          mission.id,
          await this.toNewObjectives(body.objectives!, existing),
          transaction,
        );
      return mission;
    });
    if (result.status === 'PUBLISHED')
      await this.d.events.publish('mission.updated', { missionId: result.id, authorId: result.authorId });
    return this.ownerDetail(result.id, viewer);
  }

  async remove(viewer: Viewer, id: string): Promise<void> {
    await this.d.missions.inTransaction(async (transaction) => {
      const mission = await this.authorized(id, viewer, 'AUTHOR', { transaction, lock: true });
      if (!this.d.lifecycle.canDelete(mission.status))
        throw new ConflictError('Only a DRAFT mission can be deleted', 'INVALID_STATE');
      await this.d.missions.removeAllGrants(mission.id, transaction); // RESTRICTED drafts may have an allow-list
      await mission.destroy({ transaction }); // the objectives go with it (ON DELETE CASCADE)
    });
  }

  /** A-13: a copy of any of the author's missions, as a new DRAFT (also the way to "reopen" an ARCHIVED one). */
  async duplicate(viewer: Viewer, id: string): Promise<MissionDetailDto> {
    const source = await this.authorized(id, viewer, 'AUTHOR');
    const values: MissionValues = { ...editableOf(source), authorId: source.authorId };
    const objectives: NewObjective[] = [...(source.objectives ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((o) => ({
        position: o.position,
        title: o.title,
        description: o.description,
        verificationType: o.verificationType,
        answerHash: o.answerHash, // the hash is copied: the plain answer is not known to the server
        points: o.points,
      }));
    const copyId = await this.d.missions.inTransaction((t) => this.d.missions.create(values, objectives, t));
    return this.ownerDetail(copyId, viewer);
  }

  // --- Lifecycle (A-05) -------------------------------------------------------------------------------------

  async publish(viewer: Viewer, id: string): Promise<MissionDetailDto> {
    const mission = await this.d.missions.inTransaction(async (transaction) => {
      const m = await this.authorized(id, viewer, 'AUTHOR', { transaction, lock: true });
      const next = this.nextState(m, 'PUBLISH');
      if (!m.objectives?.length)
        throw new ValidationError(
          'A mission needs at least one objective to be published',
          {},
          'NO_OBJECTIVES',
        );
      m.set({ status: next, publishedAt: this.d.clock.now() });
      return this.saveWithLock(m, transaction);
    });
    await this.d.events.publish('mission.published', { missionId: mission.id, authorId: mission.authorId });
    return this.ownerDetail(mission.id, viewer);
  }

  /** Author or admin. Running participations continue (A-05); new acceptances stop (R04 checks the status). */
  async close(viewer: Viewer, id: string): Promise<MissionDetailDto> {
    const mission = await this.changeState(viewer, id, 'CLOSE');
    await this.d.events.publish('mission.closed', {
      missionId: mission.id,
      authorId: mission.authorId,
      by: viewer.id === mission.authorId ? 'AUTHOR' : 'ADMIN',
    });
    return this.ownerDetail(mission.id, viewer);
  }

  async archive(viewer: Viewer, id: string): Promise<MissionDetailDto> {
    const mission = await this.changeState(viewer, id, 'ARCHIVE', async (m) => {
      if (await (this.d.running ?? nobodyRunning).hasRunning(m.id))
        throw new ConflictError(
          'Somebody is still playing this mission: wait for the running participations to end',
          'HAS_ACTIVE_PARTICIPATIONS',
        );
    });
    return this.ownerDetail(mission.id, viewer);
  }

  /**
   * A-04: when an author is suspended, their PUBLISHED missions are closed (running participations continue).
   * Called by the subscriber of user.sessions.revoked with reason SUSPENDED (contract-change #98). Idempotent:
   * only missions still PUBLISHED change, so a repeated event closes nothing twice.
   */
  async closeMissionsOfSuspendedAuthor(authorId: string): Promise<number> {
    let closed = 0;
    for (const id of await this.d.missions.publishedIdsOfAuthor(authorId)) {
      const mission = await this.d.missions.inTransaction(async (transaction) => {
        const m = await this.d.missions.findById(id, { transaction, lock: true });
        if (m?.status !== 'PUBLISHED') return null;
        m.set({ status: 'CLOSED' });
        return this.saveWithLock(m, transaction);
      });
      if (mission) {
        closed += 1;
        await this.d.events.publish('mission.closed', { missionId: id, authorId, by: 'SUSPENSION' });
      }
    }
    return closed;
  }

  // --- Helpers ----------------------------------------------------------------------------------------------

  private async changeState(
    viewer: Viewer,
    id: string,
    action: MissionAction,
    guard?: (m: Mission) => Promise<void>,
  ): Promise<Mission> {
    return this.d.missions.inTransaction(async (transaction) => {
      const m = await this.authorized(id, viewer, 'AUTHOR_OR_ADMIN', { transaction, lock: true });
      const next = this.nextState(m, action);
      if (guard) await guard(m);
      m.set({ status: next });
      return this.saveWithLock(m, transaction);
    });
  }

  private nextState(m: Mission, action: MissionAction) {
    const next = this.d.lifecycle.next(m.status, action);
    if (!next) throw new ConflictError(`A ${m.status} mission cannot do ${action}`, 'INVALID_STATE');
    return next;
  }

  /** 404 first (cannot see it), then 403 (sees it, but may not act on it). */
  private async authorized(
    id: string,
    viewer: Viewer,
    who: 'AUTHOR' | 'AUTHOR_OR_ADMIN',
    opts: { transaction?: Transaction; lock?: boolean } = {},
  ): Promise<Mission> {
    const mission = await this.d.missions.findById(id, opts);
    if (!mission || !this.d.visibility.canSee(mission, viewer, await this.factsAbout(mission, viewer)))
      throw new NotFoundError('Mission not found');
    const isAuthor = mission.authorId === viewer.id;
    const allowed = who === 'AUTHOR' ? isAuthor : isAuthor || viewer.role === 'ADMIN';
    if (!allowed)
      throw new ForbiddenError(
        who === 'AUTHOR' ? 'Only the author can do this' : 'Only the author or an admin can do this',
      );
    return mission;
  }

  /** The database facts the VisibilityPolicy needs; queried only when they can change the answer. */
  private async factsAbout(mission: Mission, viewer: Viewer | null): Promise<ViewerFacts> {
    if (!viewer || this.d.visibility.isOwnerOrAdmin(mission, viewer))
      return { hasGrant: false, engaged: false };
    const [hasGrant, engaged] = await Promise.all([
      mission.visibility === 'RESTRICTED' ? this.d.missions.hasGrant(mission.id, viewer.id) : false,
      this.d.participations().isUserEngaged(mission.id, viewer.id),
    ]);
    return { hasGrant, engaged };
  }

  private async toDetail(
    mission: Mission,
    viewer: Viewer | null,
    facts: ViewerFacts,
  ): Promise<MissionDetailDto> {
    const authors = await this.d.authors([mission.authorId]);
    return toMissionDetailDto(mission, authors.get(mission.authorId) ?? null, {
      full: this.d.visibility.seesObjectives(mission, viewer, facts),
      owner: this.d.visibility.isOwnerOrAdmin(mission, viewer),
    });
  }

  private async ownerDetail(id: string, viewer: Viewer): Promise<MissionDetailDto> {
    const mission = await this.d.missions.findById(id);
    if (!mission) throw new NotFoundError('Mission not found');
    return this.toDetail(mission, viewer, { hasGrant: false, engaged: false });
  }

  private async saveWithLock(mission: Mission, transaction: Transaction): Promise<Mission> {
    try {
      return await mission.save({ transaction });
    } catch (err) {
      if (err instanceof OptimisticLockError)
        throw new ConflictError('The mission was changed in the meantime: reload it', 'VERSION_CONFLICT');
      throw err;
    }
  }

  private checkRules(
    settings: MissionSettings,
    objectives: ObjectiveInput[],
    existing: Map<string, Objective>,
  ) {
    const errors = this.d.rules.check(
      settings,
      objectives.map((o) => ({
        verificationType: o.verificationType,
        answer: o.answer,
        keepsAnswer: o.id !== undefined && existing.get(o.id)?.answerHash != null,
      })),
    );
    if (Object.keys(errors).length) throw new ValidationError('The request is not valid', { fields: errors });
  }

  private async checkCategory(id: string): Promise<void> {
    if (!(await this.d.missions.categoryExists(id)))
      throw new ValidationError('The request is not valid', {
        fields: { 'body.categoryId': 'is not a category' },
      });
  }

  /** Positions follow the order of the list (1, 2, 3, …); answers are normalized and hashed (A-10, O2). */
  private async toNewObjectives(
    input: ObjectiveInput[],
    existing: Map<string, Objective>,
  ): Promise<NewObjective[]> {
    return Promise.all(
      input.map(async (o, i) => {
        let answerHash: string | null = null;
        if (o.verificationType === 'ANSWER')
          answerHash =
            o.answer !== undefined
              ? await bcrypt.hash(normalizeAnswer(o.answer), ANSWER_HASH_COST)
              : (existing.get(o.id!)?.answerHash ?? null);
        return {
          position: i + 1,
          title: o.title,
          description: o.description,
          verificationType: o.verificationType,
          answerHash,
          points: o.points ?? DEFAULT_POINTS,
        };
      }),
    );
  }
}

// --- Pure helpers for PATCH ---------------------------------------------------------------------------------

function editableOf(m: Mission): EditableMission {
  return {
    title: m.title,
    teaser: m.teaser,
    description: m.description,
    conditions: m.conditions,
    categoryId: m.categoryId,
    mode: m.mode,
    timeLimitSec: m.timeLimitSec,
    lat: m.lat,
    lng: m.lng,
    placeName: m.placeName,
    visibility: m.visibility,
    participationType: m.participationType,
    minTeamSize: m.minTeamSize,
    maxTeamSize: m.maxTeamSize,
    minContributors: m.minContributors,
    maxParticipants: m.maxParticipants,
    maxAttempts: m.maxAttempts,
  };
}

/** The mission as it would be after the PATCH: sent fields replace, `cleared` fields become null. */
function applyPatch(current: EditableMission, body: UpdateMissionBody): EditableMission {
  const next: EditableMission = { ...current };
  const simple = [
    'title',
    'teaser',
    'description',
    'conditions',
    'categoryId',
    'mode',
    'timeLimitSec',
    'visibility',
    'participationType',
    'minTeamSize',
    'maxTeamSize',
    'minContributors',
    'maxParticipants',
    'maxAttempts',
  ] as const;
  for (const key of simple)
    if (body[key] !== undefined) (next as unknown as Record<string, unknown>)[key] = body[key];
  if (body.location) {
    next.lat = body.location.lat;
    next.lng = body.location.lng;
    next.placeName = body.location.placeName ?? null;
  }
  for (const key of body.cleared) {
    if (key === 'location') {
      next.lat = null;
      next.lng = null;
      next.placeName = null;
    } else (next as unknown as Record<string, unknown>)[key] = null;
  }
  return next;
}

function changedFields(current: EditableMission, wanted: EditableMission): Partial<EditableMission> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(wanted) as (keyof EditableMission)[])
    if (current[key] !== wanted[key]) out[key] = wanted[key];
  return out as Partial<EditableMission>;
}

/**
 * Same objectives, in the same order, with the same content? A new plain answer counts as a change, even if it
 * is the same text: the server cannot compare it without the hash, so retyping an answer is an edit.
 */
function sameObjectives(current: Objective[], input: ObjectiveInput[]): boolean {
  const sorted = [...current].sort((a, b) => a.position - b.position);
  if (sorted.length !== input.length) return false;
  return sorted.every((o, i) => {
    const n = input[i];
    return (
      n.id === o.id &&
      n.answer === undefined &&
      n.title === o.title &&
      n.description === o.description &&
      n.verificationType === o.verificationType &&
      (n.points ?? DEFAULT_POINTS) === o.points
    );
  });
}
