/** A cell's brightness is multiplied by this every step, so each drop leaves a fading trail. */
const TRAIL_DECAY = 0.88;
/** Chance per step that a lit cell flips its digit, so trails flicker like live data instead of standing still. */
const FLIP_CHANCE = 0.03;
/** Rows a drop falls per step; each column gets its own speed so they don't march in lockstep. */
const MIN_SPEED = 0.25;
const MAX_SPEED = 0.8;
/** Longest wait above the top before a column falls again, as a share of the grid height; shorter means denser rain. */
const MAX_WAIT = 0.3;

/** Columns of 0s and 1s falling down a grid, each drop leaving a fading trail. */
export class BinaryRain {
  /** 1 where a drop just passed, decaying toward 0 behind it. */
  readonly brightness: Float32Array;
  /** Every cell keeps the last digit that fell through it (random at first), so dark cells still hold hidden bits. */
  readonly digits: Uint8Array;
  /** Row of each column's drop; negative while the column waits above the top to fall again. */
  readonly heads: Float32Array;
  readonly speeds: Float32Array;

  constructor(
    readonly cols: number,
    readonly rows: number,
    private readonly random: () => number = Math.random,
  ) {
    this.brightness = new Float32Array(cols * rows);
    this.digits = new Uint8Array(cols * rows);
    this.heads = new Float32Array(cols);
    this.speeds = new Float32Array(cols);
    for (let i = 0; i < this.digits.length; i++)
      this.digits[i] = random() < 0.5 ? 0 : 1;
    for (let col = 0; col < cols; col++) {
      // Spread over twice the height so drops start at different points instead of all entering at the top.
      this.heads[col] = random() * rows * 2 - rows;
      this.speeds[col] = this.randomSpeed();
    }
  }

  step() {
    const { brightness, digits, heads, speeds, cols, rows, random } = this;
    for (let i = 0; i < brightness.length; i++) {
      brightness[i]! *= TRAIL_DECAY;
      if (brightness[i]! > 0.05 && random() < FLIP_CHANCE)
        digits[i] = 1 - digits[i]!;
    }
    for (let col = 0; col < cols; col++) {
      const from = Math.floor(heads[col]!) + 1;
      heads[col]! += speeds[col]!;
      const to = Math.min(Math.floor(heads[col]!), rows - 1);
      for (let row = Math.max(from, 0); row <= to; row++) {
        const i = row * cols + col;
        brightness[i] = 1;
        digits[i] = random() < 0.5 ? 0 : 1;
      }
      if (heads[col]! >= rows) {
        heads[col] = -1 - random() * rows * MAX_WAIT;
        speeds[col] = this.randomSpeed();
      }
    }
  }

  flip(col: number, row: number) {
    const i = row * this.cols + col;
    this.digits[i] = 1 - this.digits[i]!;
  }

  private randomSpeed() {
    return MIN_SPEED + this.random() * (MAX_SPEED - MIN_SPEED);
  }
}
