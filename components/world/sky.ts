import { BackSide, CubeCamera, HalfFloatType, LinearMipmapLinearFilter, Mesh, Scene, ShaderMaterial, SphereGeometry, WebGLCubeRenderTarget, type WebGLRenderer } from "three";

/** Draws a scene into a small cube map whose mipmaps stand for rougher and rougher surfaces. three's PMREMGenerator filters
 *  them more exactly, but its shader blocks the page for half a second while it compiles. */
export function reflectionsOf(renderer: WebGLRenderer, scene: Scene, size: number) {
  const target = new WebGLCubeRenderTarget(size, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }), clear = renderer.autoClear;
  renderer.autoClear = true;
  new CubeCamera(0.1, 50, target).update(renderer, scene);
  renderer.autoClear = clear;
  target.texture.isPMREMTexture = true;
  target.texture.mipmaps = Array.from({ length: Math.log2(size) }, (_, i) => ({ width: size >> i, height: size >> i })) as typeof target.texture.mipmaps; // only counted, down to 2 pixels
  return target;
}

const vertex = /* glsl */ `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const fragment = /* glsl */ `
  varying vec3 vDir;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
  float cloud(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1) * 0.28 + noise(p * 4.3) * 0.15 + noise(p * 8.7) * 0.07; }
  void main() {
    vec3 d = normalize(vDir);
    vec3 sky = mix(vec3(0.95, 1.0, 1.06), vec3(0.16, 0.36, 0.72), pow(clamp(d.y, 0.0, 1.0), 0.55));
    vec2 q = d.xz / (abs(d.y) + 0.22);
    sky = mix(sky, vec3(1.35), smoothstep(0.52, 0.76, cloud(q * 1.6 + 4.0)) * smoothstep(0.02, 0.25, d.y) * 0.85);
    vec3 ground = mix(vec3(0.5, 0.55, 0.6), vec3(0.12, 0.17, 0.26), smoothstep(0.0, 0.7, -d.y)) * (0.75 + 0.5 * cloud(q * 3.0));
    vec3 c = mix(ground, sky, smoothstep(-0.03, 0.03, d.y));
    float sun = max(dot(d, normalize(vec3(-0.5, 0.72, 0.62))), 0.0);
    c += vec3(1.0, 0.92, 0.8) * (pow(sun, 700.0) * 60.0 + pow(sun, 30.0) * 1.3);
    gl_FragColor = vec4(c, 1.0);
  }`;

/** The sky in which the aircraft is reflected: sun, clouds, a bright horizon and the ground. */
export function skylight(renderer: WebGLRenderer, size: number) {
  const scene = new Scene(), ball = new Mesh(new SphereGeometry(20, 32, 20), new ShaderMaterial({ side: BackSide, depthWrite: false, vertexShader: vertex, fragmentShader: fragment }));
  scene.add(ball);
  const target = reflectionsOf(renderer, scene, size);
  ball.geometry.dispose();
  ball.material.dispose();
  return target;
}
