// Compact assets are generated together by scripts/record-demos/previews.ts.
import demos from './demos.json';

const recorded = new Set<string>(Object.values(demos));
export function compactVideo(src: string) {
  return recorded.has(src) ? src.replace('/demos/', '/demos/preview/') : src;
}

export function previewPoster(src: string | undefined, original: string) {
  return src && recorded.has(src) ? compactVideo(src).replace(/\.mp4$/, '.webp') : original;
}
