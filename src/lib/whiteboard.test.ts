import { describe, expect, it } from "vitest";
import {
  MARKERS,
  convertToWhiteboard,
  fitWithin,
  nearestMarker,
  prepareImage,
  trimBounds,
  validateUpload,
  type Pixels,
} from "@/lib/whiteboard";

type Rgba = [number, number, number, number];

const WHITE: Rgba = [255, 255, 255, 255];
const BLACK: Rgba = [0, 0, 0, 255];

/** Imagem quadrada preenchida com `background`, com um quadrado central de `ink`. */
function squareOn(
  size: number,
  inner: number,
  background: Rgba,
  ink: Rgba,
): Pixels {
  const data = new Uint8ClampedArray(size * size * 4);
  const start = (size - inner) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inside =
        x >= start && x < start + inner && y >= start && y < start + inner;
      data.set(inside ? ink : background, (y * size + x) * 4);
    }
  }
  return { data, width: size, height: size };
}

/**
 * Imagem quadrada de `background` com um anel central de `ink`, com `ring` pixels de espessura, em volta de um miolo de
 * `fill`.
 */
function ringOn(
  size: number,
  ring: number,
  background: Rgba,
  ink: Rgba,
  fill: Rgba,
): Pixels {
  const image = squareOn(size, size / 2, background, ink);
  const inner = squareOn(size, size / 2 - 2 * ring, background, fill);
  const start = size / 4 + ring;
  for (let y = start; y < size - start; y++) {
    for (let x = start; x < size - start; x++) {
      image.data.set(
        inner.data.slice((y * size + x) * 4, (y * size + x) * 4 + 4),
        (y * size + x) * 4,
      );
    }
  }
  return image;
}

const pixelAt = (out: Uint8ClampedArray, size: number, x: number, y: number) =>
  Array.from(out.slice((y * size + x) * 4, (y * size + x) * 4 + 4));

const markerIndex = (name: string) => MARKERS.findIndex((m) => m.name === name);
const rgbOf = (name: string) => [...MARKERS[markerIndex(name)]!.rgb];

