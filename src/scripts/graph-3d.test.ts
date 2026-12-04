import { describe, expect, it } from "vitest";

import {
  gridLine,
  IDENTITY,
  movePackets,
  packetPosition,
  projector,
  multiply,
  orthonormalize,
  randomGraph,
  rotation,
  seededRandom,
  type Graph,
} from "@/scripts/graph-3d";

const apply = (m: readonly number[], [x, y, z]: number[]) =>
  [0, 1, 2].map((row) =>
    Number(
      (m[row * 3]! * x! + m[row * 3 + 1]! * y! + m[row * 3 + 2]! * z!).toFixed(
        6,
      ),
    ),
  );

describe("rotation", () => {
  it("leva a frente para a direita ao girar em torno do eixo vertical", () => {
    expect(apply(rotation([0, 1, 0], Math.PI / 2), [0, 0, 1])).toEqual([
      1, 0, 0,
    ]);
  });

  it("leva a frente para baixo ao girar em torno do eixo horizontal", () => {
    expect(apply(rotation([1, 0, 0], Math.PI / 2), [0, 0, 1])).toEqual([
      0, -1, 0,
    ]);
  });

  it("volta a ser uma rotação válida depois de deformada", () => {
    const m = orthonormalize([1.1, 0.1, 0, 0, 0.9, 0, 0, 0, 1]);
    const transposed = [0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => m[i]!);
    expect(
      multiply(m, transposed).map((value) => Number(value.toFixed(6))),
    ).toEqual([...IDENTITY]);
  });
});

describe("randomGraph", () => {
  const graph = randomGraph(30, 3, seededRandom(1));

  it("põe os nós dentro da esfera unitária", () => {
    expect(graph.nodes).toHaveLength(30);
    for (const node of graph.nodes)
      expect(Math.hypot(...node)).toBeLessThanOrEqual(1);
  });

  it("liga cada nó a pelo menos os vizinhos pedidos, sem arestas repetidas", () => {
    for (const edges of graph.edgesOf)
      expect(edges.length).toBeGreaterThanOrEqual(3);
    const keys = graph.edges.map(
      ([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`,
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("espalha os nós no formato pedido, com o maior semieixo valendo 1", () => {
    const tall = randomGraph(200, 3, seededRandom(2), [1, 4, 1]);
    for (const [x, y, z] of tall.nodes)
      expect(Math.hypot(x * 4, y, z * 4)).toBeLessThanOrEqual(1 + 1e-9);
    expect(Math.max(...tall.nodes.map(([, y]) => Math.abs(y)))).toBeGreaterThan(
      0.8,
    );
  });

  it("desenha sempre o mesmo grafo com a mesma semente", () => {
    expect(randomGraph(30, 3, seededRandom(1))).toEqual(graph);
  });
});

describe("movePackets", () => {
  // Um caminho 0 — 1 — 2.
  const path: Graph = {
    nodes: [
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
    edgesOf: [[0], [0, 1], [1]],
  };

  it("segue para outra aresta ao chegar num nó, sem voltar", () => {
    const packet = { edge: 0, from: 0, progress: 0.5 };
    movePackets(path, [packet], 0.75, () => 0);

    expect(packet).toEqual({ edge: 1, from: 1, progress: 0.25 });
  });

  it("volta pela mesma aresta quando o nó não tem outra", () => {
    const packet = { edge: 1, from: 1, progress: 0.9 };
    movePackets(path, [packet], 0.2, () => 0);

    expect(packet.edge).toBe(1);
    expect(packet.from).toBe(2);
  });
});

describe("projector", () => {
  it("põe o centro do grafo no centro da tela, a meia profundidade", () => {
    const project = projector(IDENTITY, [10, 10, 10], 50, 25);
    expect(project([0, 0, 0])).toEqual([50, 25, 0.5]);
  });

  it("traz para a frente e afasta do centro o que gira em direção à câmera", () => {
    // Girado 90° em torno do eixo vertical, o ponto da esquerda vem para a frente.
    const project = projector(
      rotation([0, 1, 0], Math.PI / 2),
      [10, 10, 10],
      50,
      25,
    );
    const [, , front] = project([-1, 0, 0]);
    const [, , back] = project([1, 0, 0]);
    expect(front).toBeCloseTo(1);
    expect(back).toBeCloseTo(0);

    const flat = projector(IDENTITY, [10, 10, 10], 50, 25);
    const near = flat([0.5, 0, 1]);
    const far = flat([0.5, 0, -1]);
    expect(near[0] - 50).toBeGreaterThan(far[0] - 50);
  });

  it("usa y para cima, como no grafo, e não para baixo, como na tela", () => {
    const project = projector(IDENTITY, [10, 10, 10], 50, 25);
    expect(project([0, 1, 0])[1]).toBeLessThan(25);
  });
});

describe("packetPosition", () => {
  it("fica entre os dois nós da aresta, saindo de `from`", () => {
    const pair: Graph = {
      nodes: [
        [0, 0, 0],
        [1, 0, 0],
      ],
      edges: [[0, 1]],
      edgesOf: [[0], [0]],
    };
    expect(packetPosition(pair, { edge: 0, from: 1, progress: 0.25 })).toEqual([
      0.75, 0, 0,
    ]);
  });
});

describe("gridLine", () => {
  const cells = (...args: [number, number, number, number]) => {
    const visited: [number, number][] = [];
    gridLine(...args, (col, row) => visited.push([col, row]));
    return visited;
  };

  it("passa por uma célula por coluna numa reta deitada", () => {
    // Na coluna do meio a reta passa exatamente entre as duas linhas; o desempate vai para baixo.
    expect(cells(0, 0, 4, 1)).toEqual([
      [0, 0],
      [1, 0],
      [2, 1],
      [3, 1],
      [4, 1],
    ]);
  });

  it("passa por uma célula por linha numa reta em pé, nos dois sentidos", () => {
    expect(cells(1, 3, 0, 0)).toEqual([
      [1, 3],
      [1, 2],
      [0, 1],
      [0, 0],
    ]);
  });

  it("não visita nada quando uma ponta não é um inteiro, em vez de travar", () => {
    expect(cells(0, 0, Number.NaN, 3)).toEqual([]);
    expect(cells(0, Infinity, 2, 3)).toEqual([]);
  });

  it("visita só a célula quando as pontas coincidem", () => {
    expect(cells(2, 2, 2, 2)).toEqual([[2, 2]]);
  });
});
