import * as THREE from 'three';

/**
 * Generates deterministic 3D text particle coordinates for botanically accurate
 * lotus anatomy underneath the bloom:
 * - 8 transitional green-blush outer sepals cradling the lotus base
 * - Slender, gently curved lotus stalk (peduncle)
 * - 2 authentic center-attached (peltate) orbicular cupped lotus leaves with radiating veins
 */
export function generateStemAndLeavesParticles(rng, startIndex, counts = {}) {
  const sepalCount = counts.sepals ?? 750;
  const stemCount = counts.stem ?? 1350;
  const leafCount = counts.leaves ?? 1400;

  const particles = [];

  const pickSageGreen = (veinOrEdge, randVal) => {
    const c = new THREE.Color();
    const t = Math.min(1.0, veinOrEdge * 0.55 + randVal * 0.25);
    c.setRGB(
      0.28 + t * 0.24,
      0.64 + t * 0.22,
      0.44 + t * 0.18
    );
    return c;
  };

  // Graceful lotus stalk centerline (t = 0 at receptacle base -> 1 at lower stem)
  const stemCurvePoint = (t) => {
    const y = -0.24 - t * 2.45;
    const x = Math.sin(t * Math.PI * 0.8) * 0.11 - t * 0.04;
    const z = Math.cos(t * Math.PI * 0.7) * 0.04 - 0.04;
    return new THREE.Vector3(x, y, z);
  };

  // 1. 8 Botanical Outer Sepals (greenish-sage base blending softly toward muted blush tips)
  const numSepals = 8;
  const perSepal = Math.floor(sepalCount / numSepals);
  for (let sIdx = 0; sIdx < numSepals; sIdx++) {
    const baseAngle = (sIdx / numSepals) * Math.PI * 2 + Math.PI / numSepals + (rng() - 0.5) * 0.05;
    const cosA = Math.cos(baseAngle);
    const sinA = Math.sin(baseAngle);

    for (let j = 0; j < perSepal; j++) {
      // Halton-like non-grid distribution
      const v = Math.min(1.0, Math.pow((j + 0.35 + rng() * 0.3) / perSepal, 0.78));
      const u = ((j * 0.6180339887) % 1) * 2 - 1;
      const uSigned = Math.sign(u) * Math.pow(Math.abs(u), 0.78);

      const width = Math.sin(Math.PI * Math.pow(v, 0.72)) * (1 - 0.28 * v) * 0.30;
      const localW = uSigned * width;
      const cup = (1 - uSigned * uSigned) * 0.08 * Math.sin(Math.PI * v);

      const radialBloom = 0.24 + v * 0.92;
      const yBloom = -0.24 - v * 0.16 + Math.sin(v * Math.PI * 0.65) * 0.06 + cup;

      const radialBud = 0.18 + v * 0.50;
      const yBud = -0.24 + v * 0.38 + cup;

      const bloomPos = new THREE.Vector3(
        cosA * radialBloom - sinA * localW,
        yBloom,
        sinA * radialBloom + cosA * localW
      );
      const budPos = new THREE.Vector3(
        cosA * radialBud - sinA * localW * 0.82,
        yBud,
        sinA * radialBud + cosA * localW * 0.82
      );

      const tangent = new THREE.Vector3(-sinA, 0.04, cosA).normalize();
      const bitangent = new THREE.Vector3(cosA * 0.65, 0.76, sinA * 0.65).normalize();

      // Botanical gradient: sage green near stem transitioning softly to muted dusty-rose at tip
      const sage = pickSageGreen(Math.abs(uSigned), rng());
      const tipBlush = new THREE.Color(0.76, 0.44, 0.56);
      const color = sage.lerp(tipBlush, Math.pow(v, 2.2) * 0.45);

      particles.push({
        index: startIndex + particles.length,
        budPos,
        bloomPos,
        tangent,
        bitangent,
        color,
        scale: 0.036 + rng() * 0.008,
        layerNorm: 0.25,
        formDelay: 0.24 + v * 0.22,
        role: 1.0
      });
    }
  }

  // 2. Natural Lotus Peduncle (Stalk) with organic spiral placement
  for (let i = 0; i < stemCount; i++) {
    const t = Math.pow((i + rng()) / stemCount, 0.95);
    const center = stemCurvePoint(t);
    const theta = i * 2.3999632 + rng() * 0.2;
    // Slight natural taper + subtle swelling right at receptacle junction
    const baseSwell = t < 0.08 ? (1 - t / 0.08) * 0.028 : 0.0;
    const radius = (0.086 * (1 - t * 0.25) + baseSwell) * (0.82 + rng() * 0.18);

    const pos = new THREE.Vector3(
      center.x + Math.cos(theta) * radius,
      center.y,
      center.z + Math.sin(theta) * radius
    );
    const tangent = new THREE.Vector3(-Math.sin(theta), 0.08, Math.cos(theta)).normalize();
    const bitangent = new THREE.Vector3(0, 1, 0);
    const color = pickSageGreen(0.35 + Math.abs(Math.cos(theta)) * 0.4, rng());

    particles.push({
      index: startIndex + particles.length,
      budPos: pos.clone(),
      bloomPos: pos,
      tangent,
      bitangent,
      color,
      scale: 0.034 + rng() * 0.006,
      layerNorm: 0.3,
      formDelay: 0.20 + t * 0.34,
      role: 1.0
    });
  }

  // 3. Two Authentic Center-Attached (Peltate) Cupped Lotus Leaves + Slender Petioles
  // Positioned outward enough to frame the lotus gracefully from directly above
  const leafConfigs = [
    { tStem: 0.54, yaw: 2.75, reach: 1.92, yLift: 0.28, radiusX: 0.88, radiusZ: 0.82, tiltX: 0.22, tiltZ: 0.12 },
    { tStem: 0.70, yaw: -0.35, reach: 1.78, yLift: 0.24, radiusX: 0.80, radiusZ: 0.74, tiltX: -0.20, tiltZ: -0.10 }
  ];

  const perLeaf = Math.floor(leafCount / leafConfigs.length);
  for (let lIdx = 0; lIdx < leafConfigs.length; lIdx++) {
    const cfg = leafConfigs[lIdx];
    const stemAttach = stemCurvePoint(cfg.tStem);
    const cosY = Math.cos(cfg.yaw);
    const sinY = Math.sin(cfg.yaw);

    // Center of the peltate lotus pad (attached underneath its center by a curving petiole)
    const padCenter = new THREE.Vector3(
      stemAttach.x + cosY * cfg.reach,
      stemAttach.y + cfg.yLift,
      stemAttach.z + sinY * cfg.reach
    );

    const petioleCount = Math.floor(perLeaf * 0.16);
    const bladeCount = perLeaf - petioleCount;

    // Slender curving petiole stalk from main stem to underside center of the lotus pad
    for (let p = 0; p < petioleCount; p++) {
      const s = p / petioleCount;
      const arcY = Math.sin(s * Math.PI * 0.75) * 0.12;
      const px = THREE.MathUtils.lerp(stemAttach.x, padCenter.x, s);
      const py = THREE.MathUtils.lerp(stemAttach.y, padCenter.y - 0.04, s) + arcY;
      const pz = THREE.MathUtils.lerp(stemAttach.z, padCenter.z, s);
      const ang = p * 2.3999632;
      const pr = 0.028 * (1 - s * 0.35);

      const pos = new THREE.Vector3(px + Math.cos(ang) * pr, py, pz + Math.sin(ang) * pr);
      particles.push({
        index: startIndex + particles.length,
        budPos: pos.clone(),
        bloomPos: pos,
        tangent: new THREE.Vector3(cosY, 0.2, sinY).normalize(),
        bitangent: new THREE.Vector3(0, 1, 0),
        color: pickSageGreen(0.45, rng()),
        scale: 0.030,
        layerNorm: 0.38,
        formDelay: 0.28 + s * 0.24,
        role: 1.0
      });
    }

    // Orbicular peltate lotus leaf blade with 18 radiating veins & gently wavy margin
    for (let i = 0; i < bladeCount; i++) {
      const isRim = i % 6 === 0;
      const rNorm = isRim ? 0.96 + rng() * 0.04 : Math.sqrt((i + 0.5) / bladeCount);
      const phi = i * 2.3999632;

      // Subtle sinusoidal margin undulation characteristic of Nelumbo nucifera pads
      const undulation = 1.0 + 0.038 * Math.cos(phi * 14.0) * rNorm;
      const lx = Math.cos(phi) * rNorm * cfg.radiusX * undulation;
      const lz = Math.sin(phi) * rNorm * cfg.radiusZ * undulation;

      // Shallow funnel/bowl depression in center rising gently toward wavy outer rim
      const funnelY = Math.pow(rNorm, 1.45) * 0.22 + Math.sin(phi * 14.0) * 0.024 * Math.pow(rNorm, 2.0);

      const wx = padCenter.x + cosY * lx - sinY * lz;
      const wz = padCenter.z + sinY * lx + cosY * lz;
      const wy = padCenter.y + funnelY + (lx / cfg.radiusX) * cfg.tiltX + (lz / cfg.radiusZ) * cfg.tiltZ;

      const pos = new THREE.Vector3(wx, wy, wz);
      const tangent = new THREE.Vector3(-Math.sin(phi + cfg.yaw), 0.06, Math.cos(phi + cfg.yaw)).normalize();
      const bitangent = new THREE.Vector3(cosY * 0.35, 0.93, sinY * 0.35).normalize();

      // 18 delicate radiating veins
      const veinSignal = Math.pow(Math.max(0, Math.cos(phi * 9.0)), 6.0);
      const color = pickSageGreen(Math.max(rNorm * 0.65, veinSignal * 0.85), rng());

      particles.push({
        index: startIndex + particles.length,
        budPos: pos.clone(),
        bloomPos: pos,
        tangent,
        bitangent,
        color,
        scale: (isRim ? 0.038 : 0.034) + rng() * 0.006,
        layerNorm: 0.42,
        formDelay: 0.32 + rNorm * 0.28,
        role: 1.0
      });
    }
  }

  return particles;
}
