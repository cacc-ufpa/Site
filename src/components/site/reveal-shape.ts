/** Waves that bend the outline: how many lobes each adds around the circle, and its largest share of the radius. */
const WAVES = [
  { lobes: 2, maxAmplitude: 0.22 },
  { lobes: 3, maxAmplitude: 0.15 },
  { lobes: 5, maxAmplitude: 0.08 },
] as const;

type Wave = {
  lobes: number;
  maxAmplitude: number;
  amplitude: number;
  phase: number;
};

/** A blob whose outline is a circle bent by a few sine waves; drifting the waves reshapes it. */
export class RevealShape {
  private readonly waves: Wave[];
  /** Largest value `scaleAt` can return, for bounding the area to check. */
  readonly maxScale =
    1 + WAVES.reduce((sum, wave) => sum + wave.maxAmplitude, 0);

  constructor(private readonly random: () => number = Math.random) {
    this.waves = WAVES.map((wave) => ({
      ...wave,
      amplitude: random() * wave.maxAmplitude,
      phase: random() * 2 * Math.PI,
    }));
  }

  /** Multiplier of the base radius in the direction of `angle` (radians). */
  scaleAt(angle: number): number {
    return this.waves.reduce(
      (scale, { lobes, amplitude, phase }) =>
        scale + amplitude * Math.sin(lobes * angle + phase),
      1,
    );
  }

  /** Randomly reshapes the outline; `amount` 0 leaves it as is, 1 is a strong change. */
  drift(amount: number) {
    for (const wave of this.waves) {
      wave.phase += (this.random() - 0.5) * 2 * amount;
      const amplitude =
        wave.amplitude + (this.random() - 0.5) * amount * wave.maxAmplitude;
      wave.amplitude = Math.min(wave.maxAmplitude, Math.max(0, amplitude));
    }
  }
}
