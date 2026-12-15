export const wordVertexShader = /* glsl */ `
  attribute vec3 aScatterPos;
  attribute vec3 aBudPos;
  attribute vec3 aBloomPos;
  attribute vec3 aTangent;
  attribute vec3 aBitangent;
  attribute vec3 aColor;
  attribute vec4 aUvRect;
  attribute vec4 aMeta;   // x: atlasPage, y: aspect, z: scale, w: phase
  attribute vec4 aReveal; // x: appearOrder, y: formDelay, z: layerNorm, w: role (0=flower, 1=stem/leaf, 2=ambient)

  uniform float uTime;
  uniform float uCountProgress;
  uniform float uFormation;
  uniform float uStemGrowth;
  uniform float uBloom;
  uniform float uBillboardMix;
  uniform float uCoreGlowBoost;
  uniform vec3 uCamRight;
  uniform vec3 uCamUp;

  varying vec2 vUv;
  varying vec4 vUvRect;
  varying float vAtlasPage;
  varying vec3 vColor;
  varying float vAlpha;
  varying vec3 vViewPos;

  mat2 rot2(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

  float easeInOutCubic(float t) {
    t = clamp(t, 0.0, 1.0);
    return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;
  }

  void main() {
    float appearOrder = aReveal.x;
    float formDelay   = aReveal.y;
    float layerNorm   = aReveal.z;
    float role        = aReveal.w;

    float appearAlpha = smoothstep(appearOrder - 0.08, appearOrder + 0.04, uCountProgress);

    // Outer petals open slightly ahead of inner chalice petals
    float layerBloomDelay = (1.0 - layerNorm) * 0.28;
    float localBloom = easeInOutCubic((uBloom - layerBloomDelay) / max(0.001, 1.0 - layerBloomDelay));
    vec3 assembledPos = mix(aBudPos, aBloomPos, localBloom);

    float localForm = easeInOutCubic((uFormation - formDelay * 0.48) / max(0.001, 1.0 - formDelay * 0.48));

    float swirlEnvelope = sin(localForm * 3.14159265);
    float swirlAngle = swirlEnvelope * (1.1 + aMeta.w * 0.65) * (1.0 - role * 0.35);

    float scatterDriftX = sin(uTime * 0.55 + aMeta.w * 6.2831) * 1.15 * (1.0 - localForm);
    float scatterDriftY = cos(uTime * 0.42 + aMeta.w * 4.17) * 0.28 * (1.0 - localForm);
    vec3 scattered = aScatterPos + vec3(scatterDriftX, scatterDriftY, 0.0);

    vec3 worldCenter = mix(scattered, assembledPos, localForm);
    worldCenter.xz = rot2(swirlAngle) * worldCenter.xz;

    // Gentle living breathing & sway
    float breath = sin(uTime * 1.1 + aMeta.w * 6.2831 + worldCenter.y * 0.8);
    if (role < 0.5) {
      float radialLen = length(worldCenter.xz);
      vec2 radialDir = radialLen > 0.001 ? worldCenter.xz / radialLen : vec2(0.0);
      worldCenter.xz += radialDir * breath * 0.012 * localForm * (0.2 + layerNorm);
      worldCenter.y  += cos(uTime * 0.9 + aMeta.w * 5.0) * 0.008 * localForm * (0.2 + layerNorm);
    } else if (role < 1.5) {
      float stemFlex = clamp((-worldCenter.y) / 3.5, 0.0, 1.0);
      worldCenter.x += sin(uTime * 0.95 + worldCenter.y * 0.7) * 0.020 * stemFlex * localForm;
      worldCenter.z += cos(uTime * 0.82 + worldCenter.y * 0.5) * 0.014 * stemFlex * localForm;
    } else {
      float orbit = uTime * (0.07 + aMeta.w * 0.05);
      worldCenter.xz = rot2(orbit) * worldCenter.xz;
      worldCenter.y += sin(uTime * 0.65 + aMeta.w * 12.0) * 0.20;
    }

    float stemAlpha = 1.0;
    if (role > 0.5 && role < 1.5) {
      float normDepth = clamp((-aBloomPos.y) / 3.7, 0.0, 1.0);
      stemAlpha = smoothstep(normDepth - 0.14, normDepth + 0.04, uStemGrowth);
    }

    // Smooth camera-facing & petal-tangent hybrid so words stay legible from all 360° angles
    vec3 toCam = normalize(cameraPosition - worldCenter);
    float billMix = (role > 1.5) ? 0.95 : mix(1.0, uBillboardMix, localForm);

    vec3 surfRight = normalize(aTangent);
    vec3 surfUp    = normalize(aBitangent);

    if (dot(surfRight, uCamRight) < 0.0) {
      surfRight = -surfRight;
    }

    vec3 rightDir = normalize(mix(surfRight, uCamRight, billMix));
    vec3 rawUp    = normalize(mix(surfUp, uCamUp, billMix));
    vec3 upDir    = normalize(rawUp - rightDir * dot(rawUp, rightDir));

    // Stabilize oblique edge-on quads so petals remain sharp and full from every direction
    vec3 quadNorm = cross(rightDir, upDir);
    float facing = abs(dot(quadNorm, toCam));
    vec3 safeCamUp = normalize(uCamUp - rightDir * dot(uCamUp, rightDir));
    upDir = normalize(mix(safeCamUp, upDir, smoothstep(0.22, 0.62, facing)));

    float scatterScaleBoost = mix(1.65, 1.0, localForm);
    // Keep words large, solid, and clean at both wide view and close-up zoom
    float camDist = length(cameraPosition - worldCenter);
    float zoomScale = mix(1.04, 1.12, smoothstep(1.2, 5.2, camDist));
    float h = aMeta.z * scatterScaleBoost * mix(1.0, zoomScale, localForm);
    float w = h * aMeta.y;

    vec3 vertexWorld = worldCenter
      + rightDir * (position.x * w)
      + upDir    * (position.y * h);

    vec4 mvPos = viewMatrix * vec4(vertexWorld, 1.0);
    gl_Position = projectionMatrix * mvPos;

    vViewPos = mvPos.xyz;
    vUvRect = aUvRect;
    vUv = vec2(
      aUvRect.x + (position.x + 0.5) * aUvRect.z,
      aUvRect.y + (position.y + 0.5) * aUvRect.w
    );
    vAtlasPage = aMeta.x;

    float distCenter = length(worldCenter.xy);
    float centerGlow = exp(-distCenter * distCenter * 0.95) * uCoreGlowBoost * (1.0 - role * 0.5);
    vColor = aColor * (1.0 + centerGlow * 0.18) + vec3(0.08, 0.02, 0.04) * centerGlow;

    float baseAlpha = (role > 1.5) ? 0.62 : 0.94;
    vAlpha = baseAlpha * appearAlpha * stemAlpha;
  }
`;

