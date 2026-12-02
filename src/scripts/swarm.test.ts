import { describe, expect, it } from "vitest";

import {
  type Boid,
  GROUP_SIZES,
  POINTER_RADIUS_PX,
  SPEED_LIMITS,
  Swarm,
} from "@/scripts/swarm";

/** Sem o empurrão aleatório: `random` sempre 0.5 o anula. */
const still = () => 0.5;

/** Boids no bando 0, a menos que o teste diga outro. */
const swarmOf = (
  boids: (Omit<Boid, "group"> & Partial<Pick<Boid, "group">>)[],
  size = 400,
) => {
  const swarm = new Swarm(size, size, 0, still);
  swarm.boids.push(...boids.map((boid) => ({ group: 0, ...boid })));
  return swarm;
};

describe("Swarm", () => {
  it("afasta dois boids que estão perto demais", () => {
    const swarm = swarmOf([
      { x: 200, y: 200, vx: 0, vy: 40 },
      { x: 205, y: 200, vx: 0, vy: 40 },
    ]);
    swarm.step(0.1);
    const [a, b] = swarm.boids;
    expect(b!.x - a!.x).toBeGreaterThan(5);
  });

  it("alinha a direção de um boid com a dos vizinhos", () => {
    const swarm = swarmOf([
      { x: 200, y: 200, vx: 40, vy: 0 },
      { x: 200, y: 240, vx: 0, vy: 40 },
      { x: 240, y: 200, vx: 0, vy: 40 },
    ]);
    swarm.step(0.1);
    expect(swarm.boids[0]!.vy).toBeGreaterThan(0);
  });

  it("dá a volta nas bordas e enxerga vizinhos do outro lado", () => {
    const swarm = swarmOf([
      { x: 398, y: 200, vx: 50, vy: 0 },
      { x: 10, y: 200, vx: 0, vy: 50 },
    ]);
    swarm.step(0.1);
    expect(swarm.boids[0]!.x).toBeLessThan(10);
    expect(swarm.boids[0]!.vy).toBeGreaterThan(0);
  });

  it("mantém a velocidade dentro dos limites", () => {
    const swarm = new Swarm(400, 400, 50, Math.random);
    for (let i = 0; i < 100; i++) swarm.step(1 / 60);
    for (const { vx, vy } of swarm.boids) {
      const speed = Math.hypot(vx, vy);
      expect(speed).toBeGreaterThanOrEqual(SPEED_LIMITS.min - 1e-9);
      expect(speed).toBeLessThanOrEqual(SPEED_LIMITS.max + 1e-9);
    }
  });

  it("faz os boids perto do ponteiro fugirem dele", () => {
    const swarm = swarmOf([{ x: 200, y: 200, vx: 0, vy: 30 }]);
    swarm.step(0.1, { x: 200 - POINTER_RADIUS_PX / 2, y: 200 });
    expect(swarm.boids[0]!.vx).toBeGreaterThan(0);
  });

  it("liga cada par de vizinhos próximos uma vez, sem ligar pares através da borda", () => {
    const swarm = swarmOf([
      { x: 100, y: 100, vx: 30, vy: 0 },
      { x: 120, y: 100, vx: 30, vy: 0 },
      { x: 300, y: 300, vx: 30, vy: 0 },
      { x: 395, y: 200, vx: 30, vy: 0 },
      { x: 5, y: 200, vx: 30, vy: 0 },
    ]);
    const pairs = [...swarm.pairs(40)];
    expect(pairs).toHaveLength(1);
    expect(pairs[0]![2]).toBe(20);
  });

  it("encontra vizinhos com a grade em um mundo maior que a visão", () => {
    const swarm = swarmOf(
      [
        { x: 1190, y: 500, vx: 0, vy: 40 },
        { x: 1215, y: 500, vx: 40, vy: 0 },
      ],
      2000,
    );
    swarm.step(0.1);
    expect(swarm.boids[0]!.vx).toBeGreaterThan(0);
  });

  it("não se alinha com outro bando e desvia dele", () => {
    const swarm = swarmOf([
      { x: 200, y: 200, vx: 30, vy: 0 },
      { x: 200, y: 240, vx: 0, vy: 30, group: 1 },
    ]);
    swarm.step(0.1);
    expect(swarm.boids[0]!.vy).toBeLessThan(0);
  });

  it("divide os boids em bandos de tamanhos sorteados, cada um nascendo reunido", () => {
    const swarm = new Swarm(1000, 1000, 200);
    const groups = new Map<number, Boid[]>();
    for (const boid of swarm.boids)
      groups.set(boid.group, [...(groups.get(boid.group) ?? []), boid]);
    const sizes = [...groups.values()].map((members) => members.length);
    expect(sizes.reduce((a, b) => a + b)).toBe(200);
    // Só o último bando pode passar do máximo, quando absorve uma sobra menor que o mínimo.
    expect(
      sizes
        .slice(0, -1)
        .every((n) => n >= GROUP_SIZES.min && n <= GROUP_SIZES.max),
    ).toBe(true);
    expect(sizes.at(-1)).toBeGreaterThanOrEqual(GROUP_SIZES.min);
    for (const members of groups.values()) {
      const [first] = members;
      for (const { x, y } of members) {
        const dx = Math.min(
          Math.abs(x - first!.x),
          1000 - Math.abs(x - first!.x),
        );
        const dy = Math.min(
          Math.abs(y - first!.y),
          1000 - Math.abs(y - first!.y),
        );
        expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(100);
      }
    }
  });

  it("não liga boids de bandos diferentes", () => {
    const swarm = swarmOf([
      { x: 100, y: 100, vx: 30, vy: 0 },
      { x: 120, y: 100, vx: 30, vy: 0, group: 1 },
    ]);
    expect([...swarm.pairs(40)]).toHaveLength(0);
  });
});
