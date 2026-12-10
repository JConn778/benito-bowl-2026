// Sample data for the static showcase build. Every player and group here is
// fictional. The answer key is a made-up sample, not real game results.

export interface SampleQuestion {
  category: string;
  question_text: string;
  options: string[];
  is_text_input?: boolean;
  sample_answer: string;
}

const PRE = 'Pre-Game Props';
const ADS = 'Commercial Props';
const H1 = 'First Half Props';
const HALF = 'Halftime Show Props';
const H2 = 'Second Half Props';
const POST = 'Post-Game Props';

export const SAMPLE_QUESTIONS: SampleQuestion[] = [
  { category: PRE, question_text: 'What will the opening coin toss land on?', options: ['Heads', 'Tails'], sample_answer: 'Tails' },
  { category: PRE, question_text: 'Which team will win the coin toss?', options: ['Seahawks', 'Patriots'], sample_answer: 'Patriots' },
  { category: PRE, question_text: 'How long will the national anthem run?', options: ['Under 2:00', 'Over 2:00'], sample_answer: 'Over 2:00' },
  { category: PRE, question_text: 'Will the anthem singer wear a hat?', options: ['Yes', 'No'], sample_answer: 'No' },
  { category: ADS, question_text: 'Which brand airs the first commercial of the game?', options: [], is_text_input: true, sample_answer: 'Doritos' },
  { category: ADS, question_text: 'Will a commercial star a dog?', options: ['Yes', 'No'], sample_answer: 'Yes' },
  { category: ADS, question_text: 'How many movie trailers will air during the game?', options: ['0-2', '3-4', '5+'], sample_answer: '3-4' },
  { category: H1, question_text: 'Which team will score first?', options: ['Seahawks', 'Patriots'], sample_answer: 'Seahawks' },
  { category: H1, question_text: 'How will the first score happen?', options: ['Touchdown', 'Field Goal', 'Safety'], sample_answer: 'Field Goal' },
  { category: H1, question_text: 'First-half total points (21.5)?', options: ['Over 21.5', 'Under 21.5'], sample_answer: 'Under 21.5' },
  { category: H1, question_text: 'Will there be a turnover in the first quarter?', options: ['Yes', 'No'], sample_answer: 'No' },
  { category: H1, question_text: 'Longest field goal of the first half?', options: ['Under 40 yards', '40-49 yards', '50+ yards', 'No FG'], sample_answer: '40-49 yards' },
  { category: HALF, question_text: 'What will be the first song of the halftime show?', options: [], is_text_input: true, sample_answer: 'Tití Me Preguntó' },
  { category: HALF, question_text: 'Will a surprise guest join Bad Bunny on stage?', options: ['Yes', 'No'], sample_answer: 'Yes' },
  { category: HALF, question_text: 'How many outfit changes will Bad Bunny make?', options: ['0', '1', '2+'], sample_answer: '1' },
  { category: HALF, question_text: 'Will a coquí frog show up anywhere in the show?', options: ['Yes', 'No'], sample_answer: 'Yes' },
  { category: HALF, question_text: 'Will he shout out Puerto Rico during the show?', options: ['Yes', 'No'], sample_answer: 'Yes' },
  { category: H2, question_text: 'Will there be a successful 2-point conversion?', options: ['Yes', 'No'], sample_answer: 'No' },
  { category: H2, question_text: 'Will the game go to overtime?', options: ['Yes', 'No'], sample_answer: 'No' },
  { category: H2, question_text: 'Which team will score more second-half points?', options: ['Seahawks', 'Patriots', 'Tie'], sample_answer: 'Seahawks' },
  { category: H2, question_text: 'Will a kicker miss an extra point?', options: ['Yes', 'No'], sample_answer: 'No' },
  { category: POST, question_text: 'Who will win the big game?', options: ['Seahawks', 'Patriots'], sample_answer: 'Seahawks' },
  { category: POST, question_text: 'What position will the MVP play?', options: ['Quarterback', 'Running back', 'Receiver', 'Defense'], sample_answer: 'Running back' },
  { category: POST, question_text: "What will the winning team's margin be?", options: ['1-3 points', '4-7 points', '8-14 points', '15+ points'], sample_answer: '15+ points' },
  { category: POST, question_text: 'What colour will the Gatorade shower be?', options: ['Orange', 'Yellow', 'Blue', 'Clear', 'Purple', 'Other'], sample_answer: 'Blue' },
];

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

// Free-text guesses the sample players type in
export const SAMPLE_TEXT_GUESSES: Record<number, string[]> = {
  4: ['Doritos', 'Budweiser', 'Pepsi', 'Doritos', 'Toyota'],
  12: ['Tití Me Preguntó', 'DtMF', 'Safaera', 'Tití Me Preguntó', 'BAILE INoLVIDABLE'],
};
