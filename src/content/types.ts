/** Everything that gives the app its party-specific flavour lives in one
 * module, so another build (lantern/) can swap in different content. */

export interface SampleQuestion {
  category: string;
  question_text: string;
  options: string[];
  is_text_input?: boolean;
  sample_answer: string;
}

export interface FlashCard {
  title: string;
  front: string;
  back: string;
}

export interface Content {
  appName: string;
  tagline: string;
  joinCta: string;
  /** Prefix for this app's localStorage keys */
  storagePrefix: string;
  /** localStorage key for the signed-in player */
  userKey: string;
  /** localStorage key for the sample game */
  sampleKey: string;
  /** The ready-made question set for new games, with a sample answer key */
  questions: SampleQuestion[];
  /** Free-text guesses the sample players type in, by question index */
  textGuesses: Record<number, string[]>;
  leaderboardHint: string;
  facts: { title: string; menuLabel: string; nextLabel: string; unit: string; items: string[] };
  cards: {
    title: string;
    menuLabel: string;
    frontLabel: string;
    backLabel: string;
    revealLabel: string;
    nextLabel: string;
    unit: string;
    items: FlashCard[];
  };
  /** Optional reference picture shown under matching questions */
  questionPicture?: { matches: (questionText: string) => boolean; src: string; alt: string };
  badges: { facts: { emoji: string; label: string }; cards: { emoji: string; label: string } };
}
