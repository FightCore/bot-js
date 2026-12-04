export enum KnockbackMode {
  CrouchCancel = 'cc',
  AsdiDown = 'asdi',
}

export interface KnockbackModeInfo {
  /** The knockback value at which the technique stops working. */
  knockbackTarget: number;
  longTerm: string;
}

export const knockbackModes: Record<KnockbackMode, KnockbackModeInfo> = {
  [KnockbackMode.CrouchCancel]: { knockbackTarget: 120, longTerm: 'Crouch cancel' },
  [KnockbackMode.AsdiDown]: { knockbackTarget: 80, longTerm: 'ASDI down' },
};

export function isKnockbackMode(value: string | undefined): value is KnockbackMode {
  return (Object.values(KnockbackMode) as (string | undefined)[]).includes(value);
}
