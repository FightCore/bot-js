import 'reflect-metadata';

import { Container } from 'inversify';
import { Logger } from 'winston';

import { DiscordClient } from './discord-client.js';
import { CharacterCommand } from './features/character/character-command.js';
import { FeedbackHubClient } from './features/feedback/feedback-hub-client.js';
import { FrameDataCommand } from './features/frame-data/frame-data-command.js';
import { ASDIDownCommand } from './features/knockback/asdi-down-command.js';
import { CrouchCancelCommand } from './features/knockback/crouch-cancel-command.js';
import { Command } from './shared/commands/command.js';
import { RegisterCommands } from './shared/commands/register-commands.js';
import { Symbols } from './shared/config/symbols.js';
import { AliasParser } from './shared/data/alias-parser.js';
import { FailureStore } from './shared/data/failure-store.js';
import { Loader } from './shared/data/loader.js';
import { Search } from './shared/data/search.js';
import { AutoCompleteInteractionHandler } from './shared/interactions/auto-complete-interaction-handler.js';
import { CommandInteractionHandler } from './shared/interactions/command-interaction-handler.js';
import { ComponentInteractionHandler } from './shared/interactions/component-interaction-handler.js';
import { MessageInteractionHandler } from './shared/interactions/message-interaction-handler.js';
import { ModalInteractionHandler } from './shared/interactions/modal-interaction-handler.js';
import { FullSearch } from './shared/search/full-search.js';
import { SearchStep } from './shared/search/search-step.js';
import { CharacterSearchStep } from './shared/search/steps/character-search-step.js';
import { FindMoveSearchStep } from './shared/search/steps/find-move-search-step.js';
import { HelpSearchStep } from './shared/search/steps/help-search-step.js';
import { MoveIdSearchStep } from './shared/search/steps/move-id-search-step.js';
import { MoveListSearchStep } from './shared/search/steps/move-list-search-step.js';
import { SingleMoveSearchStep } from './shared/search/steps/single-move-search-step.js';
import { UniqueMoveSearchStep } from './shared/search/steps/unique-move-search-step.js';
import { LogSingleton } from './shared/utils/logs-singleton.js';

const container = new Container();
container.bind<FailureStore>(FailureStore).toSelf().inSingletonScope();
container.bind<Logger>(Symbols.Logger).toConstantValue(LogSingleton.getLogger());
container.bind<Loader>(Loader).toSelf().inSingletonScope();
container.bind<AliasParser>(AliasParser).toSelf().inSingletonScope();
container.bind<Search>(Search).toSelf().inSingletonScope();
container.bind<Container>(Container).toConstantValue(container);
container.bind<DiscordClient>(DiscordClient).toSelf();

container.bind<SearchStep>('SearchSteps').to(UniqueMoveSearchStep);
container.bind<SearchStep>('SearchSteps').to(HelpSearchStep);
container.bind<SearchStep>('SearchSteps').to(CharacterSearchStep);
container.bind<SearchStep>('SearchSteps').to(MoveListSearchStep);
container.bind<SearchStep>('SearchSteps').to(SingleMoveSearchStep);
container.bind<SearchStep>('SearchSteps').to(FindMoveSearchStep);
container.bind<SearchStep>('SearchSteps').to(MoveIdSearchStep);

container.bind<FullSearch>(FullSearch).toSelf().inSingletonScope();

container.bind<Command>('Command').to(FrameDataCommand);
container.bind<Command>('Command').to(CrouchCancelCommand);
container.bind<Command>('Command').to(ASDIDownCommand);
container.bind<Command>('Command').to(CharacterCommand);
container.bind<RegisterCommands>(RegisterCommands).toSelf();
container.bind<CommandInteractionHandler>(CommandInteractionHandler).toSelf().inTransientScope();
container.bind<MessageInteractionHandler>(MessageInteractionHandler).toSelf().inTransientScope();
container.bind<AutoCompleteInteractionHandler>(AutoCompleteInteractionHandler).toSelf().inTransientScope();
container.bind<ComponentInteractionHandler>(ComponentInteractionHandler).toSelf().inTransientScope();
container.bind<ModalInteractionHandler>(ModalInteractionHandler).toSelf().inTransientScope();
container.bind<FeedbackHubClient>(FeedbackHubClient).toSelf().inSingletonScope();

try {
  const client = container.get<DiscordClient>(DiscordClient);
  client.login();
} catch {
  // Don't do anything and continue.
}
