// Regenerate the small versions for Cut tiles and the editorial index.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import demos from '../../src/data/demos.json';
import { captureMedia } from '../../src/data/captures';

const root = join(import.meta.dir, '../../public');
const output = join(root, 'video/demos/preview');
mkdirSync(output, { recursive: true });

function encode(input: string, name: string, flags: string[]) {
  const result = Bun.spawnSync(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y',
    '-i', join(root, input), '-an', '-vf', 'scale=960:600:flags=lanczos',
    ...flags, join(output, name)], { stderr: 'inherit' });
  if (!result.success) throw new Error(`Could not encode ${name}`);
}

for (const [slug, source] of Object.entries(demos)) {
  const { cover } = captureMedia(slug as keyof typeof demos);
  encode(cover, slug + '.webp', ['-c:v', 'libwebp', '-quality', '88']);
  encode(source, slug + '.mp4', ['-c:v', 'libx264', '-threads', '12', '-preset', 'slow',
    '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']);
  console.log(slug, Bun.file(join(output, slug + '.mp4')).size);
}
