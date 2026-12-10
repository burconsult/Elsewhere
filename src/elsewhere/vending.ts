/** The same phase boundaries drive the cabinet, the stock hand-off and the sound cues. */
export const vendingTiming = (reduced: boolean) =>
  reduced
    ? { release: 120, land: 400, done: 480 }
    : { release: 520, land: 1420, done: 1550 };

export type VendPhase = "idle" | "credited" | "vending" | "tray";
export type MachineTarget = "slot" | "lever" | "pickup";
export type MachineAnchors = Partial<
  Record<MachineTarget, HTMLButtonElement | null>
>;
