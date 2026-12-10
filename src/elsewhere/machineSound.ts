import type { Atmosphere } from "./worlds";
import { vendingTiming } from "./vending";

type Cue =
  | "lift"
  | "coin"
  | "return"
  | "pull"
  | "motor"
  | "landing"
  | "pickup"
  | "switch"
  | "party";

/** One gesture-unlocked instrument for the whole cabinet. No looping soundtrack or remote audio. */
export class MachineSound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private dust: AudioBuffer | null = null;
  private enabled = true;

  enable(value: boolean) {
    this.enabled = value;
    if (this.ctx && this.master)
      this.master.gain.setTargetAtTime(
        value ? 0.42 : 0,
        this.ctx.currentTime,
        0.015,
      );
  }

  prime() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const ctx = new AudioContext(),
          master = ctx.createGain();
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.ratio.value = 5;
        master.gain.value = 0.42;
        master.connect(limiter).connect(ctx.destination);
        this.ctx = ctx;
        this.master = master;
        this.dust = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const samples = this.dust.getChannelData(0);
        for (let i = 0; i < samples.length; i++)
          samples[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === "suspended")
        void this.ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional on browsers with no Web Audio. */
    }
  }

  private envelope(at: number, length: number, level: number) {
    const ctx = this.ctx!,
      gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    gain.connect(this.master!);
    return gain;
  }

  private tone(
    at: number,
    length: number,
    from: number,
    to: number,
    level: number,
    type: OscillatorType = "sine",
  ) {
    const osc = this.ctx!.createOscillator(),
      gain = this.envelope(at, length, level);
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    osc.connect(gain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(at);
    osc.stop(at + length + 0.006);
  }

  private clatter(
    at: number,
    length: number,
    hz: number,
    level: number,
    q = 1,
  ) {
    if (!this.dust) return;
    const ctx = this.ctx!,
      noise = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = this.envelope(at, length, level);
    noise.buffer = this.dust;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = q;
    noise.connect(filter).connect(gain);
    noise.onended = () => {
      noise.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    noise.start(at, Math.random() * 0.4, length);
  }

  play(cue: Cue, atmosphere: Atmosphere, rank = 0, reduced = false) {
    const ctx = this.ctx;
    if (!this.enabled || !ctx || ctx.state === "closed") return;
    const t = ctx.currentTime + 0.01;
    const hue = { day: 1, dark: 0.78, haze: 0.89, wtf: 1.17 }[atmosphere];
    const tone = (
      offset: number,
      length: number,
      a: number,
      b: number,
      level: number,
      type?: OscillatorType,
    ) => this.tone(t + offset, length, a * hue, b * hue, level, type);
    const sound = (
      offset: number,
      length: number,
      hz: number,
      level: number,
      q?: number,
    ) => this.clatter(t + offset, length, hz, level, q);
    switch (cue) {
      case "switch":
        sound(0, 0.06, 1900, 0.17);
        tone(0, 0.105, 575, 410, 0.065, "triangle");
        break;
      case "lift":
        sound(0, 0.085, 3000, 0.14, 3);
        tone(0, 0.15, 1920, 1690, 0.078);
        break;
      case "return":
        tone(0, 0.18, 360, 183, 0.09, "triangle");
        sound(0.04, 0.1, 850, 0.13);
        break;
      case "coin":
        for (let i = 0; i < 3; i++) {
          sound(i * 0.043, 0.085, 2400 - i * 370, 0.2 - i * 0.04, 2.5);
          tone(
            i * 0.043,
            0.16,
            2210 - i * 470,
            1700 - i * 330,
            0.09 - i * 0.015,
          );
        }
        tone(0.15, 0.22, 784, 780, 0.13, "triangle");
        tone(0.23, 0.31, 1174, 1172, 0.09);
        break;
      case "pull":
        sound(0, 0.14, 1100, 0.28, 2);
        tone(0, 0.2, 123, 58, 0.28, "triangle");
        break;
      case "motor": {
        const timing = vendingTiming(reduced),
          roll = (timing.land - timing.release) / 1000;
        for (let i = 0; i < (reduced ? 3 : 9); i++) {
          const at = 0.042 * i + 0.004 * i * i;
          sound(at, 0.05 + i * 0.003, 2250 - i * 115, 0.22 - i * 0.01, 2.3);
          tone(at, 0.085, 165 + i * 22, 79 + i * 13, 0.1, "triangle");
        }
        const at = timing.release / 1000;
        sound(at, 0.105, 750, 0.24);
        tone(
          at,
          roll * 0.89,
          atmosphere === "wtf" ? 215 : 340,
          77,
          0.14,
          "triangle",
        );
        sound(at + roll * 0.33, roll * 0.56, 590, 0.24, 0.7);
        sound(at + roll * 0.8, 0.075, 1300, 0.21, 2);
        break;
      }
      case "landing":
        sound(0, 0.13, 510, 0.33, 1.2);
        tone(0, 0.19, 114, 47, 0.35, "triangle");
        sound(0.095, 0.1, 1500, 0.21, 2);
        tone(0.077, 0.23, 990, 547, 0.071);
        for (const [i, note] of (rank >= 3
          ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
          : [523.25, 783.99, 1046.5]
        ).entries())
          tone(
            0.16 + i * 0.066,
            0.39 + i * 0.045,
            note,
            note * 0.999,
            0.1 - i * 0.011,
            i < 2 ? "triangle" : "sine",
          );
        break;
      case "pickup":
        sound(0, 0.115, 1350, 0.115);
        tone(0, 0.26, 660, 899, 0.095, "triangle");
        tone(0.07, 0.33, 1180, 1175, 0.073);
        break;
      case "party":
        sound(0, 0.13, 1000, 0.35, 1.2);
        [262, 370, 523, 698].forEach((note, i) =>
          tone(0.04 + i * 0.055, 0.25, note * 0.7, note, 0.075, "triangle"),
        );
        break;
    }
  }

  dispose() {
    const ctx = this.ctx;
    this.ctx = this.master = this.dust = null;
    if (ctx && ctx.state !== "closed") void ctx.close().catch(() => {});
  }
}
