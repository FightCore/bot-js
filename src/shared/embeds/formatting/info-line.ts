import { LineProperty } from './line-property.js';
import { PropertyType } from './property-type.js';

// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class InfoLine {
  /**
   * Creates a line to display within the discord chat
   * In the format of **title**: value
   * If the value is falsely, will return undefined instead.
   * @param lineProperty the property to convert.
   * @returns the converted line.
   */
  public static createLineWithTitle(title: string, value: PropertyType): string | undefined {
    if (!value) {
      return undefined;
    }

    if (typeof value === 'string' && value.startsWith('/')) {
      return undefined;
    }

    return `**${title}**: ${value.toString()}`;
  }

  /**
   * Creates a line to display within the discord chat
   * In the format of **title**: value
   * If the value is falsely, will return undefined instead.
   * @param lineProperty the property to convert.
   * @returns the converted line.
   */
  public static createLine(lineProperty: LineProperty): string | undefined {
    return InfoLine.createLineWithTitle(lineProperty.title, lineProperty.value);
  }
}
