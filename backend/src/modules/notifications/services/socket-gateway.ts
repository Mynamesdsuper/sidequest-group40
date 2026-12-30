import type { Server, Socket } from 'socket.io';
import type { RealtimePort, Viewer } from '../../../shared/ports';

// Socket.IO gateway of the app (realtime-events.md §2, ADR 0004): who may connect, and the RealtimePort that the
// other modules use to push events. Every connected user is in the room user:<id>, from all tabs and devices.

/** Turns a token into the Viewer, with the same rules as requireAuth; rejects if the token is not valid. */
export type TokenAuthenticator = (token: string) => Promise<Viewer>;

export const userRoom = (userId: string): string => `user:${userId}`;

/**
 * Handshake middleware: runs once per connection, before 'connection'. The client sends the JWT in auth.token;
 * on success the Viewer goes in socket.data.viewer, otherwise the connection is refused with
 * connect_error "UNAUTHORIZED".
 */
export function createHandshake(authenticate: TokenAuthenticator) {
  return async (socket: Socket, next: (err?: Error) => void): Promise<void> => {
    const token = socket.handshake.auth.token;
    if (typeof token !== 'string' || token === '') {
      next(new Error('UNAUTHORIZED'));
      return;
    }
    let viewer: Viewer;
    try {
      viewer = await authenticate(token);
    } catch {
      next(new Error('UNAUTHORIZED'));
      return;
    }
    socket.data.viewer = viewer; // attaches the connection to the user
    next();
  };
}

/** Installs the handshake and puts every new connection in the room of its user. */
export function attachGateway(io: Server, authenticate: TokenAuthenticator): void {
  io.use(createHandshake(authenticate));
  io.on('connection', (socket) => {
    void socket.join(userRoom((socket.data.viewer as Viewer).id));
  });
}

/** The real RealtimePort (Strategy): bound in index.ts in place of the silent default. */
export function createRealtimePort(io: Server): RealtimePort {
  return {
    emitToUser: (userId, event, payload) => {
      io.to(userRoom(userId)).emit(event, payload);
    },
    emitToRoom: (room, event, payload) => {
      io.to(room).emit(event, payload);
    },
    // Every socket of the user (all tabs) joins or leaves the room.
    joinRoom: (userId, room) => io.in(userRoom(userId)).socketsJoin(room),
    leaveRoom: (userId, room) => io.in(userRoom(userId)).socketsLeave(room),
  };
}
