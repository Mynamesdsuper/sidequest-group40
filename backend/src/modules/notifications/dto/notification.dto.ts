import { paginationQuery, type Page } from '../../../shared/http/pagination';
import { v, type Infer } from '../../../shared/validation';
import type { NotificationType } from '../../../shared/ports';
import type { Notification } from '../models';

// Input rules and response shapes of the `notifications` routes (module-contracts.md, "notifications").

export const listNotificationsQuery = v.object({
  unread: v.boolean().optional(),
  ...paginationQuery,
});
export type ListNotificationsQuery = Infer<typeof listNotificationsQuery>;

//Three types which describe the form of datas

//What enters from the URL
export const notificationIdParams = v.object({ id: v.uuid() }); //checks that the {id} in the URL is a UUID type of ID
export type NotificationIdParams = Infer<typeof notificationIdParams>; //The controller will use this to read the already checked ID

/** One item of GET /me/notifications; `notification:new` pushes the same item (realtime-events.md). */
//How a Notification is made in the response
export interface NotificationDto {
  id: string;
  type: NotificationType;
  payload: object;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPageDto extends Page<NotificationDto> {
  unreadCount: number;
}

// userId is left out: it is always the caller.
// Transforms the model into the JSON to send, the dates will become ISO Strings and userId is not sent as decided
export function toNotificationDto(n: Notification): NotificationDto {
  return {
    id: n.id,
    type: n.type,
    payload: n.payload,
    readAt: n.readAt ? n.readAt.toISOString() : null,
    createdAt: n.createdAt.toISOString(),
  };
}
