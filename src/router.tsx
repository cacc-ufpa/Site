import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Page changes animate through the browser's View Transitions API; styles.css defines the motion.
    // Re-clicking the current page's link still navigates, so only a new path gets the animation.
    defaultViewTransition: {
      types: ({ pathChanged }) => (pathChanged ? [] : false),
    },
    // Starts fetching a page's code on hover or touch, so it's usually ready by the time the click lands.
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
  });

  return router;
};
