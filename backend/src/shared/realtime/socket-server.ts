import { Server } from 'socket.io';

/**
 * Creates the Socket.IO server, not yet attached to the HTTP server: server.ts attaches it AFTER the Express
 * listener, because attach() keeps the request listeners present at that moment and gives them only the requests
 * that are not for /socket.io/. Attached before, Express also answered /socket.io/ (404) and the second answer of
 * Socket.IO crashed the process (ERR_HTTP_HEADERS_SENT). No authentication and no handlers here: the JWT handshake
 * and the RealtimePort binding live in the notifications module (R06A).
 */
export function createSocketServer(frontendOrigin: string): Server {
  return new Server({ cors: { origin: frontendOrigin } });
}
