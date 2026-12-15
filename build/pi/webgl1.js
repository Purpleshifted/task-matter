// Engine bindings used by the original room scene, mesher and material code.
const {
  Scene: kn, BoxGeometry: Hn, MeshStandardMaterial: ai, BackSide: be,
  PointLight: bs, Mesh: ee, InstancedMesh: ps, Object3D: Se,
  MeshLambertMaterial: vs, BufferGeometry: ke, Float32BufferAttribute: he,
  MeshPhysicalMaterial: oi, Color: Ct, Vector3: G, Vector2: Ot,
  InstancedBufferGeometry: zi, InstancedBufferAttribute: An,
  CanvasTexture: gs, ShaderMaterial: Je, MeshBasicMaterial: Tr,
  PerspectiveCamera: Ce, Group: Sn, Plane: en, DirectionalLight: ci,
  AmbientLight: Es, PlaneGeometry: ri, WebGLRenderTarget: Ne,
  OrthographicCamera: li, MathUtils: pi,
  UnsignedByteType: TMByteType, ACESFilmicToneMapping: As,
  SRGBColorSpace: Re, DoubleSide: Fe,
} = THREE;

// r160 supports WebGL 1, but its transmission sampling uses GLSL ES 3
// texture functions. Sample the same refraction buffer with ordinary taps.
function installTransmissionSampling(engine) {
  const chunks = engine.ShaderChunk;
  const source = chunks.transmission_pars_fragment;
  // VC4 can run the physical lighting model but lacks screen derivatives.
  // Only the specular anti-aliasing term needs the normal derivatives here.
  const physical = chunks.lights_physical_fragment;
  const startRoughness = physical.indexOf('vec3 dxy = max(');
  const endRoughness = physical.indexOf('material.roughness = max(');
  if (startRoughness >= 0 && endRoughness > startRoughness && !physical.includes('TM_GEOMETRY_ROUGHNESS')) {
    chunks.lights_physical_fragment = physical.slice(0,startRoughness) + `
      // TM_GEOMETRY_ROUGHNESS
      #ifdef GL_OES_standard_derivatives
        ${physical.slice(startRoughness,endRoughness)}
      #else
        float geometryRoughness = 0.0;
      #endif
    ` + physical.slice(endRoughness);
  }
  const start = source.indexOf('float w0(');
  if (start < 0) return;
  const end = source.indexOf('vec3 getVolumeTransmissionRay(', start);
  chunks.transmission_pars_fragment = source.slice(0, start) + `
    vec4 textureBicubic(sampler2D refractionMap, vec2 uv, float lod) {
      float radius = clamp(exp2(lod) - 1.0, 0.0, 32.0);
      vec2 offset = vec2(radius) / max(transmissionSamplerSize, vec2(1.0));
      return 0.4 * texture2D(refractionMap, uv)
        + 0.15 * (texture2D(refractionMap, uv + vec2(offset.x, 0.0))
          + texture2D(refractionMap, uv - vec2(offset.x, 0.0))
          + texture2D(refractionMap, uv + vec2(0.0, offset.y))
          + texture2D(refractionMap, uv - vec2(0.0, offset.y)));
    }
  ` + source.slice(end).replace('isinf( attenuationDistance )', 'attenuationDistance > 1.0e19');
}

window.TMCreateWebGLRenderer = function createWebGLRenderer(engine, options = {}) {
  const { canvas = document.createElement('canvas'), ...settings } = options;
  const context = canvas.getContext('webgl', settings);
  if (!context) throw new Error('WebGL 1 context unavailable');
  installTransmissionSampling(engine);
  // (main, 2026-12-15) Flat shading builds its normals with dFdx/dFdy, which do not compile where the driver lacks
  // OES_standard_derivatives (the VC4 may; build/tests/webgl1.html?device&no-derivatives). There, faceted materials
  // (the old crystal inside) are drawn smooth instead of failing the whole frame.
  if (!context.getExtension('OES_standard_derivatives') && !engine.Material.prototype.tmNoFlat) {
    Object.defineProperty(engine.Material.prototype, 'flatShading', { configurable: true, get() { return false; }, set() {} });
    engine.Material.prototype.tmNoFlat = true;
  }
  return new engine.WebGLRenderer({ ...settings, canvas, context });
};

function tmUseDirectRendering(gl) {
  const query = new URLSearchParams(location.search);
  if (query.get('compat') === '1') return true;
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  return !!debug && /\bVC4\b/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
}

window.TMRoomEnvironment = function createRoomEnvironment(engine, renderer, RoomEnvironment) {
  const gl = renderer.getContext();
  // The Pi's VC4 accepts the room-light shaders and then draws nothing at all (checked on Hesse's Pi 2026-12-16: background only,
  // tasks back once the environment was off). It gets no environment, as in jinpark's build.
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  if (/\bVC4\b/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))) {
    window.TM_ENV_FAKE = [0.9, 0.9];
    return null;
  }
  const half = !!(gl.getExtension('EXT_color_buffer_half_float') &&
      gl.getExtension('OES_texture_half_float_linear'));
  const room = new RoomEnvironment();
  const pmrem = new engine.PMREMGenerator(renderer);
  // No half-float targets (VC4): build the room light in 8-bit targets (1009 = UnsignedByteType). Bright spots clip at 1,
  // but the materials keep their reflections and colour instead of going dark without an environment.
  if (!half) pmrem.tmType = 1009;
  try {
    return pmrem.fromScene(room, .04);
  } finally {
    room.dispose();
    pmrem.dispose();
  }
};

// Without an environment (VC4) the lab materials lose the room's light and go dark and over-saturated. The physical shader
// already has the indirect-light terms; this fills them with one even room colour (diffuse d, reflections s), which costs no
// texture and no extra function. Tuned on the 20 example tasks against the lab picture. window.TM_FAKE = [d, s] overrides it
// for tuning; the VC4 self-check on /play sets window.TM_FAKE_OFF at step 1 and the materials compile again without it.
window.TMFakeEnv = function fakeEnv(key) {
  const v = window.TM_FAKE || window.TM_ENV_FAKE;
  if (!v || window.TM_FAKE_OFF) return '';
  const d = (+v[0]).toFixed(3), s = (+v[1]).toFixed(3);
  if (key) return '-fe' + d + ',' + s;
  return `iblIrradiance += PI * vec3(${d});
#if defined( RE_IndirectSpecular )
radiance += vec3(${s});
#ifdef USE_CLEARCOAT
clearcoatRadiance += vec3(${s});
#endif
#endif
`;
};
