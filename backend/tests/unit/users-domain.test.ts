import { ProfilePolicy } from '../../src/modules/users/domain/profile-policy';
import { NICKNAME_PATTERN } from '../../src/modules/users/models';

// R01 (P1): the profile editing rules, without database or HTTP.

const policy = new ProfilePolicy(NICKNAME_PATTERN);

describe('ProfilePolicy', () => {
  test('keeps only the fields sent and trims the text', () => {
    expect(policy.check({ city: '  Napoli ', bio: 'Hi' })).toEqual({
      ok: true,
      update: { city: 'Napoli', bio: 'Hi' },
    });
  });

  test('an empty string clears an optional field (null in the database)', () => {
    expect(policy.check({ fullName: '', bio: '   ', avatarUrl: '' })).toEqual({
      ok: true,
      update: { fullName: null, bio: null, avatarUrl: null },
    });
  });

  test('an empty body changes nothing', () => {
    expect(policy.check({})).toEqual({ ok: true, update: {} });
  });

  test.each(['ab', 'with space', 'émile', 'a-b-c', ''])('refuses the nickname %p', (nickname) => {
    const r = policy.check({ nickname });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.fields)).toEqual(['body.nickname']);
  });

  test('accepts a valid nickname', () => {
    expect(policy.check({ nickname: 'New_Name_1' })).toEqual({
      ok: true,
      update: { nickname: 'New_Name_1' },
    });
  });

  test.each(['javascript:alert(1)', 'data:image/png;base64,AAAA', 'ftp://x.test/a.png', 'not a url'])(
    'refuses the avatar URL %p (only http and https)',
    (avatarUrl) => {
      const r = policy.check({ avatarUrl });
      expect(r).toEqual({ ok: false, fields: { 'body.avatarUrl': 'must be an http or https URL' } });
    },
  );

  test('accepts an https avatar URL', () => {
    const avatarUrl = 'https://images.example.com/me.png';
    expect(policy.check({ avatarUrl })).toEqual({ ok: true, update: { avatarUrl } });
  });

  test('reports every wrong field at once', () => {
    const r = policy.check({ nickname: 'x', avatarUrl: 'javascript:1' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.fields).sort()).toEqual(['body.avatarUrl', 'body.nickname']);
  });
});
