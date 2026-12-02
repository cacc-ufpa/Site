/**
 * O brilho de uma célula morta é multiplicado por este valor a cada passo, então as células se apagam aos poucos em vez
 * de sumir de uma vez.
 */
const AFTERGLOW = 0.55;

/** Move-se para baixo e para a direita; cópias espelhadas seguem as outras diagonais. */
const GLIDER = [
  [1, 0],
  [2, 1],
  [0, 2],
  [1, 2],
  [2, 2],
] as const;

/**
 * O Jogo da Vida de Conway em uma grade que dá a volta nas bordas, então um padrão que sai por um lado volta pelo
 * outro.
 */
export class Life {
  private alive: Uint8Array;
  private next: Uint8Array;
  /** 1 para células vivas, decaindo para 0 depois que morrem. */
  readonly brightness: Float32Array;
  population = 0;
  /**
   * Passos consecutivos sem mudança na população: a grade se estabilizou em padrões parados ou pequenos osciladores.
   */
  quietSteps = 0;

  constructor(
    readonly cols: number,
    readonly rows: number,
  ) {
    this.alive = new Uint8Array(cols * rows);
    this.next = new Uint8Array(cols * rows);
    this.brightness = new Float32Array(cols * rows);
  }

  isAlive(col: number, row: number): boolean {
    return this.alive[this.index(col, row)] === 1;
  }

  revive(col: number, row: number) {
    const i = this.index(col, row);
    if (!this.alive[i]) this.population++;
    this.alive[i] = 1;
    this.brightness[i] = 1;
  }

  randomize(density: number) {
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (Math.random() < density) this.revive(col, row);
      }
    }
  }

  addGlider(col: number, row: number, mirrorX = false, mirrorY = false) {
    for (const [x, y] of GLIDER)
      this.revive(col + (mirrorX ? 2 - x : x), row + (mirrorY ? 2 - y : y));
  }

  step() {
    const { cols, rows, alive, next, brightness } = this;
    let population = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        let neighbours = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx || dy)
              neighbours += alive[this.index(col + dx, row + dy)] ?? 0;
          }
        }
        const i = row * cols + col;
        const survives =
          neighbours === 3 || (neighbours === 2 && alive[i] === 1);
        next[i] = survives ? 1 : 0;
        brightness[i] = survives ? 1 : (brightness[i] ?? 0) * AFTERGLOW;
        if (survives) population++;
      }
    }
    this.alive = next;
    this.next = alive;
    this.quietSteps = population === this.population ? this.quietSteps + 1 : 0;
    this.population = population;
  }

  private index(col: number, row: number): number {
    const c = ((col % this.cols) + this.cols) % this.cols;
    const r = ((row % this.rows) + this.rows) % this.rows;
    return r * this.cols + c;
  }
}
