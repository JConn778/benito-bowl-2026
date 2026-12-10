// Fictional players for the "try it with sample players" game. Questions and
// the sample answer key come from the content module.
import { content } from '@/content/party';

export type { SampleQuestion } from '@/content/types';
export const SAMPLE_QUESTIONS = content.questions;
export const SAMPLE_TEXT_GUESSES = content.textGuesses;

export const SAMPLE_PLAYERS: { name: string; group_name: string; achievements?: string[] }[] = [
  { name: 'Maya R.', group_name: 'Couch Coaches', achievements: ['fun_facts_complete'] },
  { name: 'Dev', group_name: 'Couch Coaches' },
  { name: 'Priya', group_name: 'Couch Coaches', achievements: ['spanish_complete'] },
  { name: 'Marcus', group_name: 'Office Pool' },
  { name: 'Jen T.', group_name: 'Office Pool', achievements: ['spanish_complete', 'fun_facts_complete'] },
  { name: 'Sam', group_name: 'Office Pool' },
  { name: 'Rosa', group_name: 'Wing Night Crew' },
  { name: 'Theo', group_name: 'Wing Night Crew' },
  { name: 'Kai', group_name: 'Wing Night Crew', achievements: ['fun_facts_complete'] },
];
