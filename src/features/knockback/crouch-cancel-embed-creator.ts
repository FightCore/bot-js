import { KnockbackEmbedCreator } from './knockback-embed-creator.js';

export class CrouchCancelEmbedCreator extends KnockbackEmbedCreator {
  public constructor() {
    super(120, 'Crouch cancel', 'CCed');
  }
}
