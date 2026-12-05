import { AnimationCredit } from './animation-credit.js';

export interface AlternativeAnimation {
  description: string;
  gifUrl: string;
  webmUrl: string;
  pngUrl: string;
  credit: AnimationCredit;
}

export function sortAlternativeAnimation(a: AlternativeAnimation, b: AlternativeAnimation): number {
  return a.description.localeCompare(b.description);
}
