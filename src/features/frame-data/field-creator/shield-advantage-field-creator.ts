import { InfoLine } from '../../../shared/embeds/formatting/info-line.js';
import { Hitbox } from '../../../shared/models/hitbox.js';
import { Move } from '../../../shared/models/move.js';
import { ShieldAdvantageCalculator } from '../calculation/shield-advantange-calculator.js';

// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class ShieldAdvantageFieldCreator {
  /**
   *
   * Calculates the shield advantage for the provided hitboxes and formats it
   * into a single message.
   * @param hitboxes the hitboxes to create the shield advantage field for.
   * @param move the associated move.
   * @returns the created shield advantage field or undefined if no shield advantage can be calculated.
   */
  public static createShieldAdvantageField(hitboxes: Hitbox[], move: Move): string | undefined {
    const shieldAdvantages = hitboxes.map((hitbox) => ShieldAdvantageCalculator.calculate(move, hitbox));
    if (shieldAdvantages.every((advantage) => !advantage)) {
      return undefined;
    }

    const property = { title: 'Shield advantage', value: shieldAdvantages.join('/') };

    return InfoLine.createLine(property);
  }
}
