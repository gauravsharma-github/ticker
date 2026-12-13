// Browser-only backend: everything lives in this browser's localStorage.
// Used until you connect a Google Sheet (and again after you disconnect).
import { storage } from './storage.js';
import { buildSeed } from './seed.js';
import { apply, normalize, clone } from './ops.js';

const DB_KEY = 'tickoff.db.v1';
let db = null;

function ensure() {
  if (db) return db;
  const saved = storage.get(DB_KEY);
  db = saved ? normalize(saved) : normalize(buildSeed());
  save();
  return db;
}
function save() { storage.set(DB_KEY, db); }

export const id = 'local';

export async function loadAll() { return clone(ensure()); }

export function write(op) {
  apply(ensure(), op);
  save();
}

export function snapshot() { return clone(ensure()); }

export async function replaceAll(data) {
  db = normalize(data);
  save();
  return clone(db);
}