export const wordFragmentShader = /* glsl */ `
  uniform sampler2D uAtlas0;
  uniform sampler2D uAtlas1;
  uniform sampler2D uAtlas2;
  uniform sampler2D uAtlas3;
  uniform sampler2D uAtlas4;
  uniform sampler2D uAtlas5;

  uniform float uDofStrength;
  uniform float uFocusDist;
  uniform float uFocusBand;
  uniform float uFocusFalloff;

  varying vec2 vUv;
  varying vec4 vUvRect;
  varying float vAtlasPage;
  varying vec3 vColor;
  varying float vAlpha;
  varying vec3 vViewPos;

  vec4 sampleAtlas(vec2 uv) {
    vec2 pad = vec2(0.0005, 0.0005);
    vec2 clamped = clamp(uv, vUvRect.xy + pad, vUvRect.xy + vUvRect.zw - pad);
    if (vAtlasPage < 0.5) return texture2D(uAtlas0, clamped);
    if (vAtlasPage < 1.5) return texture2D(uAtlas1, clamped);
    if (vAtlasPage < 2.5) return texture2D(uAtlas2, clamped);
    if (vAtlasPage < 3.5) return texture2D(uAtlas3, clamped);
    if (vAtlasPage < 4.5) return texture2D(uAtlas4, clamped);
    return texture2D(uAtlas5, clamped);
  }

  void main() {
    if (vAlpha < 0.05) discard;

    float viewDist = -vViewPos.z;
    float distFromFocus = abs(viewDist - uFocusDist);
    float coc = clamp((distFromFocus - uFocusBand) / max(0.1, uFocusFalloff), 0.0, 1.0) * uDofStrength;

    float alphaSample = 0.0;

    if (coc < 0.05) {
      float raw = sampleAtlas(vUv).a;
      // Clean, legible typography without harsh crunch or blurry halos
      alphaSample = smoothstep(0.08, 0.76, raw);
    } else {
      vec2 radius = vec2(vUvRect.z * 0.036, vUvRect.w * 0.11) * coc;
      float acc = sampleAtlas(vUv).a * 0.22;
      acc += sampleAtlas(vUv + vec2( 1.0,  0.0) * radius).a * 0.13;
      acc += sampleAtlas(vUv + vec2(-1.0,  0.0) * radius).a * 0.13;
      acc += sampleAtlas(vUv + vec2( 0.5,  0.866) * radius).a * 0.13;
      acc += sampleAtlas(vUv + vec2(-0.5,  0.866) * radius).a * 0.13;
      acc += sampleAtlas(vUv + vec2( 0.5, -0.866) * radius).a * 0.13;
      acc += sampleAtlas(vUv + vec2(-0.5, -0.866) * radius).a * 0.13;
      alphaSample = acc;
    }

    float dofFade = 1.0 - coc * 0.35;
    float finalAlpha = alphaSample * vAlpha * dofFade;

    // Clean Z-buffer occlusion so rear words never bleed through foreground text
    if (finalAlpha < 0.22) discard;

    gl_FragColor = vec4(vColor, finalAlpha);
  }
`;
