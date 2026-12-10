import type { Content, SampleQuestion } from './types';
import coquiGif from '@/assets/coqui-reference.gif';

// The original party's content. The Lantern Bay build replaces this module
// with ./lantern.ts (see lantern/vite.config.ts).

const PRE = 'Pre-Game Props';
const ADS = 'Commercial Props';
const H1 = 'First Half Props';
const HALF = 'Halftime Show Props';
const H2 = 'Second Half Props';
const POST = 'Post-Game Props';

const questions: SampleQuestion[] = [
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

// Free-text guesses the sample players type in
const textGuesses: Record<number, string[]> = {
  4: ['Doritos', 'Budweiser', 'Pepsi', 'Doritos', 'Toyota'],
  12: ['Tití Me Preguntó', 'DtMF', 'Safaera', 'Tití Me Preguntó', 'BAILE INoLVIDABLE'],
};

export const content: Content = {
  appName: 'Benito Bowl',
  tagline: 'Game-day prop picks',
  joinCta: '¡VAMOS!',
  storagePrefix: 'benito-bowl',
  userKey: 'sb60_user',
  sampleKey: 'benito-bowl-demo-db-v1',
  questions,
  textGuesses,
  leaderboardHint:
    '🔒 Other players stay hidden until kickoff. Meanwhile, read some Bad Bunny fun facts or learn a little Spanish!',
  facts: {
    title: 'Bad Bunny Fun Facts',
    menuLabel: 'Bad Bunny Fun Facts',
    nextLabel: 'Another Fun Fact!',
    unit: 'facts',
    items: [
  "Before the global tours, Benito was balancing life as a student and a grocery bagger at Econo; Bad Bunny actually found out the music was blowing up while still bagging groceries for neighbors in Puerto Rico!",
  "The \"Bad Bunny\" persona was born from a hilarious childhood memory where Benito was forced to wear a white rabbit costume to school and looked absolutely miserable in the photo.",
  "At the 2026 Grammys, Bad Bunny became the first artist in the 68-year history of the Grammy Awards to win Album of the Year for an all-Spanish language record with the masterpiece Debí Tirar Más Fotos.",
  "Proving Benito is a true artist, Bad Bunny didn't just study music—the singer actually majored in Audiovisual Communication at the University of Puerto Rico at Arecibo to understand the technical side of the industry.",
  "The very first performance for Benito wasn't at a club or a stadium, but in a church choir; Bad Bunny sang there until age 13 before deciding to pivot into the trap and reggaeton world.",
  "Bad Bunny made history in 2023 by pulling \"double duty\" as both the host and the musical guest for the same episode, becoming one of the few Latin artists to ever lead the show in both roles!",
  "Bad Bunny is a massive professional wrestling nerd and lived out a childhood dream by winning the WWE 24/7 Championship and even competing in a high-profile match at WrestleMania.",
  "In a historic moment for Latin music, the album Un Verano Sin Ti made Bad Bunny the first-ever artist to have a Spanish-language album nominated for the \"Album of the Year\" Grammy in the main category.",
  "Benito is not just a musician; the star is a sports mogul who co-founded Rimas Sports, a dedicated agency that helps Latin American baseball players navigate the Major Leagues.",
  "Benito is a high-fashion trailblazer who made history as the first male Latin artist to appear on the cover of American Vogue, proving the influence of Bad Bunny stretches far beyond the recording studio.",
  "To protest government corruption in Puerto Rico, Benito didn't just tweet—Bad Bunny hopped on a trailer truck in the middle of a massive crowd and performed for the protesters in the streets of San Juan.",
  "Benito has a heart for the island; the Good Bunny Foundation hosts a massive annual event in Puerto Rico where Bad Bunny gives away thousands of toys, instruments, and art supplies to kids.",
  "Bad Bunny is a record-breaking king of the digital age, holding the title of Spotify's most-streamed artist globally for three consecutive years (2020, 2021, and 2022).",
  "For the \"Yo Perreo Sola\" video, Benito spent over three hours in a makeup chair to transform into full drag, using the platform of Bad Bunny to advocate for trans rights and women's safety.",
  "Benito has a quirky obsession with luxury cars but famously drove a 1964 Pontiac GTO in music videos and even brought a Bugatti to a wrestling match just for the \"vibe.\"",
  "Benito is a huge fan of the legendary astrologer Walter Mercado; Bad Bunny even included a tribute to the late icon in the \"Antes Que Se Acabe\" music video.",
  "Benito actually started a career on SoundCloud, and it was the song \"Diles\" that caught the attention of producers who signed Bad Bunny and launched the project into the mainstream.",
  "Bad Bunny broke the internet with a Crocs collaboration; the \"Glow-in-the-Dark\" clogs Benito designed featured Jibbitz charms inspired by personal logos and sold out in less than 16 minutes.",
  "During the pandemic, Benito entertained millions with a three-hour Instagram Live \"party\" where Bad Bunny drank beer, sang along to unreleased tracks, and chatted with over 300,000 fans.",
  "Bad Bunny is the first artist to headline the Coachella Valley Music and Arts Festival while performing a set almost entirely in Spanish.",
  "Benito once surprised fans by performing a full concert on top of a moving bus through the streets of New York City, turning the Bronx into a giant block party for Bad Bunny fans.",
  "Despite the \"Bad\" name, Benito is incredibly close with family and often brings brothers, Bernie and Bysael, along on tour to keep Bad Bunny grounded."
],
  },
  cards: {
    title: 'Learn Español 🐰',
    menuLabel: 'Learn Español with Conejo Malo!',
    frontLabel: 'Español',
    backLabel: 'English',
    revealLabel: 'Reveal Translation',
    nextLabel: 'Another Song!',
    unit: 'songs',
    items: [
  {
    title: "DtMF",
    front: "Debí tirar más fotos de cuando te tuve debí darte más besos y abrazos las veces que pude",
    back: "I should have taken more photos when I had you I should have given you more kisses and hugs the times that I could"
  },
  {
    title: "BAILE INoLVIDABLE",
    front: "No no te puedo olvidar no no te puedo borrar tú me enseñaste a querer me enseñaste a bailar",
    back: "No no I cannot forget you no no I cannot erase you you taught me how to love you taught me how to dance"
  },
  {
    title: "LA CANCIÓN",
    front: "Pensaba que te había olvidao pero pusieron la canción que cantamos bien borracho",
    back: "I thought I had forgotten you but they played the song we sang while we were really drunk"
  },
  {
    title: "DÁKITI",
    front: "Baby si a ti te gusta a mí me encanta tú ere la joya que mi cuello levanta",
    back: "Baby if you like it I love it you are the jewel that my neck shows off"
  },
  {
    title: "NUEVAYoL",
    front: "Sigo siendo el mismo desde el primer día el orgullo de la isla y de mi familia",
    back: "I am still the same since the first day the pride of the island and of my family"
  },
  {
    title: "Me Porto Bonito",
    front: "Tú no ere bebecita tú ere bebezo-t-a ey mami qué rico tú te ve",
    back: "You are not a little baby you are a big baby hey mommy you look so good"
  },
  {
    title: "EoO",
    front: "El mundo da vueltas y yo sigo arriba viviendo mi sueño gozando la vida",
    back: "The world goes round and I am still on top living my dream enjoying life"
  },
  {
    title: "Tití Me Preguntó",
    front: "Tití me preguntó si tengo muchas novia hoy tengo a una mañana otra ey",
    back: "Auntie asked me if I have many girlfriends today I have one tomorrow another hey"
  },
  {
    title: "Ojitos Lindos",
    front: "Y solo mírame con esos ojitos lindos que con eso yo me olvido de todo el mundo",
    back: "And just look at me with those pretty little eyes because with that I forget about everyone else"
  }
    ].map((c) => ({ ...c, front: `"${c.front}"`, back: `"${c.back}"` })),
  },
  questionPicture: { matches: (q) => /coqu[ií]/i.test(q), src: coquiGif, alt: 'A coquí frog for reference' },
  badges: {
    facts: { emoji: '🧠', label: 'Read every fun fact' },
    cards: { emoji: '🇵🇷', label: 'Finished Learn Español' },
  },
};
