import type { Transaction } from 'sequelize';
import type { AccessSource } from '../../../shared/ports';
import { Category, Mission, MissionAccess, Objective, type VerificationType } from '../models';

/** An objective ready to be written: `answerHash` already computed by the service (O2). */
export interface NewObjective {
  position: number;
  title: string;
  description: string;
  verificationType: VerificationType;
  answerHash: string | null;
  points: number;
}

export type MissionValues = Omit<
  Mission['_creationAttributes'],
  'id' | 'status' | 'publishedAt' | 'version' | 'createdAt' | 'updatedAt'
>;

interface FindOptions {
  transaction?: Transaction;
  /** SELECT … FOR UPDATE on the mission row (A-06, A-18): edit and acceptance cannot interleave. */
  lock?: boolean;
}

const WITH_OBJECTIVES_AND_CATEGORY = [
  { model: Objective, as: 'objectives' },
  { model: Category, as: 'category' },
];

/**
 * Repository of the `missions` module: the only class that runs queries on its tables. The service holds the
 * rules; this class only reads and writes rows.
 */
export class MissionRepository {
  /** Runs `work` in one database transaction (commit on success, rollback on any error). */
  inTransaction<T>(work: (transaction: Transaction) => Promise<T>): Promise<T> {
    return Mission.sequelize!.transaction(work);
  }

  async findById(id: string, { transaction, lock = false }: FindOptions = {}): Promise<Mission | null> {
    if (!lock) return Mission.findByPk(id, { include: WITH_OBJECTIVES_AND_CATEGORY, transaction });
    // PostgreSQL refuses FOR UPDATE on the nullable side of an outer join: lock the mission row alone, then
    // read the objectives and the category in the same transaction.
    const mission = await Mission.findByPk(id, { transaction, lock: transaction?.LOCK.UPDATE });
    if (!mission) return null;
    return Mission.findByPk(id, { include: WITH_OBJECTIVES_AND_CATEGORY, transaction });
  }

  async create(values: MissionValues, objectives: NewObjective[], transaction: Transaction): Promise<string> {
    const mission = await Mission.create(values, { transaction });
    await this.writeObjectives(mission.id, objectives, transaction);
    return mission.id;
  }

  /** O1: the objectives are replaced as a whole, so UNIQUE (missionId, position) never conflicts on a reorder. */
  async replaceObjectives(
    missionId: string,
    objectives: NewObjective[],
    transaction: Transaction,
  ): Promise<void> {
    await Objective.destroy({ where: { missionId }, transaction });
    await this.writeObjectives(missionId, objectives, transaction);
  }

  private async writeObjectives(missionId: string, objectives: NewObjective[], transaction: Transaction) {
    if (objectives.length)
      await Objective.bulkCreate(
        objectives.map((o) => ({ ...o, missionId })),
        { transaction },
      );
  }

  async listByAuthor(authorId: string): Promise<Mission[]> {
    return Mission.findAll({
      where: { authorId },
      include: WITH_OBJECTIVES_AND_CATEGORY,
      order: [['updatedAt', 'DESC']],
    });
  }

  /** One page of the author's missions, newest change first. `distinct` counts missions, not joined objectives. */
  async pageByAuthor(
    authorId: string,
    limit: number,
    offset: number,
  ): Promise<{ rows: Mission[]; count: number }> {
    return Mission.findAndCountAll({
      where: { authorId },
      include: WITH_OBJECTIVES_AND_CATEGORY,
      order: [['updatedAt', 'DESC']],
      limit,
      offset,
      distinct: true,
    });
  }

  async publishedIdsOfAuthor(authorId: string): Promise<string[]> {
    const rows = await Mission.findAll({ where: { authorId, status: 'PUBLISHED' }, attributes: ['id'] });
    return rows.map((r) => r.id);
  }

  async hasGrant(missionId: string, userId: string): Promise<boolean> {
    return (await MissionAccess.count({ where: { missionId, userId } })) > 0;
  }

  /** The allow-list of a mission (R07), oldest grant first. */
  async listAccess(missionId: string): Promise<MissionAccess[]> {
    return MissionAccess.findAll({
      where: { missionId },
      order: [
        ['grantedAt', 'ASC'],
        ['source', 'ASC'],
      ],
    });
  }

  /** Adds the row (MA1: one per source); false if it was already there, so the caller can tell the two apart. */
  async addGrant(missionId: string, userId: string, source: AccessSource, grantedAt: Date): Promise<boolean> {
    const [, created] = await MissionAccess.findOrCreate({
      where: { missionId, userId, source },
      defaults: { missionId, userId, source, grantedAt },
    });
    return created;
  }

  /** Removes only the row of that source (MA1); false if there was none. */
  async removeGrant(missionId: string, userId: string, source: AccessSource): Promise<boolean> {
    return (await MissionAccess.destroy({ where: { missionId, userId, source } })) > 0;
  }

  /**
   * Deleting a draft: its allow-list goes with it, in the caller's transaction (the foreign key is ON DELETE RESTRICT,
   * so the rows must go first). No access event: a draft is seen by nobody but its author, and nobody plays it.
   */
  async removeAllGrants(missionId: string, transaction: Transaction): Promise<void> {
    await MissionAccess.destroy({ where: { missionId }, transaction });
  }

  async exists(missionId: string): Promise<boolean> {
    return (await Mission.count({ where: { id: missionId } })) > 0;
  }

  async listCategories(): Promise<Category[]> {
    return Category.findAll({ order: [['name', 'ASC']] });
  }

  async categoryExists(id: string): Promise<boolean> {
    return (await Category.count({ where: { id } })) > 0;
  }
}
