// The shared household document: the list, shelf, leftovers and history, as a
// Yjs CRDT so phones that edit offline merge without conflicts. Setup choices
// and taste history stay on each device.
import * as Y from 'yjs';

export const MAPS = ['list', 'shelf', 'leftovers'] as const;
export const LOGS = ['events', 'cooked'] as const;
type MapName = (typeof MAPS)[number];
type LogName = (typeof LOGS)[number];

export type Rec = { id: string } & Record<string, unknown>;
export type Shared = Record<MapName, Rec[]> & Record<LogName, unknown[]>;

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Writes one local change (prev → next) into the document as a single transaction. */
export function writeChange(doc: Y.Doc, prev: Shared, next: Shared, origin: unknown = 'local'): void {
  doc.transact(() => {
    for (const name of MAPS) {
      const map = doc.getMap<Rec>(name);
      const before = new Map(prev[name].map((r) => [r.id, r]));
      const after = new Map(next[name].map((r) => [r.id, r]));
      for (const [id, rec] of after) if (!same(before.get(id), rec)) map.set(id, structuredClone(rec));
      for (const id of before.keys()) if (!after.has(id)) map.delete(id);
    }
    for (const name of LOGS) {
      // History only ever grows; anything past what was there before is new.
      const added = next[name].slice(prev[name].length);
      if (added.length) doc.getArray(name).push(added.map((e) => structuredClone(e)));
    }
  }, origin);
}

/** Puts a device's existing data into the document, for the first device or when joining. */
export function seed(doc: Y.Doc, state: Shared): void {
  writeChange(doc, { list: [], shelf: [], leftovers: [], events: [], cooked: [] }, state, 'seed');
}

const byAdded = (a: Rec, b: Rec) => String(a.addedOn ?? '').localeCompare(String(b.addedOn ?? '')) || a.id.localeCompare(b.id);

/** Reads the merged document, in a stable order every device agrees on. */
export function read(doc: Y.Doc): Shared {
  const out = {} as Shared;
  for (const name of MAPS) out[name] = [...doc.getMap<Rec>(name).values()].map((r) => structuredClone(r)).sort(byAdded);
  for (const name of LOGS) out[name] = doc.getArray(name).toArray().map((e) => structuredClone(e));
  return out;
}
