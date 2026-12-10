/* In-browser stand-in for the Supabase client, used only by the static
 * Lantern Bay build (lantern/vite.demo.config.ts aliases
 * "@/integrations/supabase/client" to this file). It implements the query
 * shapes the app uses plus its edge functions, so the real pages run with no
 * server, keys or accounts.
 *
 * Each device holds one active game "slot" in localStorage:
 *   none    no game yet: the start screen (the default for a new visitor)
 *   sample  a single-device game against fictional players, to try it out
 *   host    a real game this device created; it collects players' picks
 *           from links and does the grading
 *   player  a game joined from the host's link; picks go back by link
 * Moving data between phones is done with links (see linkCodec.ts). */
import { DEMO_PLAYERS, DEMO_QUESTIONS, DEMO_TEXT_GUESSES } from './demoData';
import {
  AnswerMap, GameDef, LIMITS, PicksPayload, ResultsPayload, buildLink, cleanText, newGameId,
} from './linkCodec';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
interface DB {
  prop_bets: Row[];
  users: Row[];
  user_answers: Row[];
  app_settings: Row[];
}
export type Mode = 'none' | 'sample' | 'host' | 'player';
interface Meta {
  mode: Mode;
  gameId: string | null;
  title: string;
  groups: string[];
  lockAt: number | null; // epoch seconds
  meId: string | null; // player mode: this device's player
  pendingShare: boolean; // player mode: picks saved but not sent yet
  hasResults: boolean;
}
interface Slot {
  meta: Meta;
  db: DB;
}

const ACTIVE_KEY = 'benito-bowl-active';
const SAMPLE_KEY = 'benito-bowl-demo-db-v1';
const NONE_KEY = 'none';
const slotKey = (mode: Mode, id: string | null) =>
  mode === 'none' ? NONE_KEY : mode === 'sample' ? SAMPLE_KEY : `benito-bowl-${mode}-${id}`;
const LATENCY_MS = 150;

