// TODO: Convert to interface.
export class MoveAlias {
  public move: string;
  public alias: string[];

  public constructor(move: string, alias: string[]) {
    this.move = move;
    this.alias = alias;
  }
}
