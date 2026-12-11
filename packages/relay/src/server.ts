// A WebSocket front for the relay. Memory only: data is lost on restart, which
// is fine for development and testing. A deployed relay needs storage, TLS and
// a review (AI/PLANS/SYNC_THREAT_MODEL.md).
import { WebSocketServer, type WebSocket } from 'ws';
import { LIMITS } from '@half-onion/sync/protocol';
import { Relay } from './relay.ts';

export function startRelay(port: number, relay = new Relay()): Promise<{ server: WebSocketServer; port: number; close: () => Promise<void> }> {
  const server = new WebSocketServer({ port, maxPayload: Math.ceil(LIMITS.snapshotBytes * 1.4) + 1024 });
  const alive = new WeakMap<WebSocket, boolean>();
  server.on('connection', (ws) => {
    const conn = { send: (text: string) => ws.send(text), close: () => ws.close() };
    alive.set(ws, true);
    relay.connect(conn);
    ws.on('pong', () => alive.set(ws, true));
    ws.on('message', (data, isBinary) => {
      if (isBinary) return relay.message(conn, '');
      relay.message(conn, data.toString('utf8'));
    });
    ws.on('close', () => relay.disconnect(conn));
    ws.on('error', () => relay.disconnect(conn));
  });
  const heartbeat = setInterval(() => {
    for (const ws of server.clients) {
      if (!alive.get(ws)) { ws.terminate(); continue; }
      alive.set(ws, false);
      ws.ping();
    }
    relay.sweep();
  }, 30_000);
  heartbeat.unref();
  return new Promise((resolve) => {
    server.on('listening', () => {
      const address = server.address();
      resolve({
        server,
        port: typeof address === 'object' && address ? address.port : port,
        close: () => new Promise<void>((done) => {
          clearInterval(heartbeat);
          for (const ws of server.clients) ws.terminate();
          server.close(() => done());
        }),
      });
    });
  });
}
