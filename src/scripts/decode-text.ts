const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>/?";
/** Com que frequência os caracteres embaralhados mudam: devagar o bastante para parecer cintilação, não ruído. */
const FRAME_MS = 35;
/** Tempo com todos os caracteres embaralhados antes que o primeiro se assente. */
const HOLD_MS = 80;
/**
 * Os caracteres se assentam da esquerda para a direita dentro deste tempo, então títulos longos levam no máximo o mesmo
 * tempo que os curtos.
 */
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
 * Substitui o texto do título por um span por caractere, mantendo uma cópia do texto real para leitores de tela. Cada
 * palavra fica em uma única linha: os caracteres embaralhados são inline-blocks, que senão permitiriam quebras no meio
 * da palavra.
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
 * Títulos marcados com `data-decode` (veja DecodeText.astro) se embaralham e se assentam da esquerda para a direita na
 * primeira vez que aparecem na tela. Até lá eles ficam transparentes (styles.css), então mantêm o lugar no layout e na
 * árvore de acessibilidade.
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
