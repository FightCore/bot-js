import { inject, injectable } from 'inversify';

import { CrouchCancelCommandNames } from '../../shared/commands/command-names.js';
import { Loader } from '../../shared/data/loader.js';
import { FullSearch } from '../../shared/search/full-search.js';
import { KnockbackCommand } from './knockback-command.js';
import { KnockbackMode } from './knockback-mode.js';

@injectable()
export class CrouchCancelCommand extends KnockbackCommand {
  public constructor(search: FullSearch, @inject(Loader) loader: Loader) {
    super(search, loader);
  }

  public mode = KnockbackMode.CrouchCancel;

  public get commandNames(): string[] {
    return CrouchCancelCommandNames;
  }
}
