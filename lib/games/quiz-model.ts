import type { Text } from '../i18n';

export type QuestionTier = 0 | 1 | 2;
export type Question = {
  id: string;
  prompt: Text;
  choices: Text[];
  correct: number;
  explanation: Text;
  source: string;
  visual?: string;
  tier?: QuestionTier;
};

export function quiz(id: string, prompt: Text, choices: Text[], explanation: Text, source: string, tier: QuestionTier = 0): Question {
  return { id, prompt, choices, correct: 0, explanation, source, tier };
}
