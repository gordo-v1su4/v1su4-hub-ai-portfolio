<script lang="ts">
  import { onMount } from 'svelte';
  import { reducedMotion } from './preferences.svelte';
  import type { Camera, Scene } from './work';

  interface Props {
    scene: Scene;
    camera: Camera;
    loading: boolean;
    theme: 'light' | 'dark';
  }

  let { scene, camera, loading, theme }: Props = $props();
  let canvas: HTMLCanvasElement;

  interface Preset {
    depth: number;
    depthMs: number;
    fbmStr: number;
    fbmStrMs: number;
    fbmScale: number;
    fbmScaleMs: number;
    fbmSpd: number;
    alpha: number;
    alphaMs: number;
    shift: number;
    shiftMs: number;
  }

  const PRESETS: Record<Scene, Preset> = {
    gallery: {
      depth: 0.4,
      depthMs: 2000,
      fbmStr: 0,
      fbmStrMs: 600,
      fbmScale: 4,
      fbmScaleMs: 900,
      fbmSpd: 0.006,
      alpha: 0.1,
      alphaMs: 900,
      shift: 0,
      shiftMs: 1500,
    },
    portfolio: {
      depth: 0.4,
      depthMs: 2000,
      fbmStr: 0,
      fbmStrMs: 600,
      fbmScale: 4,
      fbmScaleMs: 900,
      fbmSpd: 0.006,
      alpha: 0.1,
      alphaMs: 900,
      shift: 1.8,
      shiftMs: 1500,
    },
    focus: {
      depth: 0.741,
      depthMs: 10000,
      fbmStr: 0.02,
      fbmStrMs: 5000,
      fbmScale: 4,
      fbmScaleMs: 1500,
      fbmSpd: 0.006,
      alpha: 0.2,
      alphaMs: 10000,
      shift: 0,
      shiftMs: 1500,
    },
    about: {
      depth: 0,
      depthMs: 4000,
      fbmStr: 0,
      fbmStrMs: 600,
      fbmScale: 4,
      fbmScaleMs: 900,
      fbmSpd: 0.006,
      alpha: 0.22,
      alphaMs: 1200,
      shift: 0,
      shiftMs: 1500,
    },
    post: {
      depth: 0.741,
      depthMs: 10000,
      fbmStr: 0.46,
      fbmStrMs: 1800,
      fbmScale: 6.5,
      fbmScaleMs: 1800,
      fbmSpd: 0.008,
      alpha: 0.3,
      alphaMs: 1500,
      shift: 0,
      shiftMs: 1500,
    },
  };

  const LINE_VS = `#version 300 es
  precision highp float;
  in vec3 a_start;
  in vec3 a_end;
  in vec2 a_corner;

  uniform vec2 u_res;
  uniform vec2 u_vp;
  uniform float u_depth;
  uniform float u_lineWidth;

  out float v_depth;
  out float v_edge;

  vec2 project(vec3 p) {
    float denom = max(0.0001, 1.0 - u_depth + u_depth * p.z);
    float amount = (u_depth * p.z) / denom;
    return mix(p.xy, u_vp, amount);
  }

  void main() {
    vec2 sNdc = project(a_start);
    vec2 eNdc = project(a_end);
    vec2 sPx = (sNdc * 0.5 + 0.5) * u_res;
    vec2 ePx = (eNdc * 0.5 + 0.5) * u_res;
    vec2 delta = ePx - sPx;
    float len = length(delta);
    if (len < 0.5) {
      gl_Position = vec4(-2.0, -2.0, 0.0, 1.0);
      v_depth = 1.0;
      v_edge = 0.0;
      return;
    }
    vec2 dir = delta / len;
    vec2 normal = vec2(-dir.y, dir.x);

    float halfW = u_lineWidth * 0.5 + 0.75;
    vec2 posPx = mix(sPx, ePx, a_corner.x) + normal * a_corner.y * halfW;
    vec2 ndc = (posPx / u_res) * 2.0 - 1.0;

    gl_Position = vec4(ndc, 0.0, 1.0);
    v_depth = mix(a_start.z, a_end.z, a_corner.x);
    v_edge = a_corner.y * halfW;
  }`;

  const LINE_FS = `#version 300 es
  precision highp float;
  in float v_depth;
  in float v_edge;

  uniform float u_lineWidth;
  out vec4 outColor;

  void main() {
    float halfW = u_lineWidth * 0.5;
    float cov = 1.0 - smoothstep(halfW - 0.5, halfW + 0.75, abs(v_edge));
    if (cov <= 0.001) discard;
    vec3 col = mix(vec3(0.8), vec3(0.41), clamp(v_depth * 0.98, 0.0, 1.0));
    outColor = vec4(col * cov, cov);
  }`;

  const POST_VS = `#version 300 es
  precision highp float;
  const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
  out vec2 v_uv;
  void main() {
    vec2 p = POS[gl_VertexID];
    v_uv = p * 0.5 + 0.5;
    gl_Position = vec4(p, 0.0, 1.0);
  }`;

  const POST_FS = `#version 300 es
  precision highp float;
  in vec2 v_uv;

  uniform sampler2D u_gridTex;
  uniform float u_fbmStr;
  uniform float u_dispScale;
  uniform float u_fbmTime;
  uniform float u_alpha;
  uniform float u_aspect;

  out vec4 outColor;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(1.2, 1.3, -1.8, 1.3);
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = rot * p;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = v_uv;
    if (u_fbmStr > 0.001) {
      vec2 p = vec2(v_uv.x * u_aspect, v_uv.y) * u_dispScale;
      float nx = fbm(p + vec2(u_fbmTime * 0.13, u_fbmTime * 0.07));
      float ny = fbm(p + vec2(u_fbmTime * 0.09 + 5.2, u_fbmTime * 0.17 + 1.3));
      uv += (vec2(nx, ny) - 0.5) * u_fbmStr;
    }
    vec4 tex = texture(u_gridTex, uv);
    outColor = tex * u_alpha;
  }`;

  function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(`WebGL shader error: ${info}`);
    }
    return shader;
  }

  function createProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(`WebGL link error: ${info}`);
    }
    return program;
  }

  function buildRoomLines(cols: number, rows: number, zDivs: number): Float32Array {
    const segs: [number, number, number, number, number, number][] = [];
    const push = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
      segs.push([x0, y0, z0, x1, y1, z1]);
    };

    // Floor & ceiling lines converging into depth
    for (let i = 0; i <= cols; i++) {
      const x = -1 + (2 * i) / cols;
      push(x, 1, 0, x, 1, 1);
      push(x, -1, 0, x, -1, 1);
      // Back wall vertical
      push(x, -1, 1, x, 1, 1);
    }

    // Left & right wall lines converging into depth
    for (let i = 0; i <= rows; i++) {
      const y = -1 + (2 * i) / rows;
      push(-1, y, 0, -1, y, 1);
      push(1, y, 0, 1, y, 1);
      // Back wall horizontal
      push(-1, y, 1, 1, y, 1);
    }

    // Depth cross-section rings along Z
    for (let i = 1; i < zDivs; i++) {
      const z = i / zDivs;
      push(-1, 1, z, 1, 1, z);
      push(-1, -1, z, 1, -1, z);
      push(-1, -1, z, -1, 1, z);
      push(1, -1, z, 1, 1, z);
    }

    // 6 vertices per segment, 8 floats per vertex: start(3), end(3), corner(2)
    const data = new Float32Array(segs.length * 6 * 8);
    const corners: [number, number][] = [
      [0, -1],
      [1, -1],
      [1, 1],
      [0, -1],
      [1, 1],
      [0, 1],
    ];
    let offset = 0;
    for (const [x0, y0, z0, x1, y1, z1] of segs) {
      for (const [t, side] of corners) {
        data[offset++] = x0;
        data[offset++] = y0;
        data[offset++] = z0;
        data[offset++] = x1;
        data[offset++] = y1;
        data[offset++] = z1;
        data[offset++] = t;
        data[offset++] = side;
      }
    }
    return data;
  }

  onMount(() => {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const lineProg = createProgram(gl, LINE_VS, LINE_FS);
    const postProg = createProgram(gl, POST_VS, POST_FS);

    const lineVao = gl.createVertexArray()!;
    const lineVbo = gl.createBuffer()!;
    gl.bindVertexArray(lineVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, lineVbo);
    const stride = 8 * 4;
    const locStart = gl.getAttribLocation(lineProg, 'a_start');
    const locEnd = gl.getAttribLocation(lineProg, 'a_end');
    const locCorner = gl.getAttribLocation(lineProg, 'a_corner');
    gl.enableVertexAttribArray(locStart);
    gl.vertexAttribPointer(locStart, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(locEnd);
    gl.vertexAttribPointer(locEnd, 3, gl.FLOAT, false, stride, 3 * 4);
    gl.enableVertexAttribArray(locCorner);
    gl.vertexAttribPointer(locCorner, 2, gl.FLOAT, false, stride, 6 * 4);

    const postVao = gl.createVertexArray()!;

    const uLineRes = gl.getUniformLocation(lineProg, 'u_res');
    const uLineVp = gl.getUniformLocation(lineProg, 'u_vp');
    const uLineDepth = gl.getUniformLocation(lineProg, 'u_depth');
    const uLineWidth = gl.getUniformLocation(lineProg, 'u_lineWidth');

    const uGridTex = gl.getUniformLocation(postProg, 'u_gridTex');
    const uFbmStr = gl.getUniformLocation(postProg, 'u_fbmStr');
    const uDispScale = gl.getUniformLocation(postProg, 'u_dispScale');
    const uFbmTime = gl.getUniformLocation(postProg, 'u_fbmTime');
    const uAlpha = gl.getUniformLocation(postProg, 'u_alpha');
    const uAspect = gl.getUniformLocation(postProg, 'u_aspect');

    const fbo = gl.createFramebuffer()!;
    const gridTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, gridTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    let width = 0;
    let height = 0;
    let vertexCount = 0;
    let linePx = 3;
    let request = 0;
    let dirty = true;
    let last = performance.now();
    let fbmTime = 0;
    let x = 0;
    let y = 0;

    const initial = PRESETS[scene];
    let depth = initial.depth;
    let fbmStr = initial.fbmStr;
    let fbmScale = initial.fbmScale;
    let alpha = initial.alpha;
    let shift = initial.shift;

    let fromDepth = depth;
    let fromFbmStr = fbmStr;
    let fromFbmScale = fbmScale;
    let fromAlpha = alpha;
    let fromShift = shift;
    let changedAt = last;
    let previousScene: Scene | undefined = scene;
    let previousTheme: 'light' | 'dark' = theme;
    const reduced = reducedMotion();

    function resize() {
      const ratio = Math.min(1.5, window.devicePixelRatio || 1);
      const cssW = Math.max(1, canvas.clientWidth);
      const cssH = Math.max(1, canvas.clientHeight);
      width = Math.round(cssW * ratio);
      height = Math.round(cssH * ratio);
      canvas.width = width;
      canvas.height = height;
      linePx = 2.8 * ratio;

      gl!.bindTexture(gl!.TEXTURE_2D, gridTex);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA8, width, height, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, null);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
      gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, gridTex, 0);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);

      const cols = Math.max(2, Math.round((7 * cssW) / cssH));
      const verts = buildRoomLines(cols, 7, 7);
      vertexCount = verts.length / 8;
      gl!.bindBuffer(gl!.ARRAY_BUFFER, lineVbo);
      gl!.bufferData(gl!.ARRAY_BUFFER, verts, gl!.STATIC_DRAW);
      dirty = true;
    }

    const easeInOut = (t: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2;
    const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

    function tick(now: number) {
      request = requestAnimationFrame(tick);
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;

      if (scene !== previousScene) {
        previousScene = scene;
        fromDepth = depth;
        fromFbmStr = fbmStr;
        fromFbmScale = fbmScale;
        fromAlpha = alpha;
        fromShift = shift;
        changedAt = now;
        dirty = true;
      }
      if (theme !== previousTheme) {
        previousTheme = theme;
        dirty = true;
      }

      const preset = PRESETS[scene];
      const age = reduced ? 20000 : now - changedAt;
      const newDepth = fromDepth + (preset.depth - fromDepth) * easeOut(age / preset.depthMs);
      const newFbmStr = fromFbmStr + (preset.fbmStr - fromFbmStr) * easeInOut(age / preset.fbmStrMs);
      const newFbmScale = fromFbmScale + (preset.fbmScale - fromFbmScale) * easeInOut(age / preset.fbmScaleMs);
      const newAlpha = fromAlpha + (preset.alpha - fromAlpha) * easeInOut(age / preset.alphaMs);
      const newShift = fromShift + (preset.shift - fromShift) * easeInOut(age / preset.shiftMs);

      const orbit = scene === 'portfolio';
      const follow = reduced ? 1 : 1 - Math.exp(-3.45 * seconds);
      const targetX = loading ? 0 : camera.progress * 0.85;
      const targetY = orbit ? camera.scroll / 3000 : 0;
      const newX = x + (targetX - x) * follow;
      const newY = y + (targetY - y) * follow;

      const animatingNoise = !reduced && newFbmStr > 0.001 && preset.fbmSpd > 0;
      if (animatingNoise) {
        fbmTime += preset.fbmSpd * (seconds * 60);
      }

      const drift =
        Math.abs(newX - x) +
        Math.abs(newY - y) +
        Math.abs(newDepth - depth) +
        Math.abs(newFbmStr - fbmStr) +
        Math.abs(newFbmScale - fbmScale) +
        Math.abs(newAlpha - alpha) +
        Math.abs(newShift - shift);

      if (!dirty && drift < 0.00001 && !animatingNoise) return;

      x = newX;
      y = newY;
      depth = newDepth;
      fbmStr = newFbmStr;
      fbmScale = newFbmScale;
      alpha = newAlpha;
      shift = newShift;
      dirty = false;

      // Pass 1: Render 3D wireframe room into offscreen FBO texture
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
      gl!.viewport(0, 0, width, height);
      gl!.clearColor(0, 0, 0, 0);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.enable(gl!.BLEND);
      gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);

      gl!.useProgram(lineProg);
      gl!.bindVertexArray(lineVao);
      gl!.uniform2f(uLineRes, width, height);
      gl!.uniform2f(uLineVp, x + shift, y);
      gl!.uniform1f(uLineDepth, depth);
      gl!.uniform1f(uLineWidth, linePx);
      gl!.drawArrays(gl!.TRIANGLES, 0, vertexCount);

      // Pass 2: Fullscreen FBM domain-warping post-process onto screen
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
      gl!.viewport(0, 0, width, height);
      gl!.clearColor(0, 0, 0, 0);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.disable(gl!.BLEND);

      gl!.useProgram(postProg);
      gl!.bindVertexArray(postVao);
      gl!.activeTexture(gl!.TEXTURE0);
      gl!.bindTexture(gl!.TEXTURE_2D, gridTex);
      gl!.uniform1i(uGridTex, 0);
      gl!.uniform1f(uFbmStr, fbmStr);
      gl!.uniform1f(uDispScale, fbmScale);
      gl!.uniform1f(uFbmTime, fbmTime);
      gl!.uniform1f(uAlpha, Math.min(1, alpha * (theme === 'light' ? 1.4 : 1.1)));
      gl!.uniform1f(uAspect, width / Math.max(1, height));
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    tick(last);

    return () => {
      cancelAnimationFrame(request);
      observer.disconnect();
      gl.deleteTexture(gridTex);
      gl.deleteFramebuffer(fbo);
      gl.deleteBuffer(lineVbo);
      gl.deleteVertexArray(lineVao);
      gl.deleteVertexArray(postVao);
      gl.deleteProgram(lineProg);
      gl.deleteProgram(postProg);
    };
  });
</script>

<div class="room pointer-events-none fixed inset-0" aria-hidden="true">
  <canvas bind:this={canvas} class="w-full h-full block"></canvas>
</div>
