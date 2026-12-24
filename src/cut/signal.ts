// One transient WebGL layer over the real images. It never handles input,
// owns layout or runs a render loop while the grid is at rest.
export function createSignal(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false });
  if (!gl) return;
  const program = gl.createProgram();
  if (!program) return;
  const vert = `#version 300 es
    out vec2 uv;
    void main() {
      vec2 p = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
      uv = vec2(p.x, 1. - p.y);
      gl_Position = vec4(p * 2. - 1., 0., 1.);
    }`;
  const frag = `#version 300 es
    precision highp float;
    in vec2 uv;
    out vec4 pixel;
    uniform sampler2D frame;
    uniform vec2 size;
    uniform float t;
    uniform float seed;
    float noise(float n) { return fract(sin(n * 71.31) * 3553.8); }
    void main() {
      vec2 source = vec2(textureSize(frame,0));
      vec2 crop = size / source;
      crop /= max(crop.x,crop.y);
      float progress = mix(t, smoothstep(0., 1., t), .42);
      float scan = progress * 1.5 - .25;
      float position = mix(uv.y, uv.x, step(.68, noise(seed)));
      if (noise(seed + 1.) < .5) position = 1. - position;
      if (noise(seed + 2.) < .28) position = abs(position * 2. - 1.);
      float band = 1. - smoothstep(.0, .16 + .08 * noise(seed + 3.), abs(position - scan));
      float k = band * (1. - t * .3);
      float row = floor(uv.y * (28. + 24. * noise(seed + 4.))) + seed;
      vec2 at = uv * size;
      float block = 1. + floor(k * 3.);
      vec2 p = mix(uv,(floor(at/block)+.5)*block/size,k);
      p.x += (noise(row)-.5)*.016*k;
      p = (p-.5)*crop+.5;
      vec2 shift = vec2(k * .005,0.);
      vec3 rgb = vec3(texture(frame,p+shift).r,texture(frame,p).g,texture(frame,p-shift).b);
      rgb *= 1. - k * (.09 + .09 * cos(at.y * 3.14159));
      float alpha = band * (.45 + .22 * noise(seed + 5.));
      pixel = vec4(rgb * alpha,alpha);
    }`;
  for (const [type, code] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const size = gl.getUniformLocation(program, 'size');
  const time = gl.getUniformLocation(program, 't');
  const seed = gl.getUniformLocation(program, 'seed');
  let raf = 0;
  const textures = new Map<HTMLImageElement, WebGLTexture>();

  function stop() {
    cancelAnimationFrame(raf);
    canvas.hidden = true;
    textures.forEach(texture => gl!.deleteTexture(texture));
    textures.clear();
  }

  function play(images: HTMLImageElement[]) {
    stop();
    if (!gl || gl.isContextLost() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ratio = Math.min(window.devicePixelRatio, 1.5);
    const width = Math.round(innerWidth * ratio);
    const height = Math.round(innerHeight * ratio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    for (const image of images) {
      if (!image.complete || !image.naturalWidth || image.getBoundingClientRect().top > innerHeight) continue;
      const texture = gl.createTexture();
      if (!texture) continue;
      textures.set(image, texture);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    }
    if (!textures.size) return;
    canvas.hidden = false;
    const start = performance.now();
    // Pick one pattern per pass, so every frame in the sweep stays coherent.
    const pass = Math.random() * 500;
    const duration = 1040 + Math.random() * 280;
    const render = (now: number) => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      let pending = false;
      let i = 0;
      for (const [image, texture] of textures) {
        const t = (now - start - i++ * 40) / duration;
        if (t >= 1 || !image.isConnected) continue;
        pending = true;
        if (t < 0) continue;
        const r = image.getBoundingClientRect();
        gl.viewport(r.left * ratio, canvas.height - r.bottom * ratio, r.width * ratio, r.height * ratio);
        gl.uniform2f(size, r.width * ratio, r.height * ratio);
        gl.uniform1f(time, t);
        gl.uniform1f(seed, pass + i * 7);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (pending) raf = requestAnimationFrame(render);
      else stop();
    };
    raf = requestAnimationFrame(render);
  }
  return { play, stop, destroy() { stop(); gl.deleteProgram(program); } };
}
