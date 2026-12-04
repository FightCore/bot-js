import { inject, injectable } from 'inversify';

import { Loader } from '../../shared/data/loader.js';
import { FullSearch } from '../../shared/search/full-search.js';
import { CrouchCancelEmbedCreator } from './crouch-cancel-embed-creator.js';
import { KnockbackCommand } from './knockback-command.js';
import { KnockbackEmbedCreator } from './knockback-embed-creator.js';

@injectable()
export class CrouchCancelCommand extends KnockbackCommand {
  public constructor(search: FullSearch, @inject(Loader) loader: Loader) {
    super(search, loader);
  }

  public embedCreator: KnockbackEmbedCreator = new CrouchCancelEmbedCreator();

  public get commandNames(): string[] {
    return ['cc', 'crouchcancel'];
  }
}
