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
    window.TM_ENV_FAKE = true;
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
// already has the indirect-light terms; this fills them with the lab's room light reduced to nine numbers (second-order
// spherical harmonics of three's RoomEnvironment as the lab builds it: point light 900, light panels; fitted by ray casting
// the room from its centre). Bright above and in front, dark below, as in the lab, so the blob keeps its shading and the
// rims do not glow the way one even colour made them (Hesse 2026-12-16: "too bright"). No texture, no extra function:
// one macro of plain arithmetic. window.TM_FAKE = [d, s] still swaps in one even colour for tuning; window.TM_FAKE_SH = k
// scales the room light (default .95, the lab's scene.environmentIntensity). The VC4 self-check on /play sets
// window.TM_FAKE_OFF at step 1 and the materials compile again without it.
// irradiance: the whole room; reflections: the walls alone (nine numbers) plus the six light panels as soft spots (not in the
// clear coat, to keep the shader small for VC4), because
// nine numbers smear the small bright panels into a milky glow over the whole blob
const TM_ROOM_SH = [3.7448, 1.7093, 1.5931, 0.2655, 0.2065, 1.0445, 1.2124, -0.3466, -0.6072];
const TM_WALL_SH = [1.7548, 0.1956, -0.0404, 0.0996, 0.0575, -0.0731, -0.248, 0.0406, -0.6143];
// direction from the room's centre, solid angle, brightness
const TM_PANELS = [[-0.764, 0.515, 0.389, 0.0119, 50], [-0.695, 0.626, -0.354, 0.0091, 50], [0.859, 0.501, -0.106, 0.0788, 17],
  [-0.030, 0.348, 0.937, 0.0936, 43], [0.213, 0.525, -0.824, 0.0186, 20], [0, 1, 0, 0.0037, 100]];
// window.TM_FAKE_LEVEL, set by the VC4 self-check on /play when a level draws nothing (Hesse's Pi 2026-12-16 drew level 0
// blank on the home screen): 0 room light with the panels as spots, 1 room light in nine numbers only, 2 one even colour
// (PR 57, drew on that Pi), 3 none.
window.TMFakeEnv = function fakeEnv(key) {
  const lv = window.TM_FAKE_OFF ? 3 : Math.max(0, Math.min(3, +window.TM_FAKE_LEVEL || 0));
  if (!window.TM_ENV_FAKE || lv >= 3) return '';
  const v = lv === 2 ? [0.9, 0.9] : window.TM_FAKE;
  if (v) {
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
  }
  const k = +(window.TM_FAKE_SH || .95), f = x => (+x).toFixed(4);
  if (key) return (lv ? '-sh1-' : '-sh3-') + k.toFixed(3);
  const sh = (name, C) => {
    const c = C.map(x => f(x * k));
    // basis order: 1, y, z, x, xy, yz, 3z^2-1, xz, x^2-y^2 (world directions); g1, g2 soften the first and second bands
    return `#define ${name}(d,g1,g2) max(0.0, ${c[0]}*0.282095 + (g1)*0.488603*(${c[1]}*(d).y + ${c[2]}*(d).z + ${c[3]}*(d).x) + (g2)*(1.092548*(${c[4]}*(d).x*(d).y + ${c[5]}*(d).y*(d).z + ${c[7]}*(d).x*(d).z) + ${c[6]}*0.315392*(3.0*(d).z*(d).z - 1.0) + ${c[8]}*0.546274*((d).x*(d).x - (d).y*(d).y)))\n`;
  };
  // a panel seen in a reflection blurred by roughness: a soft spot whose total light stays the same
  const spots = (d, r) => TM_PANELS.map(([x, y, z, om, e]) =>
    `${f(e * om * k / (2 * Math.PI))}/(${f(om / (2 * Math.PI))}+2.0*pow4(${r}))*exp((dot(${d},vec3(${f(x)},${f(y)},${f(z)}))-1.0)/(${f(om / (2 * Math.PI))}+2.0*pow4(${r})))`).join('+');
  if (lv === 1) return sh('TM_SHR', TM_ROOM_SH) + `vec3 tmN = inverseTransformDirection( geometryNormal, viewMatrix );
iblIrradiance += vec3( PI * TM_SHR( tmN, 0.6667, 0.25 ) );
#if defined( RE_IndirectSpecular )
vec3 tmR = inverseTransformDirection( normalize( mix( reflect( - geometryViewDir, geometryNormal ), geometryNormal, pow4( material.roughness ) ) ), viewMatrix );
radiance += vec3( TM_SHR( tmR, mix( 1.0, 0.6667, material.roughness ), mix( 1.0, 0.25, material.roughness ) ) );
#endif
`;
  return sh('TM_SHR', TM_ROOM_SH) + sh('TM_SHW', TM_WALL_SH) + `vec3 tmN = inverseTransformDirection( geometryNormal, viewMatrix );
iblIrradiance += vec3( PI * TM_SHR( tmN, 0.6667, 0.25 ) );
#if defined( RE_IndirectSpecular )
vec3 tmR = inverseTransformDirection( normalize( mix( reflect( - geometryViewDir, geometryNormal ), geometryNormal, pow4( material.roughness ) ) ), viewMatrix );
radiance += vec3( TM_SHW( tmR, mix( 1.0, 0.6667, material.roughness ), mix( 1.0, 0.25, material.roughness ) ) + ${spots('tmR', 'material.roughness')} );
#ifdef USE_CLEARCOAT
vec3 tmC = inverseTransformDirection( reflect( - geometryViewDir, geometryClearcoatNormal ), viewMatrix );
clearcoatRadiance += vec3( TM_SHW( tmC, mix( 1.0, 0.6667, material.clearcoatRoughness ), mix( 1.0, 0.25, material.clearcoatRoughness ) ) );
#endif
#endif
`;
};
