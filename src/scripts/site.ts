import { initBinaryRain } from "@/scripts/binary-rain-background";
import { initCategoryFilters } from "@/scripts/category-filter";
import { initDecodeText } from "@/scripts/decode-text";
import { initDialogs } from "@/scripts/dialogs";
import { initActiveNavOnNavigation, initHeader } from "@/scripts/header";
import { initLifeBackground } from "@/scripts/life-background";
import { initSpotlight } from "@/scripts/spotlight";
import { initSwarmBackground } from "@/scripts/swarm-background";

/**
 * Os pequenos comportamentos do site. As trocas de página substituem o documento sem recarregar (ClientRouter), então
 * cada um começa a cada carregamento de página e para antes da próxima troca.
 */
let cleanups: (() => void)[] = [];

document.addEventListener("astro:page-load", () => {
  cleanups = [
    initHeader(),
    initDecodeText(),
    initCategoryFilters(),
    initDialogs(),
    initBinaryRain(),
    initLifeBackground(),
    initSwarmBackground(),
  ];
});

document.addEventListener("astro:before-swap", () => {
  cleanups.forEach((cleanup) => cleanup());
  cleanups = [];
});

initSpotlight();
initActiveNavOnNavigation();
