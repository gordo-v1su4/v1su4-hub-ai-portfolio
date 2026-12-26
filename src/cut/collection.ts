import { site } from '../data/projects';
import { captureViews } from '../data/captures';
import recordedDemos from '../data/demos.json';
import { previewPoster } from '../data/preview';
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
  'trailer-feed': ['#481032', '#ffa5d8'],
  'flora-gpu': ['#2b1808', '#ffbb62'],
  pindeck: ['#091b3e', '#7ab2ff'],
  'beatsmaxxer-pro': ['#0a2218', '#4ade80'],
  'project-stack-structure': ['#4b1a00', '#ffb07e'],
  'reference-library': ['#423e0e', '#ffeb76'],
  'frame-lab': ['#210e12', '#ff848b'],
  'creative-studio-pro': ['#122831', '#b0e3f2'],
  'music-video-agent': ['#0f2a66', '#adcaff'],
};

// Lead with the product. Each sequence follows a visitor through a few real screens.
const tours: Record<string, { line?: string; views: [string, string][] }> = {
  'video-haven': {
    line: 'Explore Blood Rush, its characters and how the series is made.',
    views: captureViews('video-haven'),
  },
  'review-room': {
    line: 'Review takes, draw notes on frames and publish approved shots.',
    views: captureViews('review-room'),
  },
  pindeck: {
    views: captureViews('pindeck'),
  },
  'beatsmaxxer-pro': {
    views: captureViews('beatsmaxxer-pro'),
  },
  'flora-gpu': {
    views: captureViews('flora-gpu'),
  },
  'trailer-feed': {
    line: 'Watch AI trailers, compare versions and see how each shot was made.',
    views: captureViews('trailer-feed'),
  },
  'project-stack-structure': {
    views: captureViews('project-stack-structure'),
  },
  'reference-library': {
    views: captureViews('reference-library'),
  },
  'frame-lab': {
    line: 'Test how precisely a browser cuts video to the beat.',
    views: captureViews('frame-lab'),
  },
  'creative-studio-pro': {
    line: 'Plan scenes, review takes and cut episodes for original series.',
    views: captureViews('creative-studio-pro'),
  },
  'music-video-agent': {
    views: captureViews('music-video-agent'),
  },
  'gods-gatekeepers': {
    line: 'Immersive concert visuals, from stage concepts to Twin Jaguars.',
    views: [['Twin Jaguars', 'gods-gatekeepers-hero-mockup'], ['Stage', 'gods-gatekeepers-hero-16x10'], ['Process', 'gods-gatekeepers-workflow-panthers'], ['Revelations', 'gods-gatekeepers-revelations']],
  },
};

function project(cover: Cover) {
  const tour = tours[cover.slug];
  const views = tour.views;
  const stills = views.map(([, path]) => path.startsWith('/') ? path : `/work/${path}.webp`);
  const demo = (recordedDemos as Record<string, string>)[cover.slug];
  const [paper, ink] = colors[cover.slug];
  const name = cover.title.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  return {
    ...cover,
    demo, stills, poster: previewPoster(demo, stills[0]),
    paper, ink,
    line: tour.line ?? cover.line,
    name: cover.slug === 'reference-library' ? 'SREF Library' : cover.slug === 'flora-gpu' ? 'Flora GPU' : cover.slug === 'pindeck' ? 'PinDeck' : name,
    labels: views.map(([label]) => label),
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
