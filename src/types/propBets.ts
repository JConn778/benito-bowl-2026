import { Json } from '@/integrations/supabase/types';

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

export type GroupName = "Hyde Fam" | "ALL FRIENDS group chat" | "Kjar Fam" | "Lara/Other";

export const GROUP_OPTIONS: GroupName[] = [
  "Hyde Fam",
  "ALL FRIENDS group chat", 
  "Kjar Fam",
  "Lara/Other"
];

// Helper to safely get options as string array
export function getOptionsArray(options: Json): string[] {
  if (Array.isArray(options)) {
    return options.map(opt => String(opt));
  }
  return [];
}
