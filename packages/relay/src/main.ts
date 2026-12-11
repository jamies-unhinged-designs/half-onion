// Development relay: `npm start -w packages/relay`, then build the app with
// VITE_SYNC=on VITE_RELAY_URL=ws://localhost:8787.
import { startRelay } from './server.ts';

const port = Number(process.env.PORT ?? 8787);
const { port: actual } = await startRelay(port);
console.log(`Half Onion development relay on ws://localhost:${actual} (memory only, not for real households)`);
