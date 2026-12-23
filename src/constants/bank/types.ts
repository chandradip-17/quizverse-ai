/** [question, [correct, wrong, wrong, wrong], explanation, hint]. Options are shuffled when a quiz is built. */
export type Row = [q: string, options: [string, string, string, string], why: string, hint: string];

export interface BankConcept {
  concept: string;
  /** Curated revision notes, used when live AI is unavailable. */
  note: { summary: string; example: string; trick: string };
  /** One row per difficulty, in order: beginner, intermediate, advanced, expert. */
  rows: [Row, Row, Row, Row];
}

export interface BankTopic {
  slug: string;
  topic: string;
  category: string;
  blurb: string;
  keywords: string[];
  concepts: BankConcept[];
}
