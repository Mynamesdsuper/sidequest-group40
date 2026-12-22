export type TeamNameResult = { ok: true; value: string } | { ok: false; message: string };

/** The team name rule (A-19, data model "Team"): trimmed, 3 to 30 characters. Uniqueness is the database's job. */
export class TeamName {
  static readonly MIN = 3;
  static readonly MAX = 30;

  static parse(raw: string): TeamNameResult {
    const value = raw.trim().replace(/\s+/g, ' ');
    if (value.length < TeamName.MIN || value.length > TeamName.MAX) {
      return { ok: false, message: `must be ${TeamName.MIN} to ${TeamName.MAX} characters` };
    }
    return { ok: true, value };
  }
}
