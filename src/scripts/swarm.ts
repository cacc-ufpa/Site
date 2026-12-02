export interface Boid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** O bando do boid: ele só se alinha e se aproxima dos boids do mesmo bando. */
  group: number;
}

type Point = { x: number; y: number };

/** Distância em que um boid enxerga os vizinhos com que se alinha e de que se aproxima. */
const VIEW_PX = 60;
/** Abaixo desta distância, os vizinhos se afastam, para o bando não colapsar em um ponto. */
const PERSONAL_SPACE_PX = 20;
/** Velocidades em px/s: devagar de propósito, porque o enxame é fundo, não o assunto da página. */
const MIN_SPEED = 15;
const MAX_SPEED = 35;
/** Pesos das três regras, em 1/s (alinhamento) e 1/s² (coesão e separação). */
const ALIGNMENT = 1.2;
const COHESION = 0.35;
const SEPARATION = 8;
/**
 * Tamanho de cada bando, sorteado neste intervalo. Se todos seguissem qualquer vizinho, bandos que se cruzam se
 * fundiriam para sempre, e depois de um tempo a tela teria poucos bandos enormes; com bandos fixos, eles continuam
 * pequenos e numerosos, e o sorteio evita que todos tenham a mesma cara.
 */
export const GROUP_SIZES = { min: 6, max: 18 };
/** Peso, em 1/s², do desvio de boids de outros bandos, que mantém os bandos espalhados pela tela. */
const AVOID_OTHER_GROUPS = 1.5;
/** Raio em que um bando nasce, para já começar reunido em vez de espalhado pela tela. */
const SPAWN_RADIUS_PX = 50;
/** Um empurrão aleatório pequeno a cada passo, para o movimento dos bandos não ficar previsível. */
const WANDER = 30;
/** Raio em volta do ponteiro de onde os boids fogem, abrindo caminho. */
export const POINTER_RADIUS_PX = 120;
const POINTER_PUSH = 400;

/**
 * Boids de Reynolds divididos em bandos: cada boid se alinha com os vizinhos do próprio bando, se aproxima do centro
 * deles, desvia dos outros bandos e se afasta de qualquer boid perto demais. O mundo dá a volta nas bordas, como a
 * grade do Jogo da Vida, então quem sai por um lado volta pelo outro.
 */
export class Swarm {
  readonly boids: Boid[] = [];
  /**
   * Os boids agrupados em células do tamanho da visão: os vizinhos de um boid só podem estar na célula dele e nas oito
   * em volta, então o custo de um passo cresce com a quantidade de boids, não com o quadrado dela.
   */
  private grid: number[][] = [];
  private gridCols = 1;
  private gridRows = 1;

  constructor(
    public width: number,
    public height: number,
    count: number,
    private readonly random: () => number = Math.random,
  ) {
    const sizes = this.groupSizes(count);
    sizes.forEach((size, group) => {
      const origin = {
        x: this.random() * width,
        y: this.random() * height,
        heading: this.random() * Math.PI * 2,
      };
      for (let i = 0; i < size; i++) this.spawn(origin, group);
    });
  }

  /** Sorteia o tamanho de cada bando até somar `count`. */
  private groupSizes(count: number) {
    const { min, max } = GROUP_SIZES;
    const sizes: number[] = [];
    let left = count;
    while (left > 0) {
      const size = Math.min(
        left,
        min + Math.floor(this.random() * (max - min + 1)),
      );
      sizes.push(size);
      left -= size;
    }
    // A sobra pode ficar menor que o mínimo; ela entra no bando anterior em vez de virar um bando minúsculo.
    if (sizes.length > 1 && sizes.at(-1)! < min)
      sizes.push(sizes.pop()! + sizes.pop()!);
    return sizes;
  }

  /** Um boid novo perto da origem do bando, já na direção dele. */
  private spawn(
    origin: { x: number; y: number; heading: number },
    group: number,
  ) {
    const offset = this.random() * Math.PI * 2;
    const distance = this.random() * SPAWN_RADIUS_PX;
    const speed = MIN_SPEED + this.random() * (MAX_SPEED - MIN_SPEED);
    this.boids.push({
      x: wrap(origin.x + Math.cos(offset) * distance, this.width),
      y: wrap(origin.y + Math.sin(offset) * distance, this.height),
      vx: Math.cos(origin.heading) * speed,
      vy: Math.sin(origin.heading) * speed,
      group,
    });
  }

