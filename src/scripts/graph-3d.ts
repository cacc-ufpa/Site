/** Matriz 3×3 em ordem de linhas. */
export type Matrix = readonly number[];
export type Vector = readonly [number, number, number];

export const IDENTITY: Matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** Rotação de `angle` radianos em torno de `axis` (fórmula de Rodrigues); o eixo não precisa ser unitário. */
export function rotation(axis: Vector, angle: number): Matrix {
  const length = Math.hypot(...axis);
  if (!length || !angle) return IDENTITY;
  const [x, y, z] = [axis[0] / length, axis[1] / length, axis[2] / length];
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    t * x * x + c,
    t * x * y - s * z,
    t * x * z + s * y,
    t * x * y + s * z,
    t * y * y + c,
    t * y * z - s * x,
    t * x * z - s * y,
    t * y * z + s * x,
    t * z * z + c,
  ];
}

export function multiply(a: Matrix, b: Matrix): Matrix {
  const out: number[] = [];
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 3; col++)
      out.push(
        a[row * 3]! * b[col]! +
          a[row * 3 + 1]! * b[3 + col]! +
          a[row * 3 + 2]! * b[6 + col]!,
      );
  return out;
}

/**
 * Corrige o erro de arredondamento que se acumula ao compor uma rotação por frame, que com o tempo deformaria o grafo.
 */
