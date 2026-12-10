/* In-memory stand-in for the Supabase client, used only by the static
 * showcase build (lantern/vite.demo.config.ts aliases
 * "@/integrations/supabase/client" to this file). It implements just the query
 * shapes the app uses, plus the edge functions, so the real pages run with no
 * network calls, keys or auth. State is kept per viewer in localStorage. */
import { DEMO_PLAYERS, DEMO_QUESTIONS, DEMO_TEXT_GUESSES } from './demoData';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
interface DB {
  prop_bets: Row[];
  users: Row[];
  user_answers: Row[];
  app_settings: Row[];
}

export const DEMO_ADMIN_PASSWORD = 'demo';
const STORAGE_KEY = 'benito-bowl-demo-db-v1';
const LATENCY_MS = 180;

let seq = 0;
const uid = () => `demo-${Date.now().toString(36)}-${(seq++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const now = () => new Date().toISOString();

// Deterministic PRNG so the sample players' picks are the same for everyone
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seed(withSamplePlayers = true): DB {
  const rand = mulberry32(60);
  const prop_bets = DEMO_QUESTIONS.map((q, i) => ({
    id: `q${i + 1}`,
    question_text: q.question_text,
    options: q.options,
    category: q.category,
    correct_answer: null,
    is_text_input: !!q.is_text_input,
    sort_order: i + 1,
    created_at: now(),
  }));
  const users = (withSamplePlayers ? DEMO_PLAYERS : []).map((p, i) => ({
    id: `p${i + 1}`,
    name: p.name,
    group_name: p.group_name,
    total_score: 0,
    achievements: p.achievements || [],
    created_at: now(),
  }));
  const user_answers: Row[] = [];
  users.forEach((u) => {
    DEMO_QUESTIONS.forEach((q, qi) => {
      let answer: string;
      if (q.is_text_input) {
        const guesses = DEMO_TEXT_GUESSES[qi] || [q.sample_answer];
        answer = guesses[Math.floor(rand() * guesses.length)];
      } else {
        // Lean towards the sample answer so the final scores spread nicely
        answer = rand() < 0.45 ? q.sample_answer : q.options[Math.floor(rand() * q.options.length)];
      }
      user_answers.push({ id: uid(), user_id: u.id, prop_bet_id: `q${qi + 1}`, answer, is_correct: null, created_at: now() });
    });
  });
  return { prop_bets, users, user_answers, app_settings: [{ id: 'global', submissions_locked: false, updated_at: now() }] };
}

function load(): DB {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.prop_bets) && Array.isArray(parsed.users)) return parsed;
    }
  } catch {
    /* storage unavailable or corrupt: start fresh */
  }
  return seed();
}

let db: DB = load();

type Listener = () => void;
const listeners = new Set<{ table: string; cb: Listener }>();

function persist(changedTables: string[] = []) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => {
    if (changedTables.includes(l.table)) setTimeout(l.cb, 0);
  });
  window.dispatchEvent(new CustomEvent('benito-demo-change'));
}

const delay = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), LATENCY_MS));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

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
    let rows = (db[this.table] || []).filter((r) => this.filters.every(([c, v]) => r[c] === v));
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
        return this.mode === 'maybe'
          ? { data: null, error: null }
          : { data: null, error: { code: 'PGRST116', message: 'No rows' } };
      }
      return { data: projected[0], error: null };
    }
    return { data: projected, error: null, count: this.wantCount ? count : null };
  }

  then<A, B>(onfulfilled?: (v: any) => A | PromiseLike<A>, onrejected?: (e: any) => B | PromiseLike<B>) { // eslint-disable-line @typescript-eslint/no-explicit-any
    return delay(this.run()).then(onfulfilled, onrejected);
  }
}

// ---- edge functions, mirrored from supabase/functions/* ----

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

const locked = () => !!db.app_settings[0]?.submissions_locked;
const fail = (message: string) => ({ data: null, error: new Error(message) });

function adminData() {
  return {
    propBets: clone([...db.prop_bets].sort((a, b) => a.sort_order - b.sort_order)),
    stats: { totalUsers: db.users.length, answeredUsers: new Set(db.user_answers.map((a) => a.user_id)).size },
    users: clone([...db.users].sort((a, b) => String(a.name).localeCompare(String(b.name)))),
    userAnswers: clone(db.user_answers),
    submissionsLocked: locked(),
  };
}

const functions: Record<string, (body: any, headers: Record<string, string>) => { data: any; error: any }> = { // eslint-disable-line @typescript-eslint/no-explicit-any
  'user-auth': (body) => {
    const name = String(body?.name ?? '').replace(/\s+/g, ' ').trim();
    const group_name = String(body?.group_name ?? '').replace(/\s+/g, ' ').trim();
    if (!name || !group_name || name.length > 100 || group_name.length > 40) return fail('Invalid name or group');
    const existing = db.users.find((u) => u.name === name && u.group_name === group_name);
    if (existing) return { data: { user: clone(existing), isNew: false }, error: null };
    const user = { id: uid(), name, group_name, total_score: 0, achievements: [], created_at: now() };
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

  'admin-operations': (body, headers) => {
    if (headers['x-admin-password'] !== DEMO_ADMIN_PASSWORD) return fail('Unauthorized');
    const { action, ...p } = body || {};
    switch (action) {
      case 'get_admin_data':
        return { data: adminData(), error: null };
      case 'toggle_submissions_lock':
        db.app_settings[0].submissions_locked = !!p.locked;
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
        const cat = String(p.category).trim();
        const sorted = [...db.prop_bets].sort((a, b) => a.sort_order - b.sort_order);
        const inCat = sorted.filter((b) => b.category === cat);
        const after = inCat.length ? inCat[inCat.length - 1].sort_order : sorted.length;
        db.prop_bets.forEach((b) => b.sort_order > after && (b.sort_order += 1));
        db.prop_bets.push({
          id: uid(), question_text: String(p.question_text).trim(), category: cat,
          options: p.is_text_input ? [] : p.options, is_text_input: !!p.is_text_input,
          correct_answer: null, sort_order: after + 1, created_at: now(),
        });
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

// ---- helpers for the demo control bar ----

export const demo = {
  isLocked: locked,
  isGraded: () => db.prop_bets.some((b) => b.correct_answer),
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
  hasSamplePlayers: () => db.users.some((u) => /^p\d+$/.test(u.id)),
  /** An empty game for a real party on one device: same questions, no sample players. */
  startFresh() {
    db = seed(false);
    persist(['users', 'prop_bets', 'user_answers', 'app_settings']);
  },
  reset() {
    db = seed();
    persist(['users', 'prop_bets', 'user_answers', 'app_settings']);
  },
};

// ---- the client ----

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
      const result = fn ? fn(opts.body, opts.headers || {}) : fail(`Unknown function ${name}`);
      return delay(result);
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
