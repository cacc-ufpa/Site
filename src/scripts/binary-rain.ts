/** O brilho de uma célula é multiplicado por este valor a cada passo, então cada gota deixa um rastro que se apaga. */
const TRAIL_DECAY = 0.88;
/**
 * Chance, por passo, de uma célula acesa trocar o dígito, para que os rastros pisquem como dados ao vivo em vez de
 * ficarem parados.
 */
const FLIP_CHANCE = 0.03;
/** Linhas que uma gota cai por passo; cada coluna tem a sua velocidade para que não marchem em sincronia. */
const MIN_SPEED = 0.25;
const MAX_SPEED = 0.8;
/**
 * Maior espera acima do topo antes de uma coluna cair de novo, como fração da altura da grade; menor significa chuva
 * mais densa.
 */
const MAX_WAIT = 0.3;

/** Colunas de 0s e 1s caindo por uma grade, cada gota deixando um rastro que se apaga. */
export class BinaryRain {
  /** 1 onde uma gota acabou de passar, decaindo para 0 atrás dela. */
  readonly brightness: Float32Array;
  /**
   * Cada célula guarda o último dígito que caiu por ela (aleatório no início), então células escuras ainda guardam bits
   * ocultos.
   */
  readonly digits: Uint8Array;
  /** Linha da gota de cada coluna; negativa enquanto a coluna espera acima do topo para cair de novo. */
  readonly heads: Float32Array;
  readonly speeds: Float32Array;
  readonly cols: number;
  readonly rows: number;
  private readonly random: () => number;

  // Campos declarados à parte, e não como parâmetros do construtor, para que o Node puro rode este arquivo
  // (scripts/readme-banner.ts): a remoção de tipos do Node não aceita propriedades de parâmetro.
  constructor(cols: number, rows: number, random: () => number = Math.random) {
    this.cols = cols;
    this.rows = rows;
    this.random = random;
    this.brightness = new Float32Array(cols * rows);
    this.digits = new Uint8Array(cols * rows);
    this.heads = new Float32Array(cols);
    this.speeds = new Float32Array(cols);
    for (let i = 0; i < this.digits.length; i++)
      this.digits[i] = random() < 0.5 ? 0 : 1;
    for (let col = 0; col < cols; col++) {
      // Espalhadas pelo dobro da altura para que as gotas comecem em pontos diferentes em vez de todas entrarem pelo
      // topo.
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
