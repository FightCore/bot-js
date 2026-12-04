import { Hitbox } from './hitbox.js';

export interface Hitlag {
  name: string;
  hitlagDefender: number;
  hitlagAttacker: number;
  hitlagDefenderCrouch: number;
  hitlagAttackerCrouch: number;
}

export function createFromHitbox(hitbox: Hitbox): Hitlag {
  return {
    name: hitbox.name,
    hitlagDefender: hitbox.hitlagDefender,
    hitlagAttacker: hitbox.hitlagAttacker,
    hitlagDefenderCrouch: hitbox.hitlagDefenderCrouched,
    hitlagAttackerCrouch: hitbox.hitlagAttackerCrouched,
  };
}
