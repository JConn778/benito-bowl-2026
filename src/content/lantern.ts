import type { Content, SampleQuestion } from './types';

// Content for the public Lantern Bay build. Everything here is invented:
// made-up teams, a generic halftime show and general football trivia.

const PRE = 'Pre-Game Props';
const ADS = 'Commercial Props';
const H1 = 'First Half Props';
const HALF = 'Halftime Show Props';
const H2 = 'Second Half Props';
const POST = 'Post-Game Props';
const A = 'Comets';
const B = 'Elks';

const questions: SampleQuestion[] = [
  { category: PRE, question_text: 'What will the opening coin toss land on?', options: ['Heads', 'Tails'], sample_answer: 'Heads' },
  { category: PRE, question_text: 'Which team will win the coin toss?', options: [A, B], sample_answer: B },
  { category: PRE, question_text: 'How long will the national anthem run?', options: ['Under 2:00', 'Over 2:00'], sample_answer: 'Under 2:00' },
  { category: PRE, question_text: 'Will the camera catch a player singing along to the anthem?', options: ['Yes', 'No'], sample_answer: 'Yes' },
  { category: ADS, question_text: 'What will the first commercial be selling?', options: [], is_text_input: true, sample_answer: 'Chips' },
  { category: ADS, question_text: 'Will a commercial star a dog?', options: ['Yes', 'No'], sample_answer: 'Yes' },
  { category: ADS, question_text: 'How many movie trailers will air during the game?', options: ['0-2', '3-4', '5+'], sample_answer: '0-2' },
  { category: H1, question_text: 'Which team will score first?', options: [A, B], sample_answer: A },
  { category: H1, question_text: 'How will the first score happen?', options: ['Touchdown', 'Field Goal', 'Safety'], sample_answer: 'Touchdown' },
  { category: H1, question_text: 'First-half total points (20.5)?', options: ['Over 20.5', 'Under 20.5'], sample_answer: 'Over 20.5' },
  { category: H1, question_text: 'Will there be a turnover in the first quarter?', options: ['Yes', 'No'], sample_answer: 'Yes' },
  { category: H1, question_text: 'Longest field goal of the first half?', options: ['Under 40 yards', '40-49 yards', '50+ yards', 'No FG'], sample_answer: 'Under 40 yards' },
  { category: HALF, question_text: 'What colour will the headliner wear first?', options: [], is_text_input: true, sample_answer: 'Gold' },
  { category: HALF, question_text: 'Will a surprise guest join the headliner on stage?', options: ['Yes', 'No'], sample_answer: 'No' },
  { category: HALF, question_text: 'How many outfit changes will the headliner make?', options: ['0', '1', '2+'], sample_answer: '2+' },
  { category: HALF, question_text: 'Will there be fireworks inside the stadium?', options: ['Yes', 'No'], sample_answer: 'Yes' },
  { category: HALF, question_text: 'Will the show run longer than 13 minutes?', options: ['Yes', 'No'], sample_answer: 'No' },
  { category: H2, question_text: 'Will there be a successful 2-point conversion?', options: ['Yes', 'No'], sample_answer: 'Yes' },
  { category: H2, question_text: 'Will the game go to overtime?', options: ['Yes', 'No'], sample_answer: 'No' },
  { category: H2, question_text: 'Which team will score more second-half points?', options: [A, B, 'Tie'], sample_answer: B },
  { category: H2, question_text: 'Will a kicker miss an extra point?', options: ['Yes', 'No'], sample_answer: 'Yes' },
  { category: POST, question_text: 'Who will win the big game?', options: [A, B], sample_answer: B },
  { category: POST, question_text: 'What position will the MVP play?', options: ['Quarterback', 'Running back', 'Receiver', 'Defense'], sample_answer: 'Quarterback' },
  { category: POST, question_text: "What will the winning team's margin be?", options: ['1-3 points', '4-7 points', '8-14 points', '15+ points'], sample_answer: '4-7 points' },
  { category: POST, question_text: 'What colour will the Gatorade shower be?', options: ['Orange', 'Yellow', 'Blue', 'Clear', 'Purple', 'Other'], sample_answer: 'Orange' },
];

const textGuesses: Record<number, string[]> = {
  4: ['Chips', 'Soda', 'A car', 'Chips', 'A phone'],
  12: ['Gold', 'Black', 'White', 'Gold', 'Red'],
};

export const content: Content = {
  appName: 'Kickoff Picks',
  tagline: 'Game-day prop picks',
  joinCta: "Let's go!",
  storagePrefix: 'kickoff-picks',
  userKey: 'kickoff-picks-user',
  sampleKey: 'kickoff-picks-sample',
  questions,
  textGuesses,
  leaderboardHint: '🔒 Other players stay hidden until kickoff. Meanwhile, try some game-day trivia or learn the lingo!',
  facts: {
    title: 'Game-Day Trivia',
    menuLabel: 'Game-Day Trivia',
    nextLabel: 'Another one!',
    unit: 'facts',
    items: [
      'A pro football field is 120 yards long once you count both 10-yard end zones.',
      'Each team has 11 players on the field at a time.',
      'A touchdown is worth 6 points. The try afterwards adds 1 for a kick or 2 for a play into the end zone.',
      'A field goal is worth 3 points, and a safety is worth 2.',
      'After giving up a safety, a team has to kick the ball away to the other side.',
      'Each team gets three timeouts per half.',
      'The two-minute warning stops the clock with two minutes left in each half.',
      'In the pros, the crossbar of the goalposts sits 10 feet off the ground.',
      'Footballs are usually made of leather, even though people call them "pigskins".',
      'Dumping a cooler of sports drink over the winning coach became a tradition in the 1980s.',
      'An offence has four downs to gain 10 yards and earn a fresh set of downs.',
      'A regulation football is about 11 inches long.',
    ],
  },
  cards: {
    title: 'Learn the Lingo 📣',
    menuLabel: 'Learn the Lingo',
    frontLabel: 'Term',
    backLabel: 'Meaning',
    revealLabel: 'Reveal meaning',
    nextLabel: 'Another term!',
    unit: 'terms',
    items: [
      { title: 'Audible', front: '"He just called an audible."', back: 'The quarterback changed the play at the line of scrimmage, after seeing how the defence lined up.' },
      { title: 'Blitz', front: '"They sent a blitz."', back: 'Extra defenders rushed the quarterback instead of dropping back to cover receivers.' },
      { title: 'Pick six', front: '"That\'s a pick six!"', back: 'An interception returned all the way for a touchdown: six points for the defence.' },
      { title: 'Hail Mary', front: '"Time for a Hail Mary."', back: 'A long, high pass thrown into the end zone in desperation, usually on the last play of a half.' },
      { title: 'Red zone', front: '"They\'re in the red zone."', back: 'The area between the 20-yard line and the end zone, where scoring chances are highest.' },
      { title: 'Sack', front: '"Another sack!"', back: 'The quarterback was tackled behind the line of scrimmage before throwing the ball.' },
      { title: 'Onside kick', front: '"Watch for the onside kick."', back: 'A short kickoff the kicking team tries to recover itself, to get the ball back quickly.' },
      { title: 'Two-minute drill', front: '"They\'re running the two-minute drill."', back: 'A fast, no-huddle offence used to score before time runs out.' },
      { title: 'Hang time', front: '"Great hang time on that punt."', back: 'How long a kicked ball stays in the air, which gives the coverage team time to get downfield.' },
    ],
  },
  badges: {
    facts: { emoji: '🧠', label: 'Read all the trivia' },
    cards: { emoji: '📣', label: 'Learned the lingo' },
  },
};
