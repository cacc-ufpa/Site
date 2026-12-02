/**
 * Ondas que curvam o contorno: quantos lóbulos cada uma acrescenta em volta do círculo e a sua maior fração do raio.
 */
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

/** Uma mancha cujo contorno é um círculo curvado por algumas ondas senoidais; deslocar as ondas a remodela. */
export class RevealShape {
  private readonly waves: Wave[];
  /** Maior valor que `scaleAt` pode retornar, para limitar a área a verificar. */
  readonly maxScale =
    1 + WAVES.reduce((sum, wave) => sum + wave.maxAmplitude, 0);

  constructor(private readonly random: () => number = Math.random) {
    this.waves = WAVES.map((wave) => ({
      ...wave,
      amplitude: random() * wave.maxAmplitude,
      phase: random() * 2 * Math.PI,
    }));
  }

  /** Multiplicador do raio base na direção de `angle` (radianos). */
  scaleAt(angle: number): number {
    return this.waves.reduce(
      (scale, { lobes, amplitude, phase }) =>
        scale + amplitude * Math.sin(lobes * angle + phase),
      1,
    );
  }

  /** Remodela o contorno aleatoriamente; `amount` 0 o deixa como está, 1 é uma mudança forte. */
  drift(amount: number) {
    for (const wave of this.waves) {
      wave.phase += (this.random() - 0.5) * 2 * amount;
      const amplitude =
        wave.amplitude + (this.random() - 0.5) * amount * wave.maxAmplitude;
      wave.amplitude = Math.min(wave.maxAmplitude, Math.max(0, amplitude));
    }
  }
}
