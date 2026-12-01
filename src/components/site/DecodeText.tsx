import { useEffect, useRef, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>/?";
/** How often scrambled characters change: slow enough to read as flicker, not noise. */
const FRAME_MS = 35;
/** Time with every character scrambled before the first one settles. */
const HOLD_MS = 80;
/** Characters settle left to right within this time, so long titles take as long as short ones at most. */
const SPREAD_MS = 300;
const MAX_STAGGER_MS = 20;

/**
 * - pending: server render and first client render, hidden by CSS until the observer reports (with a no-JS fallback).
 * - waiting: off screen, hidden until it scrolls in.
 */
type Phase = "pending" | "waiting" | "decoding" | "done";

const randomGlyph = () =>
  GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));

/** One entry per character: the glyph shown in its place, or "" once it shows the real character. */
function scramble(chars: string[], settled: number): string[] {
  return chars.map((char, i) =>
    i < settled || /\s/.test(char) ? "" : randomGlyph(),
  );
}

function canAnimate(): boolean {
  return (
    typeof IntersectionObserver !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Plays a decoding animation on `children` the first time it shows up on screen after mounting. */
export function DecodeText({ children: text }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<Phase>("pending");
  const [glyphs, setGlyphs] = useState<string[]>([]);

  useEffect(() => {
    const element = ref.current;
    if (!element || !canAnimate()) {
      setPhase("done");
      return;
    }
    const chars = Array.from(text);
    const stagger = Math.min(MAX_STAGGER_MS, SPREAD_MS / chars.length);
    let raf = 0;

    const play = () => {
      const start = performance.now();
      let lastFrame = -1;
      const tick = (now: number) => {
        const elapsed = now - start;
        const settled = Math.floor(Math.max(0, elapsed - HOLD_MS) / stagger);
        if (settled >= chars.length) {
          setPhase("done");
          return;
        }
        const frame = Math.floor(elapsed / FRAME_MS);
        if (frame !== lastFrame) {
          lastFrame = frame;
          setGlyphs(scramble(chars, settled));
        }
        raf = requestAnimationFrame(tick);
      };
      setGlyphs(scramble(chars, 0));
      setPhase("decoding");
      raf = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) {
        setPhase("waiting");
        return;
      }
      observer.disconnect();
      play();
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [text]);

  if (phase !== "decoding") {
    return (
      <span ref={ref} data-decode={phase === "done" ? undefined : phase}>
        {text}
      </span>
    );
  }

  let offset = 0;
  return (
    <span ref={ref}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(/(\s+)/).map((token, t) => {
          const from = offset;
          const chars = Array.from(token);
          offset += chars.length;
          if (!token.trim()) return token;
          // Each scrambled character is drawn in an inline-block, which would allow line breaks inside the word.
          return (
            <span key={t} className="whitespace-nowrap">
              {chars.map((char, i) => {
                const glyph = glyphs[from + i];
                return glyph ? (
                  <span key={i} className="decode-glyph" data-glyph={glyph}>
                    {char}
                  </span>
                ) : (
                  char
                );
              })}
            </span>
          );
        })}
      </span>
    </span>
  );
}