let seq = 0;
const uid = () => `u${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const now = () => new Date().toISOString();
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const delay = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), LATENCY_MS));

const storage = {
  get(key: string): unknown {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  set(key: string, v: unknown) {
    try {
      localStorage.setItem(key, typeof v === 'string' ? v : JSON.stringify(v));
    } catch {
      /* storage unavailable: the game still works until reload */
    }
  },
  raw(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
};

// ---------- building games ----------

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const settingsRow = () => [{ id: 'global', submissions_locked: false, updated_at: now() }];

function presetQuestions(): Row[] {
  return DEMO_QUESTIONS.map((q, i) => ({
    id: `q${i + 1}`,
    question_text: q.question_text,
    options: q.options,
    category: q.category,
    correct_answer: null,
    is_text_input: !!q.is_text_input,
    sort_order: i + 1,
    created_at: now(),
  }));
}

function questionsFromGame(g: GameDef): Row[] {
  if (g.p === 'd1' || !g.q) return presetQuestions();
  return g.q.map(([id, ci, text, opts], i) => ({
    id: `q${id}`,
    question_text: text,
    options: opts,
    category: g.c?.[ci] || 'Questions',
    correct_answer: null,
    is_text_input: opts.length === 0,
    sort_order: i + 1,
    created_at: now(),
  }));
}

function sampleSlot(): Slot {
  const rand = mulberry32(60);
  const prop_bets = presetQuestions();
  const users = DEMO_PLAYERS.map((p, i) => ({
    id: `p${i + 1}`, name: p.name, group_name: p.group_name, total_score: 0, achievements: p.achievements || [], created_at: now(),
  }));
  const user_answers: Row[] = [];
  users.forEach((u) => {
    DEMO_QUESTIONS.forEach((q, qi) => {
      let answer: string;
      if (q.is_text_input) {
        const guesses = DEMO_TEXT_GUESSES[qi] || [q.sample_answer];
        answer = guesses[Math.floor(rand() * guesses.length)];
      } else {
        answer = rand() < 0.45 ? q.sample_answer : q.options[Math.floor(rand() * q.options.length)];
      }
      user_answers.push({ id: uid(), user_id: u.id, prop_bet_id: `q${qi + 1}`, answer, is_correct: null, created_at: now() });
    });
  });
  return {
    meta: { mode: 'sample', gameId: null, title: 'Sample game', groups: [], lockAt: null, meId: null, pendingShare: false, hasResults: false },
    db: { prop_bets, users, user_answers, app_settings: settingsRow() },
  };
}

function noneSlot(): Slot {
  return {
    meta: { mode: 'none', gameId: null, title: 'Benito Bowl', groups: [], lockAt: null, meId: null, pendingShare: false, hasResults: false },
    db: { prop_bets: presetQuestions(), users: [], user_answers: [], app_settings: settingsRow() },
  };
}

function isSlot(v: unknown): v is Slot {
  const s = v as Slot;
  return !!s && !!s.meta && !!s.db && Array.isArray(s.db.prop_bets) && Array.isArray(s.db.users);
}

function loadSlotByKey(key: string): Slot | null {
  const v = storage.get(key) as Slot | DB | null;
  if (isSlot(v)) return v;
  // Older sample saves stored the bare tables
  if (key === SAMPLE_KEY && v && Array.isArray((v as DB).prop_bets)) {
    return { meta: sampleSlot().meta, db: v as DB };
  }
  return null;
}

function loadActive(): Slot {
  const key = storage.raw(ACTIVE_KEY);
  if (!key || key === NONE_KEY) return noneSlot();
  return loadSlotByKey(key) || noneSlot();
}

let slot: Slot = loadActive();
let db: DB = slot.db;

function activate(next: Slot) {
  slot = next;
  db = next.db;
  const key = slotKey(next.meta.mode, next.meta.gameId);
  storage.set(ACTIVE_KEY, key);
  if (next.meta.mode === 'host') storage.set('benito-bowl-last-host', key);
  if (next.meta.mode === 'player') storage.set('benito-bowl-last-player', key);
  persist(['users', 'prop_bets', 'user_answers', 'app_settings']);
}

// ---------- change notifications ----------

type Listener = () => void;
const listeners = new Set<{ table: string; cb: Listener }>();

function persist(changedTables: string[] = []) {
  if (slot.meta.mode !== 'none') storage.set(slotKey(slot.meta.mode, slot.meta.gameId), slot);
  listeners.forEach((l) => {
    if (changedTables.includes(l.table)) setTimeout(l.cb, 0);
  });
  window.dispatchEvent(new CustomEvent('benito-demo-change'));
}

// ---------- rules shared by every mode ----------

function lockTimePassed() {
  return !!slot.meta.lockAt && Date.now() >= slot.meta.lockAt * 1000;
}
function syncLock() {
  if (lockTimePassed() && !db.app_settings[0].submissions_locked) {
    db.app_settings[0].submissions_locked = true;
    persist(['app_settings']);
  }
}
const locked = () => {
  syncLock();
  return !!db.app_settings[0]?.submissions_locked;
};

function regradeAll() {
  const key = new Map(db.prop_bets.map((b) => [b.id, b.correct_answer ? String(b.correct_answer).toLowerCase().trim() : null]));
  const scores = new Map<string, number>();
  db.user_answers.forEach((a) => {
    const correct = key.get(a.prop_bet_id);
    a.is_correct = correct ? String(a.answer).toLowerCase().trim() === correct : null;
    if (a.is_correct) scores.set(a.user_id, (scores.get(a.user_id) || 0) + 1);
  });
  db.users.forEach((u) => (u.total_score = scores.get(u.id) || 0));
}

// Badges travel in links as short codes
const BADGE_CODES: Record<string, string> = { fun_facts_complete: 'f', spanish_complete: 's' };
const toBadgeCodes = (a: string[] = []) => a.map((x) => BADGE_CODES[x]).filter(Boolean);
const fromBadgeCodes = (b: string[] = []) =>
  Object.entries(BADGE_CODES).filter(([, code]) => b.includes(code)).map(([name]) => name);

const qnum = (id: string) => (/^q\d+$/.test(id) ? id.slice(1) : null);

/** App answer text -> link encoding (option index, or text) */
function encodeAnswer(bet: Row, answer: string): number | string | undefined {
  if (!answer) return undefined;
  if (bet.is_text_input) return cleanText(answer, LIMITS.textAnswer) || undefined;
  const idx = (bet.options as string[]).indexOf(answer);
  return idx >= 0 ? idx : undefined;
}
/** Link encoding -> app answer text, or null when it doesn't fit the question */
function decodeAnswer(bet: Row, v: number | string | undefined): string | null {
  if (v === undefined) return null;
  if (bet.is_text_input) return typeof v === 'string' ? cleanText(v, LIMITS.textAnswer) || null : null;
  return typeof v === 'number' ? (bet.options as string[])[v] ?? null : null;
}

function answersFor(userId: string): AnswerMap {
  const out: AnswerMap = {};
  db.user_answers.filter((a) => a.user_id === userId).forEach((a) => {
    const bet = db.prop_bets.find((b) => b.id === a.prop_bet_id);
    const n = bet && qnum(bet.id);
    const v = bet ? encodeAnswer(bet, a.answer) : undefined;
    if (n && v !== undefined) out[n] = v;
  });
  return out;
}

function setAnswers(userId: string, picks: AnswerMap) {
  db.user_answers = db.user_answers.filter((a) => a.user_id !== userId);
  db.prop_bets.forEach((bet) => {
    const n = qnum(bet.id);
    const answer = n ? decodeAnswer(bet, picks[n]) : null;
    if (answer) db.user_answers.push({ id: uid(), user_id: userId, prop_bet_id: bet.id, answer, is_correct: null, created_at: now() });
  });
}

function gameDef(): GameDef {
  const m = slot.meta;
  const g: GameDef = { v: 1, i: m.gameId || 'sample', t: m.title };
  const sorted = [...db.prop_bets].sort((a, b) => a.sort_order - b.sort_order);
  const preset = presetQuestions();
  const isPreset = sorted.length === preset.length && sorted.every((b, i) =>
    b.id === preset[i].id && b.question_text === preset[i].question_text && b.category === preset[i].category &&
    JSON.stringify(b.options) === JSON.stringify(preset[i].options));
  if (isPreset) g.p = 'd1';
  else {
    const cats: string[] = [];
    g.q = sorted.filter((b) => qnum(b.id)).map((b) => {
      if (!cats.includes(b.category)) cats.push(b.category);
      return [Number(qnum(b.id)), cats.indexOf(b.category), b.question_text, b.is_text_input ? [] : b.options];
    });
    g.c = cats;
  }
  if (m.groups.length) g.g = m.groups;
  if (m.lockAt) g.k = m.lockAt;
  return g;
}

const fail = (message: string) => ({ data: null, error: new Error(message) });

// ---------- queries ----------

class Query implements PromiseLike<{ data: any; error: any; count?: number | null }> { // eslint-disable-line @typescript-eslint/no-explicit-any
  private filters: [string, unknown][] = [];
  private orderCol: string | null = null;
  private ascending = true;
  private mode: 'many' | 'single' | 'maybe' = 'many';
  private head = false;
  private wantCount = false;
  private cols: string[] | null = null;
  private max: number | null = null;

  constructor(private table: keyof DB) {}

  select(columns = '*', opts?: { count?: string; head?: boolean }) {
    this.cols = columns.trim() === '*' ? null : columns.split(',').map((c) => c.trim());
    this.head = !!opts?.head;
    this.wantCount = !!opts?.count;
    return this;
  }
  eq(col: string, val: unknown) {
    this.filters.push([col, val]);
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orderCol = col;
    this.ascending = opts?.ascending !== false;
    return this;
  }
  limit(n: number) {
    this.max = n;
    return this;
  }
  single() {
    this.mode = 'single';
    return this;
  }
  maybeSingle() {
    this.mode = 'maybe';
    return this;
  }

  private run() {
    syncLock();
    let source = db[this.table] || [];
    // The join screen lists groups from players; also offer the host's suggested groups
    if (this.table === 'users' && this.cols?.length === 1 && this.cols[0] === 'group_name') {
      source = [...source, ...slot.meta.groups.map((g) => ({ group_name: g }))];
    }
    let rows = source.filter((r) => this.filters.every(([c, v]) => r[c] === v));
    if (this.orderCol) {
      const c = this.orderCol;
      const dir = this.ascending ? 1 : -1;
      rows = [...rows].sort((a, b) => (a[c] > b[c] ? dir : a[c] < b[c] ? -dir : 0));
    }
    if (this.max != null) rows = rows.slice(0, this.max);
    const count = rows.length;
    if (this.head) return { data: null, error: null, count };
    const projected = clone(rows).map((r) => {
      if (!this.cols) return r;
      const out: Row = {};
      this.cols.forEach((c) => (out[c] = r[c]));
      return out;
    });
    if (this.mode !== 'many') {
      if (projected.length === 0) {
        return this.mode === 'maybe' ? { data: null, error: null } : { data: null, error: { code: 'PGRST116', message: 'No rows' } };
      }
      return { data: projected[0], error: null };
    }
    return { data: projected, error: null, count: this.wantCount ? count : null };
  }

  then<A, B>(onfulfilled?: (v: any) => A | PromiseLike<A>, onrejected?: (e: any) => B | PromiseLike<B>) { // eslint-disable-line @typescript-eslint/no-explicit-any
    return delay(this.run()).then(onfulfilled, onrejected);
  }
}

// ---------- edge functions, mirrored from supabase/functions/* ----------

function adminData() {
  return {
    propBets: clone([...db.prop_bets].sort((a, b) => a.sort_order - b.sort_order)),
    stats: { totalUsers: db.users.length, answeredUsers: new Set(db.user_answers.map((a) => a.user_id)).size },
    users: clone([...db.users].sort((a, b) => String(a.name).localeCompare(String(b.name)))),
    userAnswers: clone(db.user_answers),
    submissionsLocked: locked(),
  };
}

const functions: Record<string, (body: any) => { data: any; error: any }> = { // eslint-disable-line @typescript-eslint/no-explicit-any
  'user-auth': (body) => {
    if (slot.meta.mode === 'none') return fail('Start or join a game first');
    const name = cleanText(body?.name, 100);
    const group_name = cleanText(body?.group_name, LIMITS.group);
    if (!name || !group_name) return fail('Invalid name or group');
    const m = slot.meta;
    const existing = db.users.find((u) => u.name === name && u.group_name === group_name && !String(u.id).startsWith('r'));
    if (existing) {
      if (m.mode === 'player') m.meId = existing.id;
      persist([]);
      return { data: { user: clone(existing), isNew: false }, error: null };
    }
    const user = { id: uid(), name, group_name, total_score: 0, achievements: [], created_at: now() };
    if (m.mode === 'player') {
      // One player per phone in a linked game: replace an earlier sign-in
      if (m.meId) {
        db.users = db.users.filter((u) => u.id !== m.meId);
        db.user_answers = db.user_answers.filter((a) => a.user_id !== m.meId);
      }
      m.meId = user.id;
    }
    db.users.push(user);
    persist(['users']);
    return { data: { user: clone(user), isNew: true }, error: null };
  },

  'submit-answers': (body) => {
    if (locked()) return fail('Submissions are locked');
    if (!db.users.some((u) => u.id === body?.user_id)) return fail('Invalid user');
    (body.answers || []).forEach((a: { prop_bet_id: string; answer: string }) => {
      const answer = String(a.answer).trim().slice(0, 500);
      const row = db.user_answers.find((r) => r.user_id === body.user_id && r.prop_bet_id === a.prop_bet_id);
      if (row) row.answer = answer;
      else db.user_answers.push({ id: uid(), user_id: body.user_id, prop_bet_id: a.prop_bet_id, answer, is_correct: null, created_at: now() });
    });
    regradeAll();
    if (slot.meta.mode === 'player') slot.meta.pendingShare = true;
    persist(['user_answers', 'users']);
    return { data: { success: true }, error: null };
  },

  'unlock-achievement': (body) => {
    const user = db.users.find((u) => u.id === body?.user_id);
    if (!user) return fail('User not found');
    if (!user.achievements.includes(body.achievement)) user.achievements.push(body.achievement);
    persist(['users']);
    return { data: { success: true, achievements: user.achievements }, error: null };
  },

  // No password here: the host is simply whoever created the game on this device.
  'admin-operations': (body) => {
    if (slot.meta.mode === 'player') return fail("Only the host's phone can run this game. Ask the host to share the results link.");
    if (slot.meta.mode === 'none') return fail('Host a game first, then you can set up questions and enter answers here.');
    const { action, ...p } = body || {};
    switch (action) {
      case 'get_admin_data':
        return { data: adminData(), error: null };
      case 'toggle_submissions_lock':
        db.app_settings[0].submissions_locked = !!p.locked;
        if (!p.locked && lockTimePassed()) slot.meta.lockAt = null; // reopening clears a passed kickoff time
        break;
      case 'save_and_grade':
        Object.entries(p.answers || {}).forEach(([id, ans]) => {
          const bet = db.prop_bets.find((b) => b.id === id);
          if (bet) bet.correct_answer = String(ans || '').trim() || null;
        });
        regradeAll();
        break;
      case 'clear_answer': {
        const bet = db.prop_bets.find((b) => b.id === p.bet_id);
        if (bet) bet.correct_answer = null;
        regradeAll();
        break;
      }
      case 'clear_all_answers':
        db.prop_bets.forEach((b) => (b.correct_answer = null));
        regradeAll();
        break;
      case 'delete_user':
        db.users = db.users.filter((u) => u.id !== p.user_id);
        db.user_answers = db.user_answers.filter((a) => a.user_id !== p.user_id);
        break;
      case 'add_question': {
        const cat = cleanText(p.category, LIMITS.category);
        const text = cleanText(p.question_text, LIMITS.question);
        if (!cat || !text) return fail('Question and category required');
        const sorted = [...db.prop_bets].sort((a, b) => a.sort_order - b.sort_order);
        const inCat = sorted.filter((b) => b.category === cat);
        const after = inCat.length ? inCat[inCat.length - 1].sort_order : sorted.length;
        const nextNum = Math.max(0, ...db.prop_bets.map((b) => Number(qnum(b.id) || 0))) + 1;
        db.prop_bets.forEach((b) => b.sort_order > after && (b.sort_order += 1));
        const opts = p.is_text_input ? [] : (p.options || []).map((o: unknown) => cleanText(o, LIMITS.option)).filter(Boolean).slice(0, LIMITS.options);
        db.prop_bets.push({
          id: `q${nextNum}`, question_text: text, category: cat, options: opts, is_text_input: !!p.is_text_input,
          correct_answer: null, sort_order: after + 1, created_at: now(),
        });
        break;
      }
      case 'edit_question': {
        const bet = db.prop_bets.find((b) => b.id === p.bet_id);
        if (!bet) return fail('No such question');
        const text = cleanText(p.question_text, LIMITS.question);
        const cat = cleanText(p.category, LIMITS.category);
        const opts = p.is_text_input ? [] : [...new Set<string>((p.options || []).map((o: unknown) => cleanText(o, LIMITS.option)).filter(Boolean))].slice(0, LIMITS.options);
        if (!text || !cat || (!p.is_text_input && opts.length < 2)) return fail('Question, category and two options required');
        bet.question_text = text;
        bet.category = cat;
        bet.options = opts;
        bet.is_text_input = !!p.is_text_input;
        if (bet.correct_answer && !bet.is_text_input && !opts.includes(bet.correct_answer)) bet.correct_answer = null;
        if (!bet.is_text_input) db.user_answers = db.user_answers.filter((a) => a.prop_bet_id !== bet.id || opts.includes(a.answer));
        regradeAll();
        break;
      }
      case 'move_question': {
        const list = [...db.prop_bets].sort((a, b) => a.sort_order - b.sort_order);
        const i = list.findIndex((b) => b.id === p.bet_id);
        const j = i + (p.direction === -1 ? -1 : 1);
        if (i >= 0 && j >= 0 && j < list.length) {
          [list[i], list[j]] = [list[j], list[i]];
          list.forEach((b, k) => (b.sort_order = k + 1));
        }
        break;
      }
      case 'import_questions': {
        const incoming = (Array.isArray(p.questions) ? p.questions : []).slice(0, LIMITS.questions);
        if (p.replace) {
          db.prop_bets = [];
          db.user_answers = [];
        }
        let next = Math.max(0, ...db.prop_bets.map((b) => Number(qnum(b.id) || 0))) + 1;
        let order = db.prop_bets.length;
        incoming.forEach((q: Row) => {
          const text = cleanText(q.question_text, LIMITS.question);
          if (!text) return;
          const opts = q.is_text_input ? [] : [...new Set<string>((q.options || []).map((o: unknown) => cleanText(o, LIMITS.option)).filter(Boolean))].slice(0, LIMITS.options);
          db.prop_bets.push({
            id: `q${next++}`, question_text: text, category: cleanText(q.category, LIMITS.category) || 'Questions',
            options: opts, is_text_input: !!q.is_text_input || opts.length < 2, correct_answer: null, sort_order: ++order, created_at: now(),
          });
        });
        regradeAll();
        break;
      }
      case 'delete_question':
        db.prop_bets = db.prop_bets.filter((b) => b.id !== p.bet_id);
        db.user_answers = db.user_answers.filter((a) => a.prop_bet_id !== p.bet_id);
        [...db.prop_bets].sort((a, b) => a.sort_order - b.sort_order).forEach((b, i) => (b.sort_order = i + 1));
        regradeAll();
        break;
      default:
        return fail('Invalid action');
    }
    persist(['users', 'prop_bets', 'user_answers', 'app_settings']);
    return { data: { success: true }, error: null };
  },
};

// ---------- linked games ----------

export interface AcceptResult {
  ok: boolean;
  reason?: 'not-host' | 'locked';
  name?: string;
  replaced?: boolean;
  players?: number;
}

export const game = {
  mode: (): Mode => slot.meta.mode,
  meta: () => clone(slot.meta),
  isLocked: locked,
  isGraded: () => db.prop_bets.some((b) => b.correct_answer),
  playerCount: () => db.users.filter((u) => db.user_answers.some((a) => a.user_id === u.id)).length,
  players: () => db.users.map((u) => ({ name: u.name as string, group: u.group_name as string, picks: db.user_answers.filter((a) => a.user_id === u.id).length })),
  hostedGame: (): Meta | null => {
    const key = storage.raw('benito-bowl-last-host');
    const s = key ? loadSlotByKey(key) : null;
    return s ? s.meta : null;
  },

  /** Host: start a real game on this device. */
  createHostGame(opts: { title: string; groups: string[]; lockAt: number | null }) {
    const id = newGameId();
    const next: Slot = {
      meta: {
        mode: 'host', gameId: id, title: cleanText(opts.title, LIMITS.title) || 'Game day',
        groups: opts.groups.map((g) => cleanText(g, LIMITS.group)).filter(Boolean).slice(0, LIMITS.groups),
        lockAt: opts.lockAt, meId: null, pendingShare: false, hasResults: false,
      },
      db: { prop_bets: presetQuestions(), users: [], user_answers: [], app_settings: settingsRow() },
    };
    storage.set('benito-bowl-last-host', slotKey('host', id));
    activate(next);
    return id;
  },

  resumeHostedGame(): boolean {
    const key = storage.raw('benito-bowl-last-host');
    const s = key ? loadSlotByKey(key) : null;
    if (!s) return false;
    activate(s);
    return true;
  },

  /** Player (or host) opened a join link. */
  joinFromLink(g: GameDef): 'host' | 'player' {
    const hosted = loadSlotByKey(slotKey('host', g.i));
    if (hosted) {
      activate(hosted);
      return 'host';
    }
    const existing = loadSlotByKey(slotKey('player', g.i));
    const fresh = questionsFromGame(g);
    if (existing) {
      // Keep this phone's player and picks, refresh the questions from the link
      const keep = new Set(fresh.map((b) => b.id));
      existing.db.prop_bets = fresh.map((b) => ({ ...b, correct_answer: existing.db.prop_bets.find((o) => o.id === b.id)?.correct_answer ?? null }));
      existing.db.user_answers = existing.db.user_answers.filter((a) => keep.has(a.prop_bet_id));
      existing.meta.title = g.t;
      existing.meta.groups = g.g || [];
      existing.meta.lockAt = g.k || null;
      activate(existing);
      return 'player';
    }
    activate({
      meta: { mode: 'player', gameId: g.i, title: g.t, groups: g.g || [], lockAt: g.k || null, meId: null, pendingShare: false, hasResults: false },
      db: { prop_bets: fresh, users: [], user_answers: [], app_settings: settingsRow() },
    });
    return 'player';
  },

  /** Host: a player's picks link was opened on this device. */
  acceptPicks(p: PicksPayload): AcceptResult {
    const target = loadSlotByKey(slotKey('host', p.i));
    if (!target) return { ok: false, reason: 'not-host' };
    if (slot.meta.mode !== 'host' || slot.meta.gameId !== p.i) activate(target);
    if (locked()) return { ok: false, reason: 'locked' };
    // A resubmission under the same name replaces the earlier picks
    const lower = p.n.toLowerCase();
    let user = db.users.find((u) => String(u.name).toLowerCase() === lower);
    const replaced = !!user;
    if (user) user.group_name = p.g;
    else {
      user = { id: uid(), name: p.n, group_name: p.g, total_score: 0, achievements: [], created_at: now() };
      db.users.push(user);
    }
    setAnswers(user.id, p.a);
    user.achievements = fromBadgeCodes(p.b);
    regradeAll();
    persist(['users', 'user_answers']);
    return { ok: true, name: p.n, replaced, players: game.playerCount() };
  },

  /** Anyone: a results link was opened. Returns 'host' if this device hosts that game. */
  applyResults(r: ResultsPayload): 'host' | 'ok' {
    const hosted = loadSlotByKey(slotKey('host', r.G.i));
    if (hosted) {
      activate(hosted);
      return 'host';
    }
    const existing = loadSlotByKey(slotKey('player', r.G.i));
    const next: Slot = existing || {
      meta: { mode: 'player', gameId: r.G.i, title: r.G.t, groups: r.G.g || [], lockAt: r.G.k || null, meId: null, pendingShare: false, hasResults: false },
      db: { prop_bets: [], users: [], user_answers: [], app_settings: settingsRow() },
    };
    slot = next;
    db = next.db;
    db.prop_bets = questionsFromGame(r.G);
    db.prop_bets.forEach((bet) => {
      const n = qnum(bet.id);
      bet.correct_answer = n ? decodeAnswer(bet, r.k[n]) : null;
    });
    const me = db.users.find((u) => u.id === next.meta.meId);
    const myPicks = me ? answersFor(me.id) : null;
    db.users = me ? [me] : [];
    db.user_answers = [];
    if (me && myPicks) setAnswers(me.id, myPicks);
    r.s.forEach(([name, group, picks, badges]) => {
      if (me && String(me.name).toLowerCase() === name.toLowerCase()) return;
      const id = `r${uid()}`;
      db.users.push({ id, name, group_name: group, total_score: 0, achievements: fromBadgeCodes(badges), created_at: now() });
      setAnswers(id, picks);
    });
    db.app_settings[0].submissions_locked = true;
    next.meta.hasResults = true;
    next.meta.pendingShare = false;
    regradeAll();
    activate(next);
    return 'ok';
  },

  joinLink: () => buildLink('j', gameDef()),

  picksLink(): Promise<string> | null {
    const me = db.users.find((u) => u.id === slot.meta.meId);
    if (!me || slot.meta.mode !== 'player') return null;
    const payload: PicksPayload = {
      v: 1, i: slot.meta.gameId!, n: cleanText(me.name, LIMITS.name), g: me.group_name, a: answersFor(me.id), b: toBadgeCodes(me.achievements),
    };
    return buildLink('p', payload);
  },

  resultsLink(): Promise<string> {
    const key: AnswerMap = {};
    db.prop_bets.forEach((bet) => {
      const n = qnum(bet.id);
      const v = bet.correct_answer ? encodeAnswer(bet, bet.correct_answer) : undefined;
      if (n && v !== undefined) key[n] = v;
    });
    const s = [...db.users]
      .filter((u) => db.user_answers.some((a) => a.user_id === u.id))
      .sort((a, b) => b.total_score - a.total_score)
      .slice(0, LIMITS.players)
      .map((u) => [cleanText(u.name, LIMITS.name), u.group_name, answersFor(u.id), toBadgeCodes(u.achievements)] as ResultsPayload['s'][number]);
    const payload: ResultsPayload = { v: 1, G: gameDef(), k: key, s };
    return buildLink('r', payload);
  },

  markShared() {
    slot.meta.pendingShare = false;
    persist([]);
  },

  // Sample game controls
  setLocked(v: boolean) {
    db.app_settings[0].submissions_locked = v;
    persist(['app_settings']);
  },
  gradeWithSampleKey() {
    db.app_settings[0].submissions_locked = true;
    db.prop_bets.forEach((b) => {
      const q = DEMO_QUESTIONS.find((d) => d.question_text === b.question_text);
      if (q) b.correct_answer = q.sample_answer;
    });
    regradeAll();
    persist(['users', 'prop_bets', 'user_answers', 'app_settings']);
  },
  /** Switch to the sample game. reset=true also restores it to the start. */
  toSample(reset = false) {
    activate(reset ? sampleSlot() : loadSlotByKey(SAMPLE_KEY) || sampleSlot());
  },
  /** Back to the start screen. Games stay saved on this device. */
  toStart() {
    slot = noneSlot();
    db = slot.db;
    storage.set(ACTIVE_KEY, NONE_KEY);
    window.dispatchEvent(new CustomEvent('benito-demo-change'));
  },
  joinedGame: (): Meta | null => {
    const key = storage.raw('benito-bowl-last-player');
    const s = key ? loadSlotByKey(key) : null;
    return s ? s.meta : null;
  },
  resumeJoinedGame(): boolean {
    const key = storage.raw('benito-bowl-last-player');
    const s = key ? loadSlotByKey(key) : null;
    if (!s) return false;
    activate(s);
    return true;
  },
};

// ---------- the client ----------

interface Channel {
  on: (evt: string, filter: { table?: string }, cb: Listener) => Channel;
  subscribe: () => Channel;
  _entries: { table: string; cb: Listener }[];
}

export const supabase = {
  from: (table: keyof DB) => new Query(table),
  functions: {
    invoke: async (name: string, opts: { body?: unknown; headers?: Record<string, string> } = {}) => {
      const fn = functions[name];
      return delay(fn ? fn(opts.body) : fail(`Unknown function ${name}`));
    },
  },
  channel: (): Channel => {
    const ch: Channel = {
      _entries: [],
      on(_evt, filter, cb) {
        const entry = { table: filter?.table || '*', cb };
        ch._entries.push(entry);
        listeners.add(entry);
        return ch;
      },
      subscribe() {
        return ch;
      },
    };
    return ch;
  },
  removeChannel: (ch: Channel) => {
    ch._entries.forEach((e) => listeners.delete(e));
  },
};
