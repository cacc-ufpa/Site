const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>/?";
/** How often scrambled characters change: slow enough to read as flicker, not noise. */
const FRAME_MS = 35;
/** Time with every character scrambled before the first one settles. */
const HOLD_MS = 80;
/** Characters settle left to right within this time, so long titles take as long as short ones at most. */
const SPREAD_MS = 300;
const MAX_STAGGER_MS = 20;

const randomGlyph = () =>
  GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));

function canAnimate(): boolean {
  return (
    typeof IntersectionObserver !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Replaces the title's text with one span per character, keeping a screen-reader copy of the real text. Each word is
 * kept on one line: scrambled characters are inline-blocks, which would otherwise allow breaks inside the word.
 */
function splitIntoCharacters(element: HTMLElement, text: string) {
  const reader = document.createElement("span");
  reader.className = "sr-only";
  reader.textContent = text;
  const visual = document.createElement("span");
  visual.setAttribute("aria-hidden", "true");
  const characters: { span: HTMLSpanElement; scrambles: boolean }[] = [];
  for (const token of text.split(/(\s+)/)) {
    if (!token.trim()) {
      visual.append(token);
      continue;
    }
    const word = document.createElement("span");
    word.className = "whitespace-nowrap";
    for (const char of Array.from(token)) {
      const span = document.createElement("span");
      span.textContent = char;
      word.append(span);
      characters.push({ span, scrambles: true });
    }
    visual.append(word);
  }
  element.replaceChildren(reader, visual);
  return characters;
}

/**
 * Titles marked `data-decode` (see DecodeText.astro) scramble and settle left to right the first time they show up on
 * screen. Until then they stay transparent (styles.css), so they keep their place in the layout and the
 * accessibility tree.
 */
export function initDecodeText(): () => void {
  const elements = document.querySelectorAll<HTMLElement>("[data-decode]");
  if (!canAnimate()) {
    elements.forEach((element) => element.removeAttribute("data-decode"));
    return () => {};
  }
  const frames = new Set<number>();

  const play = (element: HTMLElement) => {
    const text = element.textContent ?? "";
    element.removeAttribute("data-decode");
    const characters = splitIntoCharacters(element, text);
    const stagger = Math.min(MAX_STAGGER_MS, SPREAD_MS / characters.length);
    const start = performance.now();
    let lastFrame = -1;
    let raf = 0;
    const tick = (now: number) => {
      frames.delete(raf);
      const elapsed = now - start;
      const settled = Math.floor(Math.max(0, elapsed - HOLD_MS) / stagger);
      if (settled >= characters.length) {
        element.textContent = text;
        return;
      }
      const frame = Math.floor(elapsed / FRAME_MS);
      if (frame !== lastFrame) {
        lastFrame = frame;
        characters.forEach(({ span }, i) => {
          if (i < settled) {
            span.removeAttribute("class");
            span.removeAttribute("data-glyph");
          } else {
            span.className = "decode-glyph";
            span.dataset["glyph"] = randomGlyph();
          }
        });
      }
      raf = requestAnimationFrame(tick);
      frames.add(raf);
    };
    raf = requestAnimationFrame(tick);
    frames.add(raf);
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const element = entry.target as HTMLElement;
      if (!entry.isIntersecting) {
        element.dataset["decode"] = "waiting";
        continue;
      }
      observer.unobserve(element);
      play(element);
    }
  });
  elements.forEach((element) => observer.observe(element));
  return () => {
    observer.disconnect();
    frames.forEach(cancelAnimationFrame);
  };
}
