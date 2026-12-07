import { useEffect } from 'react';
import type { ArtworkColor } from './artworkColor';

/**
 * Tints the whole scrolling page with the artwork's colour while a detail
 * page is open, extending the cover's mood seamlessly across surrounding
 * surfaces rather than cutting off at a box edge. The text colours that sit on
 * it are switched in tokens.css by `data-tint`.
 */
export function usePageTint(color: ArtworkColor | null) {
  useEffect(() => {
    const page = document.getElementById('scrollable-page');
    if (!page || !color) return;

    const prevTransition = page.style.transition;
    page.style.transition = 'background-color 320ms ease, --page-tint 320ms ease';
    page.style.setProperty('--page-tint', color.background);
    page.style.setProperty('--page-tint-surface', color.background);
    page.dataset.tint = color.dark ? 'dark' : 'light';

    return () => {
      page.style.transition = prevTransition;
      page.style.removeProperty('--page-tint');
      page.style.removeProperty('--page-tint-surface');
      delete page.dataset.tint;
    };
  }, [color]);
}
