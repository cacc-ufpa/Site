import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DecodeText } from "@/components/site/DecodeText";

type Callback = (entries: Array<{ isIntersecting: boolean }>) => void;

function mockIntersectionObserver() {
  const observers: Callback[] = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: Callback) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
  return (isIntersecting: boolean) =>
    act(() => observers.forEach((notify) => notify([{ isIntersecting }])));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("DecodeText", () => {
  it("shows the text as is where the animation can't run", () => {
    render(
      <h1>
        <DecodeText>Próximos eventos</DecodeText>
      </h1>,
    );

    expect(screen.getByRole("heading")).toHaveTextContent("Próximos eventos");
    expect(screen.getByText("Próximos eventos")).not.toHaveAttribute(
      "data-decode",
    );
  });

  it("waits off screen, keeps the real text accessible while decoding, then settles on it", () => {
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    const setVisible = mockIntersectionObserver();
    const { container } = render(
      <h2>
        <DecodeText>Feito por aqui</DecodeText>
      </h2>,
    );

    setVisible(false);
    expect(container.querySelector("[data-decode]")).toHaveAttribute(
      "data-decode",
      "waiting",
    );

    setVisible(true);
    expect(
      screen.getByRole("heading", { name: "Feito por aqui" }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll(".decode-glyph")).toHaveLength(
      "Feitoporaqui".length,
    );

    act(() => vi.advanceTimersByTime(2000));
    expect(container.querySelector(".decode-glyph")).toBeNull();
    expect(container.querySelector("[data-decode]")).toBeNull();
    expect(screen.getByRole("heading")).toHaveTextContent("Feito por aqui");
  });
});
