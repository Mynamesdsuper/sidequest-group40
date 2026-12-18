import { v, type Infer } from '../../../shared/validation';
import type { AuthUser } from '../../users';

// Request rules, checked by the shared validate() middleware (A-26). Only the fields listed here reach the
// service: anything else in the body, such as "role": "ADMIN", is dropped (never trust client-sent roles).

export const registerBody = v.object({
  email: v.email(), // also lower-cased by the validator
  // Length only here; the full password rule (8 characters to 72 bytes) is PasswordPolicy, in the service.
  password: v.string({ min: 8, max: 72 }),
  // Length only here; the format [A-Za-z0-9_] is checked in the service with NICKNAME_PATTERN (U2).
  nickname: v.string({ min: 3, max: 30 }),
});
export type RegisterBody = Infer<typeof registerBody>;

export const loginBody = v.object({
  email: v.email(),
  // No PasswordPolicy at login: the password is only compared with the stored hash.
  password: v.string({ min: 1, max: 200 }),
});
export type LoginBody = Infer<typeof loginBody>;

/** PUT /me/password. The full rule for the new password is PasswordPolicy, in the service. */
export const changePasswordBody = v.object({
  currentPassword: v.string({ min: 1, max: 200 }),
  newPassword: v.string({ min: 8, max: 72 }),
});
export type ChangePasswordBody = Infer<typeof changePasswordBody>;

/** The user returned with the token: what the client needs to show who is logged in and which menus. */
export interface SessionUserDto {
  id: string;
  email: string;
  nickname: string;
  role: 'USER' | 'ADMIN';
  avatarUrl: string | null;
}

/** Response of register (201) and login (200): `{ user, token }` (module-contracts.md). */
export interface SessionDto {
  user: SessionUserDto;
  token: string;
}

/** DTO mapper: copies only the allowed fields, so status, password hash or tokenVersion never leave the server. */
export function toSessionUserDto(user: AuthUser): SessionUserDto {
  return {
    id: user.id,
    email: user.email,
    nickname: user.nickname,
    role: user.role,
    avatarUrl: user.avatarUrl,
  };
}
