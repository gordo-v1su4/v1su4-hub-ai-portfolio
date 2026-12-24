import { site } from '../data/projects';
import { all, type Entry } from '../variations/editorial/data';

export const socials = Object.fromEntries(site.links.map(({ label, href }) => [label, href]));
type Cover = Pick<Entry, 'slug' | 'title' | 'category' | 'line' | 'year' | 'status' | 'role' | 'link' | 'linkLabel'>;

// Keep the preview collection separate from the editorial homepage.
const sref: Cover = {
  slug: 'reference-library', title: 'SREF LIBRARY', category: 'Visual Reference Library',
  line: 'WebGPU wall for Midjourney srefs, film looks, and cinematic techniques.',
  year: '2026', status: 'In Production', role: 'Design / Development',
  link: socials.LINKEDIN, linkLabel: 'Request a demo',
};

const colors: Record<string, [string, string]> = {
  'video-haven': ['#470811', '#e6d8da'],
  'gods-gatekeepers': ['#1e0a36', '#d8a6ff'],
  'review-room': ['#0f3834', '#a8f0e2'],
  'trailer-feed': ['#261d0a', '#f2c94c'],
  'flora-gpu': ['#2b0c19', '#ff83af'],
  pindeck: ['#091b3e', '#7ab2ff'],
  'beatsmaxxer-pro': ['#0a2218', '#4ade80'],
  'project-stack-structure': ['#191915', '#ff975e'],
  'reference-library': ['#121719', '#f2c230'],
  'frame-lab': ['#210e12', '#ff848b'],
  'creative-studio-pro': ['#122831', '#b0e3f2'],
  'music-video-agent': ['#211935', '#ccb8ff'],
};

// Lead with the product. Each sequence follows a visitor through a few real screens.
const tours: Record<string, { line?: string; views: [string, string][] }> = {
  'video-haven': {
    line: 'Explore Blood Rush, its characters and how the series is made.',
    views: [
      ['Collection', 'video-haven-dvd-shelf'],
      ['Blood Rush', 'video-haven-home'],
      ['Cast', 'video-haven-characters'],
      ['Set plan', '/frames/floor-plan.webp'],
      ['Cover art', 'video-haven-foil-detail'],
    ],
  },
  'review-room': {
    line: 'Review takes, draw notes on frames and publish approved shots.',
    views: [
      ['Review', 'review-room-cover-final'],
      ['Library', 'review-room-library-retake'],
      ['Draw notes', 'review-room-drawover'],
      ['Publish', 'review-room-publishing'],
    ],
  },
  pindeck: {
    views: [['Gallery', 'pindeck-gallery-detail'], ['Storyboard', 'pindeck-storyboard'], ['Deck', 'pindeck-deck-composer']],
  },
  'beatsmaxxer-pro': {
    views: [['Perform', 'beatsmaxxer-perform-video'], ['Clip bank', 'beatsmaxxer-clip-bank'], ['Effects', 'beatsmaxxer-rack-detail'], ['Timing', 'beatsmaxxer-timing']],
  },
  'flora-gpu': {
    views: [['Controls', 'flora-gpu'], ['Bloom', '/frames/flora-gpu.webp']],
  },
  'trailer-feed': {
    line: 'Watch AI trailers, compare versions and see how each shot was made.',
    views: [['Compare', 'trailer-feed-comparison'], ['Player', 'trailer-feed-main'], ['Shot details', 'trailer-feed-details'], ['Prompts', 'trailer-feed-prompts']],
  },
  'project-stack-structure': {
    views: [['Workspace', 'project-stack-workspace'], ['Clips', '/frames/project-stack-structure.webp']],
  },
  'reference-library': {
    views: [['Library', 'reference-library-wall'], ['Color', 'reference-library-colour'], ['Style', 'reference-library-detail'], ['Techniques', 'reference-library-techniques']],
  },
  'frame-lab': {
    line: 'Test how precisely a browser cuts video to the beat.',
    views: [['Playback', 'frame-lab-playback'], ['Presets', 'frame-lab-redline'], ['Swing', 'frame-lab-swing'], ['Results', 'frame-lab-results']],
  },
  'creative-studio-pro': {
    line: 'Plan scenes, review takes and cut episodes for original series.',
    views: [['Workspace', 'creative-studio-workspace'], ['Shots', '/frames/creative-studio-pro.webp']],
  },
  'music-video-agent': {
    views: [['Workspace', 'music-video-workspace'], ['Timeline', '/frames/music-video-agent.webp']],
  },
  'gods-gatekeepers': {
    line: 'Immersive concert visuals, from stage concepts to Twin Jaguars.',
    views: [['Twin Jaguars', 'gods-gatekeepers-hero-mockup'], ['Stage', 'gods-gatekeepers-hero-16x10'], ['Process', 'gods-gatekeepers-workflow-panthers'], ['Revelations', 'gods-gatekeepers-revelations']],
  },
};

function project(cover: Cover) {
  const tour = tours[cover.slug];
  const views = tour.views;
  const [paper, ink] = colors[cover.slug];
  const name = cover.title.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  return {
    ...cover,
    paper, ink,
    line: tour.line ?? cover.line,
    name: cover.slug === 'reference-library' ? 'SREF Library' : cover.slug === 'flora-gpu' ? 'Flora GPU' : cover.slug === 'pindeck' ? 'PinDeck' : name,
    labels: views.map(([label]) => label),
    stills: views.map(([, path]) => path.startsWith('/') ? path : `/work/${path}.webp`),
  };
}

const entries = new Map<string, Cover>(all.map(item => [item.slug, item]));
entries.set(sref.slug, sref);
export const work = Object.keys(tours).map(slug => project(entries.get(slug)!));
export type Item = ReturnType<typeof project>;

// Describe editorial relationships rather than implying every tool is integrated.
const connections: Record<string, [string, string][]> = {
  'video-haven': [['Episodes made in', 'creative-studio-pro'], ['More ideas in', 'trailer-feed']],
  'creative-studio-pro': [['Produces', 'video-haven'], ['Sends takes to', 'review-room']],
  'review-room': [['Takes from', 'creative-studio-pro'], ['Publishes to', 'trailer-feed']],
  'trailer-feed': [['Published from', 'review-room'], ['Series development', 'video-haven']],
  'reference-library': [['Build a board in', 'pindeck']],
  pindeck: [['Visual references', 'reference-library'], ['Plan shots in', 'creative-studio-pro']],
  'music-video-agent': [['Live visuals', 'beatsmaxxer-pro']],
  'beatsmaxxer-pro': [['Music video planning', 'music-video-agent']],
};

export function connectionsFor(item: Item) {
  return (connections[item.slug] ?? []).map(([label, slug]) => ({
    label, slug, name: work.find(project => project.slug === slug)!.name,
  }));
}
