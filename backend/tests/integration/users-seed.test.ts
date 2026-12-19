import bcrypt from 'bcryptjs';
import { User } from '../../src/modules/users/models';
import { createSeeder } from '../../src/shared/db';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R01 (P1): seed 01-users creates the demo accounts of docs/design/scaffold-spec.md §7.6, used by the
// README, the E2E fixtures (e2e/fixtures/users.ts) and the seeds of the other modules.
createTestApp();

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterAll(closeDb);

describe('seed 01-users', () => {
  test('creates one admin and five users with the documented nicknames', async () => {
    const users = await User.findAll({ order: [['nickname', 'ASC']] });
    expect(users.map((u) => [u.nickname, u.role, u.status])).toEqual([
      ['admin', 'ADMIN', 'ACTIVE'],
      ['alice', 'USER', 'ACTIVE'],
      ['bob', 'USER', 'ACTIVE'],
      ['carol', 'USER', 'ACTIVE'],
      ['dave', 'USER', 'ACTIVE'],
      ['erin', 'USER', 'ACTIVE'],
    ]);
  });

  test('stores bcrypt hashes of the documented passwords, never the passwords', async () => {
    const admin = await User.findOne({ where: { nickname: 'admin' } });
    const alice = await User.findOne({ where: { nickname: 'alice' } });
    expect(admin?.passwordHash).not.toContain('Admin123!');
    expect(await bcrypt.compare('Admin123!', admin!.passwordHash)).toBe(true);
    expect(await bcrypt.compare('Password123!', alice!.passwordHash)).toBe(true);
    expect(await bcrypt.compare('wrong-password', alice!.passwordHash)).toBe(false);
  });

  test('is idempotent: running it again adds nobody', async () => {
    await createSeeder().up();
    expect(await User.count()).toBe(6);
  });
});
