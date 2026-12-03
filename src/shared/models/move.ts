import { AlternativeAnimation } from './alternative-animation.js';
import { AnimationCredit } from './animation-credit.js';
import { Hit } from './hit.js';
import { MoveType } from './move-type.js';
import { Source } from './source.js';

export interface Move {
  id: number;
  name: string;
  normalizedName: string;
  hits: Hit[];
  landLag?: number;
  lCanceledLandLag?: number;
  totalFrames: number;
  iasa?: number;
  autoCancelBefore?: number;
  autoCancelAfter?: number;
  start?: number;
  end?: number;
  type: MoveType;
  notes?: string;
  percent?: string;
  source: string;
  landingFallSpecialLag?: number;
  gifUrl: string;
  isInterpolated: boolean;
  sources?: Source[];
  alternativeAnimations?: AlternativeAnimation[];
  animationCredit?: AnimationCredit;
}
