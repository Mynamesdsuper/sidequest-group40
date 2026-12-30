import type { Socket } from 'socket.io';
import {
  createHandshake,
  type TokenAuthenticator,
} from '../../src/modules/notifications/services/socket-gateway';
import { UnauthorizedError } from '../../src/shared/errors';

// R06A (P2): the Socket.IO handshake (realtime-events.md §2). No server: a fake socket and a fake authenticator.

const BOB = { id: '00000000-0000-4000-8000-000000000003', role: 'USER' as const };

/** Only the two fields of a socket the handshake reads and writes. */
function fakeSocket(auth: Record<string, unknown>): Socket {
  return { handshake: { auth }, data: {} } as unknown as Socket;
}

const acceptsOnly =
  (good: string): TokenAuthenticator =>
  async (token) => {
    if (token !== good) throw new UnauthorizedError();
    return BOB;
  };

describe('Socket.IO handshake', () => {
  test('a valid token: next() without error and the Viewer in socket.data', async () => {
    const socket = fakeSocket({ token: 'good' });
    const next = jest.fn();
    await createHandshake(acceptsOnly('good'))(socket, next);
    expect(next).toHaveBeenCalledWith();
    expect(socket.data.viewer).toEqual(BOB);
  });

  test.each([{}, { token: '' }, { token: 42 }])(
    'no token (%p): refused without asking auth',
    async (auth) => {
      const authenticate = jest.fn(acceptsOnly('good'));
      const next = jest.fn();
      await createHandshake(authenticate)(fakeSocket(auth), next);
      expect(next).toHaveBeenCalledWith(new Error('UNAUTHORIZED'));
      expect(authenticate).not.toHaveBeenCalled();
    },
  );

  test('a token that auth rejects (forged, expired, logged out, suspended): refused', async () => {
    const socket = fakeSocket({ token: 'bad' });
    const next = jest.fn();
    await createHandshake(acceptsOnly('good'))(socket, next);
    expect(next).toHaveBeenCalledWith(new Error('UNAUTHORIZED'));
    expect(socket.data.viewer).toBeUndefined();
  });
});
