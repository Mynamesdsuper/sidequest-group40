import { paginationQuery } from '../../../shared/http/pagination';
import { v, type Infer } from '../../../shared/validation';
import { USER_ROLES, USER_STATUSES, type User, type UserRole, type UserStatus } from '../models';

// Request rules of the `users` module (A-26). v.object keeps only the listed fields, so "role", "status",
// "email" or "id" sent in a PATCH /me body never reach the service (never trust client-sent roles or IDs).

/**
 * PATCH /me. Lengths only here; the content rules (nickname format, avatar URL scheme, "" clears a field) are
 * in ProfilePolicy (domain). The email is not editable in R01: it identifies the account at login.
 */
export const updateMeBody = v.object({
  nickname: v.string({ min: 3, max: 30 }).optional(),
  fullName: v.string({ max: 100 }).optional(),
  bio: v.string({ max: 500 }).optional(),
  city: v.string({ max: 80 }).optional(),
  avatarUrl: v.string({ max: 500 }).optional(),
});
export type UpdateMeBody = Infer<typeof updateMeBody>;

export const userIdParams = v.object({ id: v.uuid() });
export type UserIdParams = Infer<typeof userIdParams>;

export const listUsersQuery = v.object({
  q: v.string({ min: 1, max: 100 }).optional(),
  status: v.enum(USER_STATUSES).optional(),
  ...paginationQuery,
});
export type ListUsersQuery = Infer<typeof listUsersQuery>;

export const statusBody = v.object({ status: v.enum(USER_STATUSES) });
export type StatusBody = Infer<typeof statusBody>;

export const roleBody = v.object({ role: v.enum(USER_ROLES) });
export type RoleBody = Infer<typeof roleBody>;

// --- Response DTOs ------------------------------------------------------------------------------------------
// Each mapper copies only the allowed fields: passwordHash and tokenVersion never leave the server, and the
// public views never carry the email or the full name (A-03).

/** Used in the lists of other modules (invitations, teams, mission access): decision 3 of S0-API. */
export interface UserSummary {
  id: string;
  nickname: string;
  avatarUrl: string | null;
}

/** GET /users/{id} for everybody (A-03). Email and full name are added only for the user and for admins. */
export interface PublicProfileDto extends UserSummary {
  bio: string | null;
  city: string | null;
  totalPoints: number;
  memberSince: string;
  email?: string;
  fullName?: string | null;
}

/** GET and PATCH /me: the own profile, with the private fields. */
export interface PrivateProfileDto extends UserSummary {
  email: string;
  fullName: string | null;
  bio: string | null;
  city: string | null;
  role: UserRole;
  totalPoints: number;
  memberSince: string;
}

/** A row of the admin list (A-04). */
export interface AdminUserDto extends UserSummary {
  email: string;
  fullName: string | null;
  role: UserRole;
  status: UserStatus;
  memberSince: string;
}

export function toUserSummary(user: User): UserSummary {
  return { id: user.id, nickname: user.nickname, avatarUrl: user.avatarUrl };
}

export function toPublicProfileDto(
  user: User,
  totalPoints: number,
  withPrivateFields: boolean,
): PublicProfileDto {
  const dto: PublicProfileDto = {
    ...toUserSummary(user),
    bio: user.bio,
    city: user.city,
    totalPoints,
    memberSince: user.createdAt.toISOString(),
  };
  if (withPrivateFields) {
    dto.email = user.email;
    dto.fullName = user.fullName;
  }
  return dto;
}

export function toPrivateProfileDto(user: User, totalPoints: number): PrivateProfileDto {
  return {
    ...toUserSummary(user),
    email: user.email,
    fullName: user.fullName,
    bio: user.bio,
    city: user.city,
    role: user.role,
    totalPoints,
    memberSince: user.createdAt.toISOString(),
  };
}

export function toAdminUserDto(user: User): AdminUserDto {
  return {
    ...toUserSummary(user),
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    status: user.status,
    memberSince: user.createdAt.toISOString(),
  };
}
