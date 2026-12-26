// The first still doubles as the poster for muted previews.
const screens = {
  'video-haven': {'cover': 'Blood Rush', 'shelf': 'Shelf', 'characters': 'Cast', 'locations': 'Locations'},
  'review-room': {'cover': 'Review', 'library': 'Library', 'delivery': 'Delivery'},
  'pindeck': {'cover': 'Gallery', 'rows': 'Projects', 'detail': 'Detail', 'table': 'Table'},
  'beatsmaxxer-pro': {'cover': 'Perform', 'timing': 'Timing', 'arrange': 'Arrange', 'perform': 'Effects'},
  'flora-gpu': {'cover': 'Chrysanthemum', 'top': 'Top', 'anemone': 'Anemone', 'peony': 'Peony'},
  'frame-lab': {'results': 'Results', 'cover': 'Swing', 'playback': 'Playback'},
  'trailer-feed': {'cover': 'Feed', 'delivery': 'Player', 'takes': 'Takes', 'cold-chain': 'Cold Chain'},
  'project-stack-structure': {'cover': 'Setup', 'references': 'References', 'footage': 'Footage', 'commands': 'Commands'},
  'creative-studio-pro': {'cut': 'Cut', 'grid': 'Grid', 'takes': 'Takes'},
  'music-video-agent': {'cover': 'Story', 'analysis': 'Analysis', 'timeline': 'Timeline'},
  'reference-library': {'cover': 'Library', 'detail': 'Detail', 'light': 'Light'},
};

export function captureViews(slug: keyof typeof screens): [string, string][] {
  return Object.entries(screens[slug]).map(([file, label]) => [
    label, `/images/captures/2026-12-25/${slug}/${file}.webp`,
  ]);
}

export function captureMedia(slug: keyof typeof screens) {
  const [cover, ...media] = captureViews(slug).map(([, path]) => path);
  return { cover, media };
}