  /** Muda o tamanho do mundo, trazendo para dentro dele os boids que ficaram de fora. */
  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    for (const boid of this.boids) {
      boid.x = wrap(boid.x, width);
      boid.y = wrap(boid.y, height);
    }
  }

  /** Avança `dt` segundos. Com `pointer`, os boids em volta dele fogem. */
  step(dt: number, pointer: Point | null = null) {
    this.buildGrid();
    const accelerations = this.boids.map((boid) =>
      this.acceleration(boid, pointer),
    );
    this.boids.forEach((boid, i) => {
      const { x: ax, y: ay } = accelerations[i]!;
      boid.vx += ax * dt;
      boid.vy += ay * dt;
      clampSpeed(boid);
      boid.x = wrap(boid.x + boid.vx * dt, this.width);
      boid.y = wrap(boid.y + boid.vy * dt, this.height);
    });
  }

  private acceleration(boid: Boid, pointer: Point | null): Point {
    let neighbors = 0;
    let sumVx = 0;
    let sumVy = 0;
    let sumDx = 0;
    let sumDy = 0;
    let ax = 0;
    let ay = 0;
    for (const other of this.nearby(boid)) {
      if (other === boid) continue;
      const dx = this.delta(other.x - boid.x, this.width);
      const dy = this.delta(other.y - boid.y, this.height);
      const distance = Math.hypot(dx, dy);
      if (distance >= VIEW_PX || distance === 0) continue;
      if (other.group === boid.group) {
        neighbors++;
        sumVx += other.vx;
        sumVy += other.vy;
        sumDx += dx;
        sumDy += dy;
      } else {
        const push = (VIEW_PX - distance) * AVOID_OTHER_GROUPS;
        ax -= (dx / distance) * push;
        ay -= (dy / distance) * push;
      }
      if (distance < PERSONAL_SPACE_PX) {
        const push = (PERSONAL_SPACE_PX - distance) * SEPARATION;
        ax -= (dx / distance) * push;
        ay -= (dy / distance) * push;
      }
    }
    if (neighbors > 0) {
      ax += (sumVx / neighbors - boid.vx) * ALIGNMENT;
      ay += (sumVy / neighbors - boid.vy) * ALIGNMENT;
      ax += (sumDx / neighbors) * COHESION;
      ay += (sumDy / neighbors) * COHESION;
    }
    ax += (this.random() * 2 - 1) * WANDER;
    ay += (this.random() * 2 - 1) * WANDER;
    if (pointer) {
      const dx = boid.x - pointer.x;
      const dy = boid.y - pointer.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 0 && distance < POINTER_RADIUS_PX) {
        const push = (1 - distance / POINTER_RADIUS_PX) * POINTER_PUSH;
        ax += (dx / distance) * push;
        ay += (dy / distance) * push;
      }
    }
    return { x: ax, y: ay };
  }

  /**
   * Pares de boids do mesmo bando a menos de `maxDistance` um do outro, cada par uma vez, sem contar a volta nas bordas:
   * são as ligações desenhadas dentro de cada bando, e uma ligação atravessando a tela inteira não faria sentido. Só
   * enxerga as células vizinhas, então `maxDistance` não pode passar da visão.
   */
  *pairs(maxDistance: number): Generator<[Boid, Boid, number]> {
    this.buildGrid();
    for (const boid of this.boids) {
      for (const other of this.nearby(boid)) {
        if (other.group !== boid.group) continue;
        if (other.x < boid.x || (other.x === boid.x && other.y <= boid.y))
          continue;
        const distance = Math.hypot(other.x - boid.x, other.y - boid.y);
        if (distance < maxDistance) yield [boid, other, distance];
      }
    }
  }

  private buildGrid() {
    this.gridCols = Math.max(1, Math.floor(this.width / VIEW_PX));
    this.gridRows = Math.max(1, Math.floor(this.height / VIEW_PX));
    this.grid = Array.from({ length: this.gridCols * this.gridRows }, () => []);
    this.boids.forEach((boid, i) => this.grid[this.cellOf(boid)]!.push(i));
  }

  private cellOf({ x, y }: Point) {
    const col = Math.min(
      this.gridCols - 1,
      Math.floor((x / this.width) * this.gridCols),
    );
    const row = Math.min(
      this.gridRows - 1,
      Math.floor((y / this.height) * this.gridRows),
    );
    return row * this.gridCols + col;
  }

  /** Os boids da célula de `boid` e das oito em volta, dando a volta nas bordas. */
  private *nearby(boid: Boid): Generator<Boid> {
    const cell = this.cellOf(boid);
    const col = cell % this.gridCols;
    const row = Math.floor(cell / this.gridCols);
    // Em uma grade com menos de três colunas ou linhas, as vizinhas se repetem; o Set evita contar um boid duas vezes.
    const cells = new Set<number>();
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        cells.add(
          wrap(row + dr, this.gridRows) * this.gridCols +
            wrap(col + dc, this.gridCols),
        );
      }
    }
    for (const c of cells) for (const i of this.grid[c]!) yield this.boids[i]!;
  }

  /** A menor distância entre dois pontos em um eixo que dá a volta. */
  private delta(d: number, size: number) {
    if (d > size / 2) return d - size;
    if (d < -size / 2) return d + size;
    return d;
  }
}

const wrap = (value: number, size: number) => ((value % size) + size) % size;

function clampSpeed(boid: Boid) {
  const speed = Math.hypot(boid.vx, boid.vy);
  if (speed === 0) {
    boid.vx = MIN_SPEED;
    return;
  }
  const clamped = Math.min(MAX_SPEED, Math.max(MIN_SPEED, speed));
  boid.vx *= clamped / speed;
  boid.vy *= clamped / speed;
}

export const SPEED_LIMITS = { min: MIN_SPEED, max: MAX_SPEED };
