export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface PropBet {
  id: string;
  question_text: string;
  options: Json;
  category: string;
  correct_answer: string | null;
  is_text_input: boolean;
  sort_order: number;
  created_at: string;
}

export interface User {
  id: string;
  name: string;
  group_name: string;
  total_score: number;
  created_at: string;
  achievements: string[];
}

export interface UserAnswer {
  id: string;
  user_id: string;
  prop_bet_id: string;
  answer: string;
  is_correct: boolean | null;
  created_at: string;
}

// Groups are created by players when they join (e.g. "Office Pool"), so there
// is no hardcoded list. These limits are mirrored in the user-auth function.
export const MAX_NAME_LENGTH = 40;
export const MAX_GROUP_LENGTH = 40;

// Helper to safely get options as string array
export function getOptionsArray(options: Json): string[] {
  if (Array.isArray(options)) {
    return options.map(opt => String(opt));
  }
  return [];
}

/**
 * Group questions by category, keeping categories in the order their first
 * question appears (by sort_order). Works for any question set, so a host can
 * rename or add categories without touching the code.
 */
export function groupByCategory(bets: PropBet[]): { category: string; bets: PropBet[] }[] {
  const sorted = [...bets].sort((a, b) => a.sort_order - b.sort_order);
  const groups: { category: string; bets: PropBet[] }[] = [];
  const index = new Map<string, number>();
  for (const bet of sorted) {
    const key = bet.category || 'Other';
    if (!index.has(key)) {
      index.set(key, groups.length);
      groups.push({ category: key, bets: [] });
    }
    groups[index.get(key)!].bets.push(bet);
  }
  return groups;
}

/** The "who wins the game" question, used to show each player's pick on the leaderboard. */
export function findWinnerQuestion(bets: Pick<PropBet, 'id' | 'question_text'>[]) {
  return bets.find(b => /who will win/i.test(b.question_text));
}

/** Ranks with ties: 10, 8, 8, 5 -> 1, 2, 2, 4. Input must be sorted by score desc. */
export function rankWithTies(scores: number[]): number[] {
  return scores.map((s, i) => (i > 0 && scores[i - 1] === s ? -1 : i + 1)).reduce<number[]>((acc, r, i) => {
    acc.push(r === -1 ? acc[i - 1] : r);
    return acc;
  }, []);
}

/** Questions about the coquí frog get a little reference picture. */
export const isCoquiQuestion = (bet: Pick<PropBet, 'question_text'>) => /coqu[ií]/i.test(bet.question_text);
