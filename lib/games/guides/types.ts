import type { Text } from '@/lib/i18n';

export type GameGuide = {
  objective: Text;
  steps: readonly Text[];
  score: Text;
  tip: Text;
  controls: Text;
};
