/* Links that carry a game, used by the static Lantern Bay build. There is no
 * server: the host's device holds the game, and data moves between phones
 * inside the URL #fragment, which browsers never send to a server.
 *
 *   #/j/<data>  join link     host -> players   (the game: questions, groups, kickoff)
 *   #/p/<data>  picks link    player -> host    (game id, name, group, picks)
 *   #/r/<data>  results link  host -> everyone  (game, answer key, standings)
 *
 * <data> is JSON with short keys, deflate-compressed and base64url-encoded.
 * Everything decoded from a link is untrusted, so it is validated and capped. */

export const LIMITS = {
  name: 40,
  group: 40,
  title: 60,
  question: 300,
  option: 80,
  options: 12,
  questions: 60,
  category: 80,
  groups: 20,
  textAnswer: 200,
  players: 200,
  decodedBytes: 64 * 1024,
};

// ---------- payload types ----------

/** A question in a link: [id, categoryIndex, text, options] (options [] = free text) */
export type LinkQuestion = [number, number, string, string[]];

export interface GameDef {
  v: 1;
  i: string; // game id
  t: string; // title
  p?: 'd1'; // preset question set (keeps join links short)
  c?: string[]; // categories, when q is present
  q?: LinkQuestion[];
  g?: string[]; // suggested groups
  k?: number; // picks close at (epoch seconds)
}

/** Answers keyed by question id: option index for multiple choice, string for free text */
export type AnswerMap = Record<string, number | string>;

export interface PicksPayload {
  v: 1;
  i: string;
  n: string;
  g: string;
  a: AnswerMap;
  b?: string[]; // badges: 'f' fun facts, 's' Spanish
}

export interface ResultsPayload {
  v: 1;
  G: GameDef;
  k: AnswerMap; // answer key
  s: [string, string, AnswerMap, string[]?][]; // standings: name, group, picks, badges (scores are re-computed)
}

// ---------- encoding ----------

const hasCompression = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('bad characters');
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipeBytes(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, limit: number): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream).getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) {
      await reader.cancel();
      throw new Error('payload too large');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

export async function encodePayload(obj: unknown): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  if (hasCompression()) {
    const z = await pipeBytes(json, new CompressionStream('deflate-raw'), Infinity);
    return 'z' + toBase64Url(z);
  }
  return 'j' + toBase64Url(json);
}

export async function decodePayload(data: string): Promise<unknown> {
  if (!data || data.length > 20000) throw new Error('link too long');
  const kind = data[0];
  const bytes = fromBase64Url(data.slice(1));
  let json: Uint8Array;
  if (kind === 'z') {
    if (!hasCompression()) throw new Error('This browser is too old to open the link');
    json = await pipeBytes(bytes, new DecompressionStream('deflate-raw'), LIMITS.decodedBytes);
  } else if (kind === 'j') {
    if (bytes.length > LIMITS.decodedBytes) throw new Error('payload too large');
    json = bytes;
  } else {
    throw new Error('unknown link format');
  }
  return JSON.parse(new TextDecoder().decode(json));
}

// ---------- validation ----------

// Strips control characters on purpose: link data is untrusted.
export const cleanText = (v: unknown, max: number) =>
  // eslint-disable-next-line no-control-regex
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : '';

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const cleanId = (v: unknown) => (typeof v === 'string' && /^[a-z0-9]{4,16}$/.test(v) ? v : '');

