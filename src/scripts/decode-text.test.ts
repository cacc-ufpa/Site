import { afterEach, describe, expect, it, vi } from "vitest";
import { initDecodeText } from "@/scripts/decode-text";

type Callback = (
  entries: Array<{ isIntersecting: boolean; target: Element }>,
) => void;

function mockIntersectionObserver() {
  const observers: { callback: Callback; targets: Element[] }[] = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      targets: Element[] = [];
      constructor(callback: Callback) {
        observers.push({ callback, targets: this.targets });
      }
      observe(target: Element) {
        this.targets.push(target);
      }
      unobserve() {}
      disconnect() {}
    },
  );
  return (isIntersecting: boolean) =>
    observers.forEach(({ callback, targets }) =>
      callback(targets.map((target) => ({ isIntersecting, target }))),
    );
}

function heading(text: string) {
  document.body.innerHTML = `<h2><span data-decode="pending">${text}</span></h2>`;
  return document.querySelector("h2")!;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("initDecodeText", () => {
  it("mostra o texto como está onde a animação não pode rodar", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const title = heading("Próximos eventos");
    initDecodeText();
    expect(title).toHaveTextContent("Próximos eventos");
    expect(title.querySelector("[data-decode]")).toBeNull();
  });

  it("espera fora da tela, mantém o texto real acessível durante a decodificação e depois se assenta nele", () => {
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    const setVisible = mockIntersectionObserver();
    const title = heading("Feito por aqui");
    initDecodeText();

    setVisible(false);
    expect(title.querySelector("[data-decode]")).toHaveAttribute(
      "data-decode",
      "waiting",
    );

    setVisible(true);
    vi.advanceTimersByTime(16);
    expect(title.querySelector(".sr-only")).toHaveTextContent("Feito por aqui");
    expect(title.querySelectorAll(".decode-glyph")).toHaveLength(
      "Feitoporaqui".length,
    );

    vi.advanceTimersByTime(2000);
    expect(title.querySelector(".decode-glyph")).toBeNull();
    expect(title.querySelector("[data-decode]")).toBeNull();
    expect(title).toHaveTextContent("Feito por aqui");
  });
});
