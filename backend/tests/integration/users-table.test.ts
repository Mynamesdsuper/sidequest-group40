import { UniqueConstraintError, DatabaseError } from 'sequelize';
import { User } from '../../src/modules/users/models';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R01 (P1): the `Users` table enforces the frozen data model even if a service forgets a check.
// createTestApp() registers the models; the database is the real test database.
createTestApp();

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterAll(closeDb);

const valid = { email: 'table.test@example.com', passwordHash: 'x'.repeat(60), nickname: 'table_test' };

describe('Users table', () => {
  test('fills the defaults: database UUID, USER, ACTIVE, tokenVersion 0', async () => {
    const user = await User.create(valid);
    expect(user.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(user.role).toBe('USER');
    expect(user.status).toBe('ACTIVE');
    expect(user.tokenVersion).toBe(0);
  });

  test('email is unique without regard to case (G4)', async () => {
    await User.create(valid);
    await expect(
      User.create({ ...valid, email: 'Table.Test@EXAMPLE.com', nickname: 'other_nick' }),
    ).rejects.toBeInstanceOf(UniqueConstraintError);
  });

  test('nickname is unique without regard to case (G4)', async () => {
    await User.create(valid);
    await expect(
      User.create({ ...valid, email: 'other@example.com', nickname: 'TABLE_TEST' }),
    ).rejects.toBeInstanceOf(UniqueConstraintError);
  });

  test.each(['ab', 'with space', 'dash-not-allowed', 'a'.repeat(31)])(
    'refuses the nickname %p (U2: 3-30 letters, digits, underscore)',
    async (nickname) => {
      await expect(User.create({ ...valid, nickname })).rejects.toBeInstanceOf(DatabaseError);
    },
  );

  test('refuses a role or a status outside the allowed values (G3)', async () => {
    await expect(User.create({ ...valid, role: 'ROOT' as never })).rejects.toBeInstanceOf(DatabaseError);
    await expect(User.create({ ...valid, status: 'BANNED' as never })).rejects.toBeInstanceOf(DatabaseError);
  });
});
