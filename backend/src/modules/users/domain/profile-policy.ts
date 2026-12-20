// Rules for editing the own profile (R01, PATCH /me). A pure class: no database and no HTTP, so it is
// unit-tested directly and appears as one class in the UML class diagram.

/** The fields of PATCH /me after validate(): all optional, lengths already checked. */
export interface ProfileInput {
  nickname?: string;
  fullName?: string;
  bio?: string;
  city?: string;
  avatarUrl?: string;
}

/** What is written to the database: null clears an optional field. */
export interface ProfileUpdate {
  nickname?: string;
  fullName?: string | null;
  bio?: string | null;
  city?: string | null;
  avatarUrl?: string | null;
}

export type ProfileCheck =
  { ok: true; update: ProfileUpdate } | { ok: false; fields: Record<string, string> };

const OPTIONAL_TEXT_FIELDS = ['fullName', 'bio', 'city'] as const;

export class ProfilePolicy {
  constructor(private readonly nicknamePattern: RegExp) {}

  /**
   * - Text is trimmed; an empty string clears an optional field (JSON null is not used: the shared validator
   *   treats null as "missing").
   * - The nickname cannot be cleared and must match the nickname format (U2).
   * - The avatar is a link to an http(s) image: other schemes, such as javascript:, could run code when the
   *   page shows the link. Uploaded avatars are not part of R01 (A-25 covers only proofs).
   */
  check(input: ProfileInput): ProfileCheck {
    const update: ProfileUpdate = {};
    const fields: Record<string, string> = {};

    if (input.nickname !== undefined) {
      const nickname = input.nickname.trim();
      if (this.nicknamePattern.test(nickname)) update.nickname = nickname;
      else fields['body.nickname'] = 'must be 3-30 letters, digits or underscores';
    }

    for (const key of OPTIONAL_TEXT_FIELDS) {
      const value = input[key];
      if (value !== undefined) update[key] = emptyToNull(value);
    }

    if (input.avatarUrl !== undefined) {
      const url = emptyToNull(input.avatarUrl);
      if (url === null || ProfilePolicy.isHttpUrl(url)) update.avatarUrl = url;
      else fields['body.avatarUrl'] = 'must be an http or https URL';
    }

    return Object.keys(fields).length ? { ok: false, fields } : { ok: true, update };
  }

  static isHttpUrl(text: string): boolean {
    try {
      const url = new URL(text);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }
}

function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}
