import { site, skillGroups, softwareGroups } from '../data/projects';
import { all as editorialEntries, type Entry } from '../variations/editorial/data';

export type Mode = 'gallery' | 'portfolio';
export type Scene = 'gallery' | 'portfolio' | 'focus' | 'about' | 'post';

export interface Camera {
  progress: number;
  scroll: number;
}

export type Navigate = (hash: string, replace?: boolean) => void;

export interface StudioProject {
  slug: string;
  title: string;
  category: string;
  line: string;
  rationale: string;
  summary: string;
  image: string;
  leadImage?: string;
  status: string;
  statusNote?: string;
  year: string;
  role: string;
  stack: string[];
  stackGroups?: { title: string; items: string[] }[];
  flow: { label: string; sub: string }[];
  worlds?: { title: string; description: string }[];
  link?: string;
  linkLabel?: string;
  media: string[];
  experimental: boolean;
}

export const bio = {
  ...site,
  fullName: 'Robert Gordon Spaniolo',
  shortName: 'Gordo Spaniolo',
};

export const focus = skillGroups;
export const tools = softwareGroups;

const workMedia: Record<string, { image: string; leadImage?: string; media: string[] }> = {
  'video-haven': {
    image: '/work/video-haven-home.webp',
    media: [
      '/work/video-haven-dvd-shelf.webp',
      '/work/video-haven-foil-detail.webp',
      '/work/video-haven-characters.webp',
    ],
  },
  'review-room': {
    image: '/work/review-room-cover-final.webp',
    media: [
      '/work/review-room-library-retake.webp',
      '/work/review-room-list.webp',
      '/work/review-room-table.webp',
      '/work/review-room-drawover.webp',
      '/work/review-room-publishing.webp',
      '/work/review-room-media-flow.webp',
      '/work/review-room-metadata-model.webp',
    ],
  },
  pindeck: {
    image: '/work/pindeck-gallery-detail.webp',
    media: [
      '/work/pindeck-table-palettes.webp',
      '/work/pindeck-deck-composer.webp',
      '/work/pindeck-storyboard.webp',
      '/work/pindeck-pinterest-import.webp',
      '/work/pindeck-docs.webp',
      '/work/pindeck-architecture-detail.webp',
      '/work/pindeck-workspace.webp',
    ],
  },
  'beatsmaxxer-pro': {
    image: '/work/beatsmaxxer-perform-graphics.webp',
    media: [
      '/work/beatsmaxxer-perform-video.webp',
      '/work/beatsmaxxer-clip-bank.webp',
      '/work/beatsmaxxer-rack-detail.webp',
      '/work/beatsmaxxer-timing.webp',
      '/work/beatsmaxxer-arrangement.webp',
      '/work/beatsmaxxer-help.webp',
    ],
  },
  'flora-gpu': {
    image: '/work/flora-gpu.webp',
    media: [],
  },
  'trailer-feed': {
    image: '/work/trailer-feed-home-photo.webp',
    media: [
      '/work/trailer-feed-main.webp',
      '/work/trailer-feed-comparison.webp',
      '/work/trailer-feed-prompts.webp',
      '/work/trailer-feed-details.webp',
    ],
  },
  'project-stack-structure': {
    image: '/work/project-stack-workspace.webp',
    media: [],
  },
  'reference-library': {
    image: '/work/reference-library-wall.webp',
    media: [
      '/work/reference-library-detail.webp',
      '/work/reference-library-colour.webp',
      '/work/reference-library-techniques.webp',
    ],
  },
  'gods-gatekeepers': {
    image: '/work/gods-gatekeepers-hero-mockup.webp',
    leadImage: '/work/gods-gatekeepers-stage-lights.webp',
    media: [
      '/work/gods-gatekeepers-workflow-deity.webp',
      '/work/gods-gatekeepers-workflow-panthers.webp',
      '/work/gods-gatekeepers-revelations.webp',
    ],
  },
  'frame-lab': {
    image: '/work/frame-lab-redline.webp',
    media: [
      '/work/frame-lab-swing.webp',
      '/work/frame-lab-playback.webp',
      '/work/frame-lab-results.webp',
    ],
  },
  'creative-studio-pro': {
    image: '/work/creative-studio-workspace.webp',
    media: [],
  },
  'music-video-agent': {
    image: '/work/music-video-workspace.webp',
    media: [],
  },
};

