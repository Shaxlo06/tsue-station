import { DepthTexture, FloatType, HalfFloatType, LinearFilter, Matrix4, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type PerspectiveCamera, type WebGLRenderer } from "three";

const vertexShader = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const depthTools = /* glsl */ `
  uniform sampler2D uDepth; uniform mat4 uBack; uniform vec2 uTexel; varying vec2 vUv;
  vec3 spotAt(vec2 uv) { vec4 p = uBack * vec4(vec3(uv, texture2D(uDepth, uv).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`;

/** The last steps of a frame: contact shadows, focus of the lens, a little glow and the look of the film. */
export class Finish {
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly sheet = new Mesh(new PlaneGeometry(2, 2));
  private readonly picture: WebGLRenderTarget;
  private readonly contact = new WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: LinearFilter });
  private readonly soft = [0, 1].map(() => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter }));
  readonly settings = { radius: 1, contact: 1.05, focus: 10, blur: 0, sky: 1, glow: 0.05 };
  private readonly size = new Vector2();
  private readonly shade = new ShaderMaterial({ vertexShader, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uDepth: { value: null }, uBack: { value: new Matrix4() }, uTexel: { value: new Vector2() }, uRadius: { value: 1 }, uScale: { value: 1 } }, fragmentShader: /* glsl */ `${depthTools}
    uniform float uRadius; uniform float uScale;
    void main() {
      float d = texture2D(uDepth, vUv).r; if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; }
      vec3 p = spotAt(vUv);
      vec3 r = spotAt(vUv + vec2(uTexel.x, 0.0)) - p, l = p - spotAt(vUv - vec2(uTexel.x, 0.0)), u = spotAt(vUv + vec2(0.0, uTexel.y)) - p, b = p - spotAt(vUv - vec2(0.0, uTexel.y));
      vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b));
      float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, dark = 0.0;
      float reach = min(uRadius * uScale / -p.z, 0.16);
      for (int i = 0; i < 14; i++) {
        float f = (float(i) + 0.5) / 14.0, a = turn + float(i) * 2.39996; vec2 at = vUv + vec2(cos(a), sin(a) ) * vec2(uTexel.x / uTexel.y, 1.0) * reach * f;
        vec3 v = spotAt(at) - p; float far = length(v);
        dark += max(0.0, dot(n, v) / (far + 1e-4) - 0.12) * smoothstep(uRadius * 1.6, uRadius * 0.2, far);
      }
      gl_FragColor = vec4(vec3(clamp(1.0 - dark / 14.0 * 2.5, 0.0, 1.0)), 1.0);
    }` });
  private readonly blur = new ShaderMaterial({ vertexShader, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uMap: { value: null }, uStep: { value: new Vector2() } }, fragmentShader: /* glsl */ `
    uniform sampler2D uMap; uniform vec2 uStep; varying vec2 vUv;
    void main() { vec3 c = min(texture2D(uMap, vUv).rgb, 8.0) * 0.2; float w = 0.2; for (int i = 1; i < 6; i++) { float k = exp(-float(i * i) * 0.09) * 0.2; c += (min(texture2D(uMap, vUv + uStep * float(i)).rgb, 8.0) + min(texture2D(uMap, vUv - uStep * float(i)).rgb, 8.0)) * k; w += k * 2.0; } gl_FragColor = vec4(c / w, 1.0); }` });
  private readonly last = new ShaderMaterial({ vertexShader, depthTest: false, depthWrite: false, uniforms: { uMap: { value: null }, uContact: { value: null }, uSoft: { value: null }, uDepth: { value: null }, uBack: { value: new Matrix4() }, uTexel: { value: new Vector2() }, uSmall: { value: new Vector2() }, uFocus: { value: 10 }, uBlur: { value: 0 }, uSky: { value: 1 }, uGlow: { value: 0.05 }, uAmount: { value: 1 } }, fragmentShader: /* glsl */ `${depthTools}
    uniform sampler2D uMap; uniform sampler2D uContact; uniform sampler2D uSoft; uniform vec2 uSmall; uniform float uFocus; uniform float uBlur; uniform float uSky; uniform float uGlow; uniform float uAmount;
    void main() {
      float d = texture2D(uDepth, vUv).r, z = -spotAt(vUv).z, sky = step(0.99999, d); vec3 c = texture2D(uMap, vUv).rgb;
      if (uAmount > 0.0 && sky < 0.5) {
        float s = 0.0, w = 0.0; for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) { vec2 at = vUv + (vec2(x, y) + 0.5) * uSmall; float k = 1.0 / (0.02 + abs(-spotAt(at).z - z) / z); s += texture2D(uContact, at).r * k; w += k; }
        float dark = 1.0 - (1.0 - s / w) * uAmount * smoothstep(900.0, 250.0, z); c *= mix(vec3(dark), vec3(1.0), c * 0.35 * dark);
      }
      vec3 soft = texture2D(uSoft, vUv).rgb;
      float out_ = clamp((abs(z - uFocus) - uFocus * 0.34) / max(z, 0.1), 0.0, 1.0) * uBlur;
      if (out_ > 0.01) { vec3 g = c; float w = 1.0; for (int i = 0; i < 10; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 10.0) * out_ * 9.0; g += texture2D(uMap, vUv + vec2(cos(a), sin(a)) * r * uTexel).rgb; w += 1.0; } c = mix(g / w, soft, smoothstep(0.45, 1.0, out_) * 0.8); }
      c = mix(c, soft, uGlow);
      vec2 e = vUv - 0.5; c *= 1.0 - dot(e, e) * 0.28;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), gl_FragColor.rgb, 0.97);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * gl_FragColor.rgb * (3.0 - 2.0 * gl_FragColor.rgb), 0.18);
      #include <colorspace_fragment>
      gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
      float a = mix(1.0, uSky, sky); gl_FragColor = vec4(gl_FragColor.rgb * a, a);
    }` });

  constructor(samples: number) {
    this.picture = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples, minFilter: LinearFilter, magFilter: LinearFilter });
    const depth = new DepthTexture(1, 1, FloatType); depth.minFilter = depth.magFilter = NearestFilter; this.picture.depthTexture = depth;
    this.sheet.frustumCulled = false; this.scene.add(this.sheet);
  }
  private pass(r: WebGLRenderer, m: ShaderMaterial, to: WebGLRenderTarget | null) { this.sheet.material = m; r.setRenderTarget(to); r.render(this.scene, this.camera); }
  render(r: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
    const { settings: s, picture, contact, soft, shade, blur, last } = this, { x: w, y: h } = r.getDrawingBufferSize(this.size);
    if (picture.width !== w || picture.height !== h) { picture.setSize(w, h); contact.setSize(w >> 1, h >> 1); for (const t of soft) t.setSize(w >> 2, h >> 2); }
    r.setRenderTarget(picture); r.clear(); r.render(scene, camera);
    const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (s.contact > 0) {
      const u = shade.uniforms; u.uDepth.value = picture.depthTexture; u.uBack.value.copy(camera.projectionMatrixInverse); u.uTexel.value.set(1 / w, 1 / h); u.uRadius.value = s.radius; u.uScale.value = camera.projectionMatrix.elements[5] * 0.5;
      this.pass(r, shade, contact);
    }
    blur.uniforms.uMap.value = picture.texture; blur.uniforms.uStep.value.set(4 / w, 0); this.pass(r, blur, soft[0]);
    blur.uniforms.uMap.value = soft[0].texture; blur.uniforms.uStep.value.set(0, 4 / h); this.pass(r, blur, soft[1]);
    const u = last.uniforms;
    u.uMap.value = picture.texture; u.uContact.value = contact.texture; u.uSoft.value = soft[1].texture; u.uDepth.value = picture.depthTexture; u.uBack.value.copy(camera.projectionMatrixInverse); u.uTexel.value.set(1 / w, 1 / h); u.uSmall.value.set(2 / w, 2 / h);
    u.uFocus.value = s.focus; u.uBlur.value = s.blur; u.uSky.value = s.sky; u.uGlow.value = s.glow; u.uAmount.value = s.contact;
    this.pass(r, last, null);
    r.shadowMap.autoUpdate = auto;
  }
  dispose() { this.picture.depthTexture?.dispose(); this.picture.dispose(); this.contact.dispose(); for (const t of this.soft) t.dispose(); for (const m of [this.shade, this.blur, this.last]) m.dispose(); this.sheet.geometry.dispose(); }
}
