export enum CustomInteractionType {
  CorrectMove = 'correct-move',
  AerialMove = 'aerial-move',
  HitSelect = 'hit-select',
  AlternativeAnimation = 'alternative-animation',
}

export function isCustomInteractionType(value: string): value is CustomInteractionType {
  return (Object.values(CustomInteractionType) as string[]).includes(value);
}
