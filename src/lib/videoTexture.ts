/// <reference types="@webgpu/types" />

// One pipeline for the whole page. The decoder owns the frames. Import each
// external texture and submit its draw in the same video frame callback.
const shader = `
@group(0) @binding(0) var frame: texture_external;
@group(0) @binding(1) var linearSampler: sampler;

struct Vertex {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}

@vertex fn vertex(@builtin(vertex_index) i: u32) -> Vertex {
  let uv = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return Vertex(vec4f(uv * vec2f(2, -2) + vec2f(-1, 1), 0, 1), uv);
}

@fragment fn fragment(v: Vertex) -> @location(0) vec4f {
  return textureSampleBaseClampToEdge(frame, linearSampler, v.uv);
}`;

async function setup() {
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'low-power' });
  if (!adapter) return;
  const device = await adapter.requestDevice();
  const format = navigator.gpu.getPreferredCanvasFormat();
  const module = device.createShaderModule({ code: shader });
  const pipeline = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module, entryPoint: 'vertex' },
    fragment: { module, entryPoint: 'fragment', targets: [{ format }] },
  });
  const sampler = device.createSampler({ minFilter: 'linear', magFilter: 'linear' });
  const lost = new AbortController();
  device.lost.then(() => { shared = undefined; lost.abort(); });
  return { device, format, pipeline, sampler, lost: lost.signal };
}

let shared: ReturnType<typeof setup> | undefined;

export function presentTexture(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  show: (renderer: 'webgpu' | 'native') => void,
) {
  if (!navigator.gpu || !video.requestVideoFrameCallback) return;
  let disposed = false;
  let callback = 0;
  let context: GPUCanvasContext | null = null;
  const listeners = new AbortController();

  function dispose() {
    disposed = true;
    listeners.abort();
    video.cancelVideoFrameCallback(callback);
    context?.unconfigure();
  }

  function fallback() {
    if (disposed) return;
    dispose();
    show('native');
  }

  (shared ??= setup()).then(gpu => {
    if (disposed || !gpu || gpu.lost.aborted) return;
    const { device, format, pipeline, sampler } = gpu;
    context = canvas.getContext('webgpu');
    if (!context) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.configure({ device, format, alphaMode: 'opaque' });
    const options = { signal: listeners.signal };
    gpu.lost.addEventListener('abort', fallback, options);
    device.addEventListener('uncapturederror', fallback, options);
    const layout = pipeline.getBindGroupLayout(0);
    function render() {
      if (disposed || !context) return;
      try {
        const group = device.createBindGroup({ layout, entries: [
          { binding: 0, resource: device.importExternalTexture({ source: video }) },
          { binding: 1, resource: sampler },
        ] });
        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({ colorAttachments: [{
          view: context.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store',
        }] });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, group);
        pass.draw(3);
        pass.end();
        device.queue.submit([encoder.finish()]);
        show('webgpu');
        callback = video.requestVideoFrameCallback(render);
      } catch {
        fallback();
      }
    }
    callback = video.requestVideoFrameCallback(render);
  }).catch(fallback);
  return dispose;
}
