import * as THREE from 'three';
import { generateStemAndLeavesParticles } from './StemAndLeaves';

function createRng(seed = 20260403) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates ~19,500 deterministic 3D text particles constructing a botanically
 * realistic Sacred Pink Lotus (Nelumbo nucifera) that reads unmistakably as a
 * lotus from directly above (top-down mandala silhouette), side-on, and 360°:
 * - Central golden-sage seed pod receptacle + golden-cream stamen collar
 * - 4 cleanly separated alternating whorls (8, 10, 12, 12 = 42 boat-shaped petals)
 *   built in true local petal space so every petal tapers to a sharp pointed tip
 *   with crisp V-notches between petals from above
 * - 8 outer green sepals, lotus stalk, and 2 peltate lotus pads peeking beneath
 */
export function generateFlowerParticles(languages, atlasEntries) {
  const rng = createRng(11722186);
  const particles = [];

  const langCount = languages.length;
  const pickLangEntry = (idx) => {
    const mapped = Math.floor((idx * 161.80339887 + (idx % 17) * 23) % langCount);
    return atlasEntries[mapped];
  };

  // Botanical shading with subtle inter-layer depth shadow at petal bases (v < 0.25)
  // so overlapping lotus tiers separate clearly from directly above
  const pickBotanicalLotusColor = (layerNorm, v, isRim, randVal) => {
    const c = new THREE.Color();
    const baseShadow = THREE.MathUtils.smoothstep(v, 0.0, 0.30); // deeper shade tucked inside cup
    const tipWarmth = Math.pow(v, 1.35);
    const jitter = (randVal - 0.5) * 0.035;

    let r = THREE.MathUtils.lerp(0.68, 0.94, baseShadow) + tipWarmth * 0.03;
    let g = THREE.MathUtils.lerp(0.28, 0.58, baseShadow) - tipWarmth * 0.06;
    let b = THREE.MathUtils.lerp(0.46, 0.72, baseShadow) - tipWarmth * 0.02;

    if (isRim) {
      r = Math.min(0.98, r + 0.05);
      g = Math.min(0.84, g + 0.14);
      b = Math.min(0.88, b + 0.11);
    }

    // Inner crown slightly brighter blush; outer tiers softly warmer rose
    const tierTint = (1.0 - layerNorm) * 0.06;
    c.setRGB(
      THREE.MathUtils.clamp(r + tierTint * 0.4 + jitter, 0.52, 0.98),
      THREE.MathUtils.clamp(g + tierTint + jitter, 0.26, 0.86),
      THREE.MathUtils.clamp(b + tierTint * 0.7 + jitter, 0.42, 0.90)
    );
    return c;
  };

  // 1. CENTRAL LOTUS SEED POD RECEPTACLE (~480 particles)
  const podCount = 480;
  for (let i = 0; i < podCount; i++) {
    const t = i / podCount;
    const angle = i * 2.3999632;
    const r = Math.sqrt(t) * 0.36;
    const yPod = 0.28 - Math.pow(1.0 - t, 1.8) * 0.04;

    const bloomPos = new THREE.Vector3(Math.cos(angle) * r, yPod, Math.sin(angle) * r);
    const budPos = new THREE.Vector3(Math.cos(angle) * r * 0.72, yPod + 0.08, Math.sin(angle) * r * 0.72);

    const tangent = new THREE.Vector3(-Math.sin(angle), 0.0, Math.cos(angle)).normalize();
    const bitangent = new THREE.Vector3(Math.cos(angle) * 0.2, 1.0, Math.sin(angle) * 0.2).normalize();

    const dimple = Math.sin(r * 26.0) * Math.cos(angle * 7.0);
    const c = new THREE.Color();
    if (dimple > 0.62 && t < 0.85) {
      c.setRGB(0.46, 0.68, 0.40);
    } else {
      c.setRGB(0.78 + rng() * 0.08, 0.86 + rng() * 0.06, 0.52 + rng() * 0.08);
    }

    particles.push({
      index: particles.length,
      budPos,
      bloomPos,
      tangent,
      bitangent,
      color: c,
      scale: 0.028 + rng() * 0.006,
      layerNorm: 0.0,
      formDelay: 0.02 + t * 0.12,
      role: 0.0
    });
  }

  // 2. GOLDEN-CREAM STAMEN COLLAR (~640 particles)
  const stamenCount = 640;
  for (let i = 0; i < stamenCount; i++) {
    const ring = i % 3;
    const angle = i * 2.3999632 + (rng() - 0.5) * 0.05;
    const h = 0.12 + rng() * 0.88;
    const r = 0.37 + ring * 0.042 + h * 0.13;
    const y = 0.12 + h * 0.34 + ring * 0.02;

    const bloomPos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
    const budPos = new THREE.Vector3(Math.cos(angle) * r * 0.72, y + 0.12, Math.sin(angle) * r * 0.72);
    const tangent = new THREE.Vector3(-Math.sin(angle), 0.0, Math.cos(angle)).normalize();
    const bitangent = new THREE.Vector3(Math.cos(angle) * 0.35, 0.94, Math.sin(angle) * 0.35).normalize();

    const c = new THREE.Color().setRGB(
      0.95 + h * 0.03,
      0.83 + h * 0.10,
      0.48 + h * 0.22
    );

    particles.push({
      index: particles.length,
      budPos,
      bloomPos,
      tangent,
      bitangent,
      color: c,
      scale: 0.026 + rng() * 0.006,
      layerNorm: 0.05,
      formDelay: 0.06 + h * 0.10,
      role: 0.0
    });
  }

  // 3. FOUR CLEANLY SEPARATED LOTUS PETAL WHORLS (8, 10, 12, 12 = 42 sculpted lotus petals)
  // Built in TRUE local petal space (NOT cylindrical wrap) so pointed petal tips and radial V-notches
  // form a crisp, unmistakable Sacred Lotus star-mandala when viewed from directly above!
  const lotusWhorls = [
    { petals: 8,  rows: 20, maxCols: 8,  len: 1.18, width: 0.56, rBase: 0.34, tiltBud: 0.14, tiltBloom: 0.48, tipInward: -0.18, yBase: 0.04 },
    { petals: 10, rows: 22, maxCols: 9,  len: 1.48, width: 0.66, rBase: 0.38, tiltBud: 0.22, tiltBloom: 0.76, tipInward: -0.08, yBase: -0.02 },
    { petals: 12, rows: 24, maxCols: 10, len: 1.78, width: 0.76, rBase: 0.42, tiltBud: 0.30, tiltBloom: 1.04, tipInward:  0.02, yBase: -0.08 },
    { petals: 12, rows: 25, maxCols: 10, len: 2.04, width: 0.84, rBase: 0.45, tiltBud: 0.38, tiltBloom: 1.28, tipInward:  0.10, yBase: -0.14 }
  ];

  for (let L = 0; L < lotusWhorls.length; L++) {
    const cfg = lotusWhorls[L];
    const layerNorm = L / (lotusWhorls.length - 1);
    const tierOffsetAngle = (L * Math.PI) / cfg.petals;

    for (let p = 0; p < cfg.petals; p++) {
      const angleJitter = (rng() - 0.5) * 0.025;
      const petalTheta = (p / cfg.petals) * Math.PI * 2 + tierOffsetAngle + angleJitter;
      const cosT = Math.cos(petalTheta);
      const sinT = Math.sin(petalTheta);
      const lenScale = 0.97 + rng() * 0.06;
      const tiltJitter = (rng() - 0.5) * 0.045;
      const petalTiltBloom = cfg.tiltBloom + tiltJitter;
      const petalTiltBud = cfg.tiltBud + tiltJitter * 0.4;

      for (let rIdx = 0; rIdx < cfg.rows; rIdx++) {
        const v = Math.min(1.0, Math.max(0.05, (rIdx + 0.5) / cfg.rows));
        // Classic lotus boat petal: smooth rounded belly at v~0.42, tapering to a sharp pointed tip at v=1.0
        const belly = Math.sin(Math.PI * Math.pow(v, 0.74));
        const pointedApex = Math.pow(1.0 - Math.max(0, v - 0.42) / 0.58, 0.78);
        const widthProfile = belly * (0.36 + 0.64 * pointedApex);

        const colsInRow = Math.max(1, Math.round(cfg.maxCols * Math.max(0.14, widthProfile)));

        // Keep words slightly smaller near narrow pointed tips so they stay INSIDE the petal boundary!
        const tipScaleClamp = THREE.MathUtils.lerp(1.0, 0.56, Math.pow(Math.max(0, v - 0.68) / 0.32, 1.1));

        for (let cIdx = 0; cIdx < colsInRow; cIdx++) {
          const isEdge = cIdx === 0 || cIdx === colsInRow - 1 || rIdx >= cfg.rows - 2;
          const stagger = colsInRow > 2 && (rIdx % 2 === 1) ? 0.5 / colsInRow : 0.0;
          const uRaw = colsInRow === 1
            ? 0.0
            : -0.92 + ((cIdx + stagger * 0.6) / (colsInRow - 1)) * 1.84;
          const u = THREE.MathUtils.clamp(uRaw + (rng() - 0.5) * 0.03, -0.96, 0.96);

          const localW = u * cfg.width * 0.50 * widthProfile;

          const evalPlanarPetal = (tiltAngle, radialScale, tipCurlScale) => {
            // Deep boat/spoon cupping lifts the petal margins upward & inward
            const cupLift = (1.0 - u * u) * 0.20 * Math.sin(Math.PI * Math.pow(v, 0.85));
            const marginCurl = (u * u) * 0.14 * Math.sin(Math.PI * v);
            const pitch = tiltAngle * (0.68 + 0.36 * Math.sin(v * Math.PI * 0.5)) +
                          Math.pow(v, 2.0) * cfg.tipInward * tipCurlScale;
            const arcDist = v * cfg.len * lenScale * radialScale;

            const localR = cfg.rBase + Math.sin(pitch) * arcDist - cupLift * 0.35;
            const localY = cfg.yBase + Math.cos(pitch) * arcDist + marginCurl;

            return {
              pos: new THREE.Vector3(
                cosT * localR - sinT * localW,
                localY,
                sinT * localR + cosT * localW
              ),
              pitch
            };
          };

          const bud = evalPlanarPetal(petalTiltBud, 0.82, 0.45);
          const bloom = evalPlanarPetal(petalTiltBloom, 1.0, 1.0);

          const tangent = new THREE.Vector3(-sinT, 0.0, cosT).normalize();
          const bitangent = new THREE.Vector3(
            cosT * Math.sin(bloom.pitch),
            Math.cos(bloom.pitch),
            sinT * Math.sin(bloom.pitch)
          ).normalize();

          const color = pickBotanicalLotusColor(layerNorm, v, isEdge, rng());

          particles.push({
            index: particles.length,
            budPos: bud.pos,
            bloomPos: bloom.pos,
            tangent,
            bitangent,
            color,
            scale: (0.042 + rng() * 0.008) * tipScaleClamp * (0.94 + layerNorm * 0.12),
            layerNorm,
            formDelay: 0.14 + layerNorm * 0.50 + v * 0.16,
            role: 0.0
          });
        }
      }
    }
  }

  // 4. OUTER SEPALS, LOTUS STALK, AND PELTATE LOTUS PADS (~3,300 particles)
  const stemParticles = generateStemAndLeavesParticles(rng, particles.length, {
    sepals: 680,
    stem: 1250,
    leaves: 1350
  });
  for (let i = 0; i < stemParticles.length; i++) {
    particles.push(stemParticles[i]);
  }

  // 5. SUBTLE AMBIENT FLOATING MULTILINGUAL WORDS (~550 particles)
  const ambientCount = 550;
  for (let i = 0; i < ambientCount; i++) {
    const theta = rng() * Math.PI * 2;
    const radius = 2.4 + Math.pow(rng(), 0.72) * 3.4;
    const y = -2.2 + rng() * 4.2;
    const pos = new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius);

    const c = new THREE.Color();
    const roll = rng();
    if (roll > 0.84) {
      c.setRGB(0.95, 0.84, 0.90);
    } else if (roll > 0.72) {
      c.setRGB(0.42, 0.78, 0.56);
    } else {
      c.setRGB(0.92, 0.56 + rng() * 0.18, 0.72 + rng() * 0.14);
    }

    particles.push({
      index: particles.length,
      budPos: pos.clone(),
      bloomPos: pos,
      tangent: new THREE.Vector3(1, 0, 0),
      bitangent: new THREE.Vector3(0, 1, 0),
      color: c,
      scale: 0.044 + rng() * 0.020,
      layerNorm: 1.0,
      formDelay: 0.5 + rng() * 0.45,
      role: 2.0
    });
  }

  // Pack InstancedBufferGeometry attributes
  const count = particles.length;
  const scatterPositions = new Float32Array(count * 3);
  const budPositions = new Float32Array(count * 3);
  const bloomPositions = new Float32Array(count * 3);
  const tangents = new Float32Array(count * 3);
  const bitangents = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const uvRects = new Float32Array(count * 4);
  const metas = new Float32Array(count * 4);
  const reveals = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const p = particles[i];
    const atlasEntry = pickLangEntry(i);

    const sx = (rng() * 2 - 1) * 7.8;
    const sy = (rng() * 2 - 1) * 4.4;
    const sz = (rng() * 2 - 1) * 5.2;

    const i3 = i * 3;
    const i4 = i * 4;

    scatterPositions[i3] = sx;
    scatterPositions[i3 + 1] = sy;
    scatterPositions[i3 + 2] = sz;

    budPositions[i3] = p.budPos.x;
    budPositions[i3 + 1] = p.budPos.y;
    budPositions[i3 + 2] = p.budPos.z;

    bloomPositions[i3] = p.bloomPos.x;
    bloomPositions[i3 + 1] = p.bloomPos.y;
    bloomPositions[i3 + 2] = p.bloomPos.z;

    tangents[i3] = p.tangent.x;
    tangents[i3 + 1] = p.tangent.y;
    tangents[i3 + 2] = p.tangent.z;

    bitangents[i3] = p.bitangent.x;
    bitangents[i3 + 1] = p.bitangent.y;
    bitangents[i3 + 2] = p.bitangent.z;

    colors[i3] = p.color.r;
    colors[i3 + 1] = p.color.g;
    colors[i3 + 2] = p.color.b;

    uvRects[i4] = atlasEntry.u0;
    uvRects[i4 + 1] = atlasEntry.v0;
    uvRects[i4 + 2] = atlasEntry.uW;
    uvRects[i4 + 3] = atlasEntry.vH;

    metas[i4] = atlasEntry.page;
    metas[i4 + 1] = atlasEntry.aspect;
    metas[i4 + 2] = p.scale;
    metas[i4 + 3] = rng();

    reveals[i4] = rng() * 0.92;
    reveals[i4 + 1] = p.formDelay;
    reveals[i4 + 2] = p.layerNorm;
    reveals[i4 + 3] = p.role;
  }

  return {
    count,
    attributes: {
      aScatterPos: scatterPositions,
      aBudPos: budPositions,
      aBloomPos: bloomPositions,
      aTangent: tangents,
      aBitangent: bitangents,
      aColor: colors,
      aUvRect: uvRects,
      aMeta: metas,
      aReveal: reveals
    }
  };
}
