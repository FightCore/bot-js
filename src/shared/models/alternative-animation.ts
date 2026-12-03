import { AnimationCredit } from './animation-credit.js';

export interface AlternativeAnimation {
  description: string;
  gifUrl: string;
  webmUrl: string;
  pngUrl: string;
  credit: AnimationCredit;
}
