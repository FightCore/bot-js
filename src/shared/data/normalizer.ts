// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class Normalizer {
  public static normalize(input: string): string {
    return input.replace(/[^a-z0-9]/gi, '').toLowerCase();
  }
}
