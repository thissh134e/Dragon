import { useEffect, useState } from 'react';
import { artworkAtPixels } from './artwork';

export interface ArtworkColor {
  /** The background colour behind the page ("joe colour", report §3). */
  background: string;
  /** Whether text on it should be light (a dark colour) or dark. */
  dark: boolean;
}

const cache = new Map<string, ArtworkColor>();

const SATURATION_BOOST = 1.35;
const DARK_CAP = 128;

/**
 * Samples an 8x8 thumbnail of the artwork and shapes its mean RGB so the
 * continuous bleed stays rich in hue (like vivid green/olive sleeves) without
 * crushing down into a muddy dark gray or washing out white text.
 */
async function measure(url: string): Promise<ArtworkColor> {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.referrerPolicy = 'no-referrer';
  image.decoding = 'async';
  // 60px: a size YouTube's pages request, so the CDN has it cached (lib/artwork.ts).
  image.src = artworkAtPixels(url, 60);
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 8;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, 8, 8);
  const { data } = context.getImageData(0, 0, 8, 8);
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < data.length; i += 4) {
    r += data[i]!;
    g += data[i + 1]!;
    b += data[i + 2]!;
  }
  const n = data.length / 4;
  [r, g, b] = [r / n, g / n, b / n];

  const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const satR = gray + (r - gray) * SATURATION_BOOST;
  const satG = gray + (g - gray) * SATURATION_BOOST;
  const satB = gray + (b - gray) * SATURATION_BOOST;

  const luminance = (0.2126 * satR + 0.7152 * satG + 0.0722 * satB) / 255;
  const dark = luminance < 0.62;
  const k = dark ? Math.min(1, 0.58 / Math.max(luminance, 0.08)) * 0.85 : 1;

  const scale = (v: number) =>
    Math.round(Math.min(255, Math.max(0, dark ? Math.min(v * k, DARK_CAP) : v)));

  return { background: `rgb(${scale(satR)}, ${scale(satG)}, ${scale(satB)})`, dark };
}

export function useArtworkColor(url: string | null | undefined): ArtworkColor | null {
  const [color, setColor] = useState<ArtworkColor | null>(() => (url ? cache.get(url) ?? null : null));
  useEffect(() => {
    if (!url) return setColor(null);
    const known = cache.get(url);
    if (known) return setColor(known);
    let live = true;
    measure(url)
      .then((measured) => {
        cache.set(url, measured);
        if (live) setColor(measured);
      })
      .catch(() => {
        // An unreadable image leaves the page in its normal colours.
      });
    return () => {
      live = false;
    };
  }, [url]);
  return color;
}
