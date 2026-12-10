/** Question import from CSV (used by the host panel).
 *
 * Columns: Category, Question, Options
 *   - Options are separated by "|" (or ";"), e.g. "Heads|Tails"
 *   - Leave Options empty, or write "[Text]", for a free-text answer
 * A header row is optional. Quoted fields with commas and "" escapes work. */

export interface ImportedQuestion {
  category: string;
  question_text: string;
  options: string[];
  is_text_input: boolean;
}

export const CSV_TEMPLATE = `Category,Question,Options
Pre-Game Props,What will the opening coin toss land on?,Heads|Tails
Halftime Show Props,What will be the first song of the halftime show?,[Text]
Post-Game Props,What colour will the Gatorade shower be?,Orange|Yellow|Blue|Clear|Purple|Other
`;

const MAX_QUESTIONS = 60;

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim()));
}

const clean = (s: string | undefined, max: number) => (s || '').replace(/\s+/g, ' ').trim().slice(0, max);

export function parseQuestionsCsv(text: string): { questions: ImportedQuestion[]; errors: string[] } {
  const rows = parseCsvRows(text.replace(/^\uFEFF/, ''));
  const errors: string[] = [];
  const questions: ImportedQuestion[] = [];
  rows.forEach((r, idx) => {
    const line = idx + 1;
    if (idx === 0 && /^category$/i.test(clean(r[0], 40)) && /question/i.test(clean(r[1], 40))) return; // header
    const category = clean(r[0], 80);
    const question_text = clean(r[1], 300);
    const rawOpts = clean(r.slice(2).join(','), 2000);
    if (!question_text) {
      errors.push(`Line ${line}: missing question`);
      return;
    }
    const isText = !rawOpts || /^\[?\s*text[^\]]*\]?$/i.test(rawOpts);
    const options = isText ? [] : [...new Set(rawOpts.split(/[|;]/).map((o) => clean(o, 80)).filter(Boolean))].slice(0, 12);
    if (!isText && options.length < 2) {
      errors.push(`Line ${line}: needs at least two options separated by "|"`);
      return;
    }
    if (questions.length >= MAX_QUESTIONS) {
      errors.push(`Line ${line}: only the first ${MAX_QUESTIONS} questions are imported`);
      return;
    }
    questions.push({ category: category || 'Questions', question_text, options, is_text_input: isText });
  });
  return { questions, errors };
}
