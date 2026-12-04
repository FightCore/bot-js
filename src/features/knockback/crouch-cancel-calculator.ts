import { Character } from '../../shared/models/character.js';
import { Hitbox } from '../../shared/models/hitbox.js';

// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class CrouchCancelCalculator {
  public static calculateCrouchCancel(hitbox: Hitbox, character: Character): number {
    return this.calculate(hitbox, character, 120);
  }

  public static calculateASDIDown(hitbox: Hitbox, character: Character): number {
    return this.calculate(hitbox, character, 80);
  }

  public static calculate(hitbox: Hitbox, character: Character, knockbackTarget: number): number {
    return (
      ((100 + character.characterStatistics.weight) / 14) *
        (((100 / hitbox.knockbackGrowth) * (knockbackTarget - hitbox.baseKnockback) - 18) / (hitbox.damage + 2)) -
      hitbox.damage
    );
  }

  public static meetsKnockbackTarget(hitbox: Hitbox, character: Character, knockbackTarget: number): boolean {
    // Weight dependant set knockback formula as found on the following sources:
    // - IKneeData: https://github.com/schmooblidon/schmooblidon.github.io/blob/09c8d4303ce6d98d62918073b474099b5ed9a026/calculatormaths.js#L101
    // - standardtoaster/magus on Smashboards: https://smashboards.com/threads/melee-knockback-values.334245/post-15368915
    const knockback =
      (((hitbox.setKnockback * 10) / 20 + 1) * 1.4 * (200 / (character.characterStatistics.weight + 100)) + 18) *
        (hitbox.knockbackGrowth / 100) +
      hitbox.baseKnockback;

    // The move can be CCed/ASDIed by the given character if the knockback target is NOT met.
    return knockback >= knockbackTarget;
  }
}