describe("validateUpload", () => {
  it("aceita PNG, JPG e WebP dentro do limite de tamanho", () => {
    expect(validateUpload({ type: "image/png", size: 1000 })).toBeNull();
    expect(validateUpload({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(validateUpload({ type: "image/webp", size: 1000 })).toBeNull();
  });

  it("rejeita SVG, GIF e arquivos grandes demais", () => {
    expect(
      validateUpload({ type: "image/svg+xml", size: 1000 }),
    ).not.toBeNull();
    expect(validateUpload({ type: "image/gif", size: 1000 })).not.toBeNull();
    expect(
      validateUpload({ type: "image/png", size: 9 * 1024 * 1024 }),
    ).not.toBeNull();
  });
});

describe("fitWithin", () => {
  it("reduz o maior lado e mantém a proporção", () => {
    expect(fitWithin(2048, 1024, 1024)).toEqual({ width: 1024, height: 512 });
  });

  it("nunca amplia", () => {
    expect(fitWithin(300, 200, 1024)).toEqual({ width: 300, height: 200 });
  });
});

describe("convertToWhiteboard no modo desenho", () => {
  it("remove um fundo branco e mantém um traço preto como o marcador preto", () => {
    const out = convertToWhiteboard(
      prepareImage(squareOn(10, 4, WHITE, BLACK)),
      {
        mode: "drawing",
        level: 30,
        ink: "palette",
      },
    );
    expect(pixelAt(out, 10, 0, 0)[3]).toBe(0);
    expect(pixelAt(out, 10, 5, 5)).toEqual([...rgbOf("Preto"), 255]);
  });

  it("remove o fundo de papel amarelado de um scan", () => {
    const paper: Rgba = [236, 232, 218, 255];
    const out = convertToWhiteboard(
      prepareImage(squareOn(10, 4, paper, BLACK)),
      {
        mode: "drawing",
        level: 30,
        ink: "palette",
      },
    );
    expect(pixelAt(out, 10, 0, 0)[3]).toBe(0);
    expect(pixelAt(out, 10, 5, 5)[3]).toBe(255);
  });

  it("ajusta a tinta colorida ao marcador mais próximo", () => {
    const out = convertToWhiteboard(
      prepareImage(squareOn(10, 4, WHITE, [200, 30, 40, 255])),
      {
        mode: "drawing",
        level: 30,
        ink: "palette",
      },
    );
    expect(pixelAt(out, 10, 5, 5)).toEqual([...rgbOf("Vermelho"), 255]);
  });

  it("pinta todos os traços com o marcador escolhido no modo de cor única", () => {
    const out = convertToWhiteboard(
      prepareImage(squareOn(10, 4, WHITE, [200, 30, 40, 255])),
      {
        mode: "drawing",
        level: 30,
        ink: markerIndex("Azul"),
      },
    );
    expect(pixelAt(out, 10, 5, 5)).toEqual([...rgbOf("Azul"), 255]);
  });

  it("mantém um preenchimento pastel cercado por um traço mesmo com nível alto", () => {
    const lilac: Rgba = [200, 185, 235, 255];
    const out = convertToWhiteboard(
      prepareImage(ringOn(20, 2, WHITE, BLACK, lilac)),
      {
        mode: "drawing",
        level: 80,
        ink: "palette",
      },
    );
    expect(pixelAt(out, 20, 0, 0)[3]).toBe(0);
    expect(pixelAt(out, 20, 10, 10)).toEqual([...rgbOf("Roxo"), 255]);
  });

  it("remove o papel que aparece dentro de um traço fechado", () => {
    const out = convertToWhiteboard(
      prepareImage(ringOn(20, 2, WHITE, BLACK, WHITE)),
      {
        mode: "drawing",
        level: 30,
        ink: "palette",
      },
    );
    expect(pixelAt(out, 20, 10, 10)[3]).toBe(0);
    expect(pixelAt(out, 20, 6, 10)[3]).toBe(255);
  });

  it("mantém o fundo quando o nível é zero", () => {
    const out = convertToWhiteboard(
      prepareImage(squareOn(10, 4, WHITE, BLACK)),
      {
        mode: "drawing",
        level: 0,
        ink: "palette",
      },
    );
    expect(pixelAt(out, 10, 0, 0)[3]).toBe(255);
  });

  it("mantém transparente um fundo que já é transparente", () => {
    const out = convertToWhiteboard(
      prepareImage(squareOn(10, 4, [0, 0, 0, 0], BLACK)),
      {
        mode: "drawing",
        level: 30,
        ink: "palette",
      },
    );
    expect(pixelAt(out, 10, 0, 0)[3]).toBe(0);
    expect(pixelAt(out, 10, 5, 5)[3]).toBe(255);
  });
});

describe("nearestMarker", () => {
  const nameOf = (rgb: [number, number, number]) =>
    MARKERS[nearestMarker(...rgb)]!.name;

  it("mantém roxos apagados e escuros como roxo em vez de preto", () => {
    expect(nameOf([96, 86, 139])).toBe("Roxo");
    expect(nameOf([120, 106, 159])).toBe("Roxo");
    expect(nameOf([172, 149, 201])).toBe("Roxo");
  });

  it("manda cinzas e traços quase pretos para o marcador preto", () => {
    expect(nameOf([0, 0, 0])).toBe("Preto");
    expect(nameOf([140, 140, 140])).toBe("Preto");
    expect(nameOf([40, 35, 30])).toBe("Preto");
  });

  it("distingue caneta azul-marinho de roxo, e marrom de laranja", () => {
    expect(nameOf([20, 30, 110])).toBe("Azul");
    expect(nameOf([120, 75, 35])).toBe("Marrom");
    expect(nameOf([245, 150, 50])).toBe("Laranja");
  });
});

describe("convertToWhiteboard no modo contorno", () => {
  it("desenha as bordas de uma forma preenchida e deixa o interior vazio", () => {
    const out = convertToWhiteboard(
      prepareImage(squareOn(20, 10, WHITE, BLACK)),
      {
        mode: "outline",
        level: 50,
        ink: "palette",
      },
    );
    expect(pixelAt(out, 20, 5, 10)).toEqual([...rgbOf("Preto"), 255]);
    expect(pixelAt(out, 20, 10, 10)[3]).toBe(0);
    expect(pixelAt(out, 20, 1, 1)[3]).toBe(0);
  });
});

describe("trimBounds", () => {
  it("retorna a caixa em volta dos pixels visíveis", () => {
    const out = convertToWhiteboard(
      prepareImage(squareOn(10, 4, WHITE, BLACK)),
      {
        mode: "drawing",
        level: 30,
        ink: "palette",
      },
    );
    expect(trimBounds({ data: out, width: 10, height: 10 })).toEqual({
      x: 3,
      y: 3,
      width: 4,
      height: 4,
    });
  });

  it("retorna null para um resultado vazio", () => {
    expect(
      trimBounds({
        data: new Uint8ClampedArray(4 * 4 * 4),
        width: 4,
        height: 4,
      }),
    ).toBeNull();
  });
});