export function orthonormalize(m: Matrix): Matrix {
  const normalize = (v: Vector): Vector => {
    const length = Math.hypot(...v);
    return [v[0] / length, v[1] / length, v[2] / length];
  };
  const a = normalize([m[0]!, m[1]!, m[2]!]);
  const dot = a[0] * m[3]! + a[1] * m[4]! + a[2] * m[5]!;
  const b = normalize([
    m[3]! - dot * a[0],
    m[4]! - dot * a[1],
    m[5]! - dot * a[2],
  ]);
  const c: Vector = [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  return [...a, ...b, ...c];
}

/** Gerador pseudoaleatório com semente (mulberry32), para o grafo ter sempre o mesmo desenho. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Nós dentro da esfera unitária e as arestas entre eles, pelos índices dos nós. */
export type Graph = {
  nodes: Vector[];
  edges: [number, number][];
  /** As arestas de cada nó, pelos índices em `edges`. */
  edgesOf: number[][];
};

/**
 * Espalha `count` nós por um elipsoide com as proporções de `shape` (o maior semieixo vale 1) e liga cada um aos
 * `neighbors` mais próximos. Os vizinhos são escolhidos já no formato final: esticar o grafo depois alongaria as arestas
 * no sentido do esticamento, como numa tela de celular, estreita e alta.
 */
export function randomGraph(
  count: number,
  neighbors: number,
  random: () => number,
  shape: Vector = [1, 1, 1],
): Graph {
  const largest = Math.max(...shape);
  const nodes: Vector[] = [];
  while (nodes.length < count) {
    const point: Vector = [
      random() * 2 - 1,
      random() * 2 - 1,
      random() * 2 - 1,
    ];
    if (Math.hypot(...point) <= 1)
      nodes.push([
        (point[0] * shape[0]) / largest,
        (point[1] * shape[1]) / largest,
        (point[2] * shape[2]) / largest,
      ]);
  }
  const keys = new Set<string>();
  const edges: [number, number][] = [];
  nodes.forEach((node, a) => {
    const nearest = nodes
      .map((other, b) => ({ b, distance: distanceBetween(node, other) }))
      .filter(({ b }) => b !== a)
      .sort((x, y) => x.distance - y.distance)
      .slice(0, neighbors);
    for (const { b } of nearest) {
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (keys.has(key)) continue;
      keys.add(key);
      edges.push([a, b]);
    }
  });
  const edgesOf = nodes.map(() => [] as number[]);
  edges.forEach(([a, b], i) => {
    edgesOf[a]!.push(i);
    edgesOf[b]!.push(i);
  });
  return { nodes, edges, edgesOf };
}

const distanceBetween = (a: Vector, b: Vector) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Uma mensagem andando por uma aresta, de `from` para o outro nó, com `progress` de 0 a 1. */
export type Packet = { edge: number; from: number; progress: number };

/**
 * Avança as mensagens em `amount` (fração de aresta); ao chegar num nó, cada uma segue por outra aresta dele, escolhida
 * ao acaso, sem voltar pela mesma quando há alternativa.
 */
export function movePackets(
  graph: Graph,
  packets: Packet[],
  amount: number,
  random: () => number,
) {
  for (const packet of packets) {
    packet.progress += amount;
    while (packet.progress >= 1) {
      packet.progress -= 1;
      const [a, b] = graph.edges[packet.edge]!;
      const node = packet.from === a ? b : a;
      const options = graph.edgesOf[node]!.filter(
        (edge) => edge !== packet.edge,
      );
      const choices = options.length ? options : graph.edgesOf[node]!;
      packet.edge = choices[Math.floor(random() * choices.length)]!;
      packet.from = node;
    }
  }
}

/** Distância da câmera ao centro, em raios do grafo: menor aumenta a perspectiva. */
const CAMERA_DISTANCE = 3;

/**
 * Função que leva um ponto do grafo (dentro da esfera unitária) à tela: posição em pixels a partir do canto superior
 * esquerdo e profundidade de 0 (fundo) a 1 (frente). `radii` estica a esfera em pixels, nos três eixos, antes de girá-la,
 * e `centerX`, `centerY` é onde cai o centro dela.
 */
export function projector(
  orientation: Matrix,
  radii: Vector,
  centerX: number,
  centerY: number,
): (point: Vector) => Vector {
  const radius = Math.max(...radii);
  const camera = radius * CAMERA_DISTANCE;
  const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = orientation as number[];
  return ([x, y, z]) => {
    const sx = x * radii[0];
    const sy = y * radii[1];
    const sz = z * radii[2];
    const viewZ = m6! * sx + m7! * sy + m8! * sz;
    const perspective = camera / (camera - viewZ);
    return [
      centerX + (m0! * sx + m1! * sy + m2! * sz) * perspective,
      centerY - (m3! * sx + m4! * sy + m5! * sz) * perspective,
      Math.min(1, Math.max(0, (viewZ / radius + 1) / 2)),
    ];
  };
}

/** Onde uma mensagem está agora, no espaço do grafo. */
export function packetPosition(
  graph: Graph,
  { edge, from, progress }: Packet,
): Vector {
  const [a, b] = graph.edges[edge]!;
  const start = graph.nodes[from]!;
  const end = graph.nodes[from === a ? b : a]!;
  return [
    start[0] + (end[0] - start[0]) * progress,
    start[1] + (end[1] - start[1]) * progress,
    start[2] + (end[2] - start[2]) * progress,
  ];
}

/**
 * Chama `visit` para cada célula de uma grade por onde passa a reta entre duas células, pontas incluídas (Bresenham).
 * Não visita nada se alguma ponta não for um inteiro: com NaN ou infinito o laço nunca chegaria ao fim e travaria a
 * página.
 */
export function gridLine(
  fromCol: number,
  fromRow: number,
  toCol: number,
  toRow: number,
  visit: (col: number, row: number) => void,
) {
  if (![fromCol, fromRow, toCol, toRow].every(Number.isInteger)) return;
  const dx = Math.abs(toCol - fromCol);
  const dy = -Math.abs(toRow - fromRow);
  const stepX = fromCol < toCol ? 1 : -1;
  const stepY = fromRow < toRow ? 1 : -1;
  let error = dx + dy;
  let col = fromCol;
  let row = fromRow;
  for (;;) {
    visit(col, row);
    if (col === toCol && row === toRow) return;
    const doubled = 2 * error;
    if (doubled >= dy) {
      error += dy;
      col += stepX;
    }
    if (doubled <= dx) {
      error += dx;
      row += stepY;
    }
  }
}
