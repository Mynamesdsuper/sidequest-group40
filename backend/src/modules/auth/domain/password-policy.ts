/**
 * Rules a new password must respect (register and password change). A-26 asks for a length limit on every
 * text field:
 * - at least 8 characters;
 * - at most 72 bytes in UTF-8, because bcrypt ignores everything after the 72nd byte: a longer password
 *   would be accepted but only partly checked, which would surprise the user.
 */
export class PasswordPolicy {
  static readonly MIN_LENGTH = 8;
  static readonly MAX_BYTES = 72;

  /** The list of broken rules; empty when the password is acceptable. */
  check(password: string): string[] {
    const problems: string[] = [];
    if (password.length < PasswordPolicy.MIN_LENGTH) {
      problems.push(`must be at least ${PasswordPolicy.MIN_LENGTH} characters long`);
    }
    if (Buffer.byteLength(password, 'utf8') > PasswordPolicy.MAX_BYTES) {
      problems.push(`must be at most ${PasswordPolicy.MAX_BYTES} bytes long`);
    }
    return problems;
  }

  isValid(password: string): boolean {
    return this.check(password).length === 0;
  }
}