export function validateGame(raw: unknown): GameDef | null {
  if (!isObj(raw) || raw.v !== 1) return null;
  const i = cleanId(raw.i);
  if (!i) return null;
  const g: GameDef = { v: 1, i, t: cleanText(raw.t, LIMITS.title) || 'Game day' };
  if (raw.p === 'd1') g.p = 'd1';
  else {
    const c = Array.isArray(raw.c) ? raw.c.slice(0, 30).map((x) => cleanText(x, LIMITS.category) || 'Other') : [];
    const q: LinkQuestion[] = [];
    const seen = new Set<number>();
    for (const item of Array.isArray(raw.q) ? raw.q.slice(0, LIMITS.questions) : []) {
      if (!Array.isArray(item)) continue;
      const [id, ci, text, opts] = item;
      if (!Number.isInteger(id) || id < 1 || id > 9999 || seen.has(id)) continue;
      const t = cleanText(text, LIMITS.question);
      if (!t) continue;
      const o = Array.isArray(opts) ? opts.slice(0, LIMITS.options).map((x) => cleanText(x, LIMITS.option)).filter(Boolean) : [];
      if (o.length === 1) continue;
      seen.add(id);
      q.push([id, Number.isInteger(ci) && ci >= 0 && ci < c.length ? ci : 0, t, o]);
    }
    if (!q.length) return null;
    g.c = c.length ? c : ['Questions'];
    g.q = q;
  }
  if (Array.isArray(raw.g)) {
    const groups = raw.g.slice(0, LIMITS.groups).map((x) => cleanText(x, LIMITS.group)).filter(Boolean);
    if (groups.length) g.g = [...new Set(groups)];
  }
  if (typeof raw.k === 'number' && Number.isFinite(raw.k) && raw.k > 0) g.k = Math.floor(raw.k);
  return g;
}

const validateBadges = (raw: unknown): string[] =>
  Array.isArray(raw) ? [...new Set(raw.filter((b): b is string => b === 'f' || b === 's'))] : [];

function validateAnswers(raw: unknown): AnswerMap {
  const out: AnswerMap = {};
  if (!isObj(raw)) return out;
  for (const [k, v] of Object.entries(raw).slice(0, LIMITS.questions)) {
    if (!/^\d{1,4}$/.test(k)) continue;
    if (Number.isInteger(v) && (v as number) >= 0 && (v as number) < LIMITS.options) out[k] = v as number;
    else if (typeof v === 'string') {
      const s = cleanText(v, LIMITS.textAnswer);
      if (s) out[k] = s;
    }
  }
  return out;
}

export function validatePicks(raw: unknown): PicksPayload | null {
  if (!isObj(raw) || raw.v !== 1) return null;
  const i = cleanId(raw.i);
  const n = cleanText(raw.n, LIMITS.name);
  const g = cleanText(raw.g, LIMITS.group);
  if (!i || !n || !g) return null;
  return { v: 1, i, n, g, a: validateAnswers(raw.a), b: validateBadges(raw.b) };
}

export function validateResults(raw: unknown): ResultsPayload | null {
  if (!isObj(raw) || raw.v !== 1) return null;
  const G = validateGame(raw.G);
  if (!G) return null;
  const s: ResultsPayload['s'] = [];
  for (const row of Array.isArray(raw.s) ? raw.s.slice(0, LIMITS.players) : []) {
    if (!Array.isArray(row)) continue;
    const n = cleanText(row[0], LIMITS.name);
    const g = cleanText(row[1], LIMITS.group);
    if (n) s.push([n, g || 'Players', validateAnswers(row[2]), validateBadges(row[3])]);
  }
  return { v: 1, G, k: validateAnswers(raw.k), s };
}

// ---------- links ----------

/** The app's own address (no query string, no fragment), so links work from any sub-path. */
export const appBase = () => window.location.origin + window.location.pathname;

export const buildLink = async (kind: 'j' | 'p' | 'r', payload: unknown) => `${appBase()}#/${kind}/${await encodePayload(payload)}`;

/** Pull the data part out of a pasted link or bare code. */
export function extractData(input: string, kind: 'j' | 'p' | 'r'): string | null {
  const s = input.trim();
  const m = s.match(new RegExp(`#/${kind}/([A-Za-z0-9_-]+)`));
  if (m) return m[1];
  return /^[zj][A-Za-z0-9_-]+$/.test(s) ? s : null;
}

export function newGameId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
}
