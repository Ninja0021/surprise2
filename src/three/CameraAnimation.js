import gsap from 'gsap';

export const SCENES = [
  { id: 'bud',     index: 1, shortLabel: 'bud',     name: 'Particle Introduction', start: 0.0,  end: 3.6 },
  { id: 'stem',    index: 2, shortLabel: 'stem',    name: 'Flower Formation',      start: 3.6,  end: 8.2 },
  { id: 'bloom',   index: 3, shortLabel: 'bloom',   name: 'Full 3D Flower',        start: 8.2,  end: 12.8 },
  { id: 'zoom',    index: 4, shortLabel: 'zoom',    name: 'Cinematic Zoom',        start: 12.8, end: 16.8 },
  { id: 'closeup', index: 5, shortLabel: 'closeup', name: 'Extreme Close-Up',      start: 16.8, end: 21.2 },
  { id: 'quote',   index: 6, shortLabel: 'quote',   name: 'Final Reveal',          start: 21.2, end: 26.8 }
];

export const TOTAL_DURATION = 26.8;

/**
 * Creates the 6-scene GSAP timeline driving shader uniforms, camera spherical orbit,
 * depth-of-field focus, and UI progress state.
 */
export function createCinematicTimeline({ uniforms, coreGlowSprite, glowMat, totalParticles, onStateUpdate }) {
  const animState = {
    azimuth: 0.0,
    elevation: 0.14,
    radius: 7.4,
    targetX: 0.0,
    targetY: 0.22,
    targetZ: 0.0,
    quoteOpacity: 0.0,
    glowScale: 3.2,
    glowOpacity: 0.10,
    bloomStrength: 0.12
  };

  const tl = gsap.timeline({
    paused: false,
    onUpdate: () => {
      const t = tl.time();
      const activeScene =
        SCENES.find((s) => t >= s.start && t < s.end) || SCENES[SCENES.length - 1];

      coreGlowSprite.scale.set(animState.glowScale, animState.glowScale, 1);
      glowMat.opacity = animState.glowOpacity;

      onStateUpdate({
        time: t,
        scene: activeScene,
        displayedParticles: Math.round(uniforms.uCountProgress.value * totalParticles),
        quoteOpacity: animState.quoteOpacity,
        bloomStrength: animState.bloomStrength
      });
    }
  });

  // Reset helper
  const resetInitial = () => {
    uniforms.uCountProgress.value = 0.06;
    uniforms.uFormation.value = 0.0;
    uniforms.uStemGrowth.value = 0.0;
    uniforms.uBloom.value = 0.0;
    uniforms.uBillboardMix.value = 1.0;
    uniforms.uCoreGlowBoost.value = 0.45;
    uniforms.uDofStrength.value = 0.0;
    uniforms.uFocusDist.value = 2.0;
    animState.azimuth = 0.0;
    animState.elevation = 0.12;
    animState.radius = 7.4;
    animState.targetX = 0.0;
    animState.targetY = 0.24;
    animState.targetZ = 0.0;
    animState.quoteOpacity = 0.0;
    animState.glowScale = 3.0;
    animState.glowOpacity = 0.10;
    animState.bloomStrength = 0.12;
  };
  resetInitial();

  // SCENE 1 (0.0 -> 3.6): Particle Introduction (scatter + subtle center glow + early gathering)
  tl.to(uniforms.uCountProgress, { value: 0.72, duration: 3.6, ease: 'power1.inOut' }, 0.0)
    .to(uniforms.uFormation,     { value: 0.40, duration: 3.6, ease: 'power2.in' }, 0.0)
    .to(animState,               { glowOpacity: 0.28, glowScale: 3.6, bloomStrength: 0.16, duration: 2.2, ease: 'power2.out' }, 0.0)
    .to(animState,               { azimuth: 0.28, radius: 6.9, elevation: 0.16, duration: 3.6, ease: 'sine.inOut' }, 0.0);

  // SCENE 2 (3.6 -> 8.2): Flower Formation (bud assembles layer by layer + stem grows down)
  tl.to(uniforms.uCountProgress, { value: 1.0,  duration: 2.8, ease: 'power2.out' }, 3.6)
    .to(uniforms.uFormation,     { value: 1.0,  duration: 4.2, ease: 'power3.inOut' }, 3.6)
    .to(uniforms.uStemGrowth,    { value: 1.0,  duration: 3.6, ease: 'power2.inOut' }, 4.2)
    .to(uniforms.uBillboardMix,  { value: 0.86, duration: 4.2, ease: 'power2.inOut' }, 3.8)
    .to(uniforms.uCoreGlowBoost, { value: 0.08, duration: 4.2, ease: 'power2.out' }, 3.8)
    .to(animState,               { glowOpacity: 0.08, glowScale: 2.4, bloomStrength: 0.12, duration: 4.2, ease: 'power2.out' }, 3.8)
    .to(animState,               { azimuth: 1.15, elevation: 0.36, radius: 6.3, targetY: -0.32, duration: 4.6, ease: 'sine.inOut' }, 3.6);

  // SCENE 3 (8.2 -> 12.8): Full 3D Lotus Bloom (petals unfurl into lush lotus + overhead-3/4 orbit)
  tl.to(uniforms.uBloom,         { value: 1.0,  duration: 4.0, ease: 'power2.inOut' }, 8.2)
    .to(uniforms.uCoreGlowBoost, { value: 0.0,  duration: 3.5, ease: 'sine.out' }, 8.2)
    .to(animState,               { glowOpacity: 0.0,  glowScale: 2.0, bloomStrength: 0.09, duration: 3.8, ease: 'sine.out' }, 8.2)
    .to(animState,               { azimuth: 2.55, elevation: 0.84, radius: 5.7, targetY: 0.04, duration: 4.6, ease: 'sine.inOut' }, 8.2);

  // SCENE 4 (12.8 -> 16.8): Cinematic Zoom into layered multilingual lotus petals
  tl.to(uniforms.uBillboardMix,  { value: 0.90, duration: 3.2, ease: 'power2.inOut' }, 12.8)
    .to(uniforms.uDofStrength,   { value: 0.14, duration: 3.4, ease: 'power2.inOut' }, 13.4)
    .to(uniforms.uFocusDist,     { value: 2.05, duration: 4.0, ease: 'power2.inOut' }, 12.8)
    .to(animState,               { azimuth: 3.72, elevation: 0.54, radius: 2.25, targetX: 0.24, targetY: 0.34, targetZ: 0.14, duration: 4.0, ease: 'power2.inOut' }, 12.8);

  // SCENE 5 (16.8 -> 21.2): Extreme Close-Up with gentle shallow DOF, then smooth pull-out start
  tl.to(uniforms.uDofStrength,   { value: 0.24, duration: 1.8, ease: 'power2.inOut' }, 16.8)
    .to(uniforms.uFocusDist,     { value: 1.15, duration: 2.0, ease: 'sine.inOut' }, 16.8)
    .to(animState,               { azimuth: 4.35, elevation: 0.48, radius: 1.32, targetX: -0.14, targetY: 0.26, targetZ: 0.10, bloomStrength: 0.08, duration: 2.4, ease: 'power2.inOut' }, 16.8)
    .to(uniforms.uDofStrength,   { value: 0.08, duration: 2.0, ease: 'power2.out' }, 19.2)
    .to(uniforms.uFocusDist,     { value: 2.40, duration: 2.0, ease: 'power2.out' }, 19.2)
    .to(uniforms.uBillboardMix,  { value: 0.88, duration: 2.4, ease: 'power2.inOut' }, 19.8)
    .to(animState,               { azimuth: 4.95, elevation: 0.46, radius: 2.65, targetX: 0.0, targetY: -0.10, targetZ: 0.0, bloomStrength: 0.09, duration: 2.0, ease: 'power2.inOut' }, 19.2);

  // SCENE 6 (21.2 -> 26.8): Final Reveal (pull back to complete lotus + stem + leaves + quote)
  tl.to(uniforms.uDofStrength,   { value: 0.0,  duration: 2.6, ease: 'power2.out' }, 21.2)
    .to(animState,               { azimuth: 6.283, elevation: 0.46, radius: 6.65, targetX: 0.0, targetY: -0.58, targetZ: 0.0, glowOpacity: 0.0, glowScale: 2.0, bloomStrength: 0.10, duration: 4.4, ease: 'power3.out' }, 21.2)
    .to(animState,               { quoteOpacity: 1.0, duration: 1.6, ease: 'power2.out' }, 24.4);

  return {
    timeline: tl,
    animState,
    resetInitial
  };
}