function toStudioProject(entry: Entry): StudioProject {
  const assets = workMedia[entry.slug];
  return {
    slug: entry.slug,
    title: entry.title,
    category: entry.category,
    line: entry.line,
    rationale: entry.rationale,
    summary: entry.summary,
    image: assets?.image ?? entry.image,
    leadImage: assets?.leadImage,
    status: entry.status,
    statusNote: entry.statusNote,
    year: entry.year,
    role: entry.role,
    stack: entry.stack,
    stackGroups: entry.stackGroups,
    flow: entry.flow,
    worlds: entry.worlds,
    link: entry.link,
    linkLabel: entry.linkLabel,
    media: assets?.media ?? entry.media,
    experimental: entry.experimental,
  };
}

const vfxReelArchive: StudioProject = {
  slug: 'vfx-reel',
  title: 'VFX REEL',
  category: 'Film & Television',
  line: 'Selected visual effects for television.',
  summary: site.archives,
  rationale: site.about[0],
  image: '/reel.jpg',
  status: 'Archive',
  year: '2019',
  role: 'Visual Effects',
  stack: ['Houdini', 'Nuke'],
  flow: [],
  link: 'https://vimeo.com/328351564',
  linkLabel: 'Watch on Vimeo',
  media: [],
  experimental: false,
};

export const projects: StudioProject[] = [
  ...editorialEntries.map(toStudioProject),
  vfxReelArchive,
];

const artDirection = {
  'video-haven': ['#470811', '#e6d8da', 'Film,Series,Interactive,Character'],
  'gods-gatekeepers': ['#1e0a36', '#d8a6ff', '3D,AI,Concert,VFX,Animation'],
  'review-room': ['#0f3834', '#a8f0e2', 'Pipeline,Tool,UI,Video'],
  'trailer-feed': ['#261d0a', '#f2c94c', 'AI,Film,Pipeline,Video'],
  'flora-gpu': ['#2b0c19', '#ff83af', '3D,Interactive,Shader,Animation'],
  pindeck: ['#091b3e', '#7ab2ff', 'AI,Tool,UI,Pipeline'],
  'beatsmaxxer-pro': ['#0a2218', '#4ade80', 'Music,Shader,Tool,Video'],
  'project-stack-structure': ['#191915', '#ff975e', 'AI,Music,Pipeline,Tool'],
  'reference-library': ['#121719', '#f2c230', 'AI,Film,Pipeline,Shader,Tool,UI'],
  'frame-lab': ['#e9e6db', '#a92830', 'Lab,Music,Tool,Video'],
  'creative-studio-pro': ['#122831', '#b0e3f2', 'AI,Film,Lab,Pipeline,UI'],
  'music-video-agent': ['#211935', '#ccb8ff', 'AI,Lab,Music,Video'],
  'vfx-reel': ['#142122', '#ffd092', 'Film,VFX,3D'],
} as const;

type Slug = keyof typeof artDirection;

export function projectPath(project: StudioProject): string {
  if (project.slug === 'vfx-reel') return '#/archives';
  return `#/${project.experimental ? 'lab' : 'work'}/${project.slug}`;
}

export function projectTags(project: StudioProject): { categories: string[]; skills: string[] } {
  const [, , list] = artDirection[project.slug as Slug] ?? ['#121314', '#eaeaea', 'Work'];
  const skills = project.slug === 'frame-lab'
    ? ['TypeScript', 'WebCodecs', 'WebGPU', 'FFmpeg']
    : project.stack;
  return { categories: list.split(','), skills };
}

// Only the original project covers belong in the two home layouts. The focal
// point selects a vertical slice of that same image when the rail is closed.
const focalPoints: Partial<Record<Slug, number>> = {
  'video-haven': 0.61,
  'review-room': 0.57,
  'beatsmaxxer-pro': 0.63,
  'flora-gpu': 0.46,
  'trailer-feed': 0.54,
  'project-stack-structure': 0.6,
  'gods-gatekeepers': 0.65,
};

function toCover(project: StudioProject) {
  const slug = project.slug as Slug;
  const [paper, ink] = artDirection[slug] ?? ['#121314', '#eaeaea'];
  return {
    ...project,
    paper,
    ink,
    focalX: focalPoints[slug] ?? 0.5,
    ...projectTags(project),
  };
}

export type Cover = ReturnType<typeof toCover>;
export const selectedWork: Cover[] = projects
  .filter((p) => !p.experimental && p.slug !== 'vfx-reel')
  .map(toCover);
export const labWork: Cover[] = projects
  .filter((p) => p.experimental)
  .map(toCover);

export const socials: Record<string, string> = Object.fromEntries(
  bio.links.map(({ label, href }) => [label, href]),
);
