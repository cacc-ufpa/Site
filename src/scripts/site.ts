import { initBinaryRain } from "@/scripts/binary-rain-background";
import { initCategoryFilters } from "@/scripts/category-filter";
import { initDecodeText } from "@/scripts/decode-text";
import { initDialogs } from "@/scripts/dialogs";
import { initHeader } from "@/scripts/header";
import { initLifeBackground } from "@/scripts/life-background";
import { initSpotlight } from "@/scripts/spotlight";

/**
 * The site's small behaviors. Page changes swap the document without reloading (ClientRouter), so each one starts on
 * every page load and stops before the next swap.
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
  ];
});

document.addEventListener("astro:before-swap", () => {
  cleanups.forEach((cleanup) => cleanup());
  cleanups = [];
});

initSpotlight();
