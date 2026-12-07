import { Move } from '../../../shared/models/move.js';

export interface ComponentConfiguration {
  showAerialButton: boolean;
  aerialVariant?: Move;
  showPossibleMoves: boolean;
  showActionBar: boolean;
  showAlternativeAnimation: boolean;
  showHit: boolean;
}
