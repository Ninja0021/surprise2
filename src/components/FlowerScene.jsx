import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createTextParticlesSystem } from '../three/TextParticles';
import { createCinematicTimeline, SCENES, TOTAL_DURATION } from '../three/CameraAnimation';

export default function FlowerScene({
  languages,
  isPaused,
  userCameraActive,
  onUserCameraChange,
  onTimelineReady,
  onStateUpdate
}) {
  const containerRef = useRef(null);
  const pausedRef = useRef(isPaused);
  const userCamRef = useRef(userCameraActive);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    userCamRef.current = userCameraActive;
  }, [userCameraActive]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let frameId = null;
    let cleanupFn = null;

    const init = async () => {
      // Wait briefly for web fonts so Unicode atlas draws with crisp glyphs
      if (document.fonts && document.fonts.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise((res) => setTimeout(res, 1100))
        ]);
      }
      if (cancelled) return;

      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000000);

      const camera = new THREE.PerspectiveCamera(46, width / height, 0.08, 60);
      camera.position.set(0, 1.1, 7.4);

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false
      });
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.LinearToneMapping;
      renderer.toneMappingExposure = 0.94;
      container.appendChild(renderer.domElement);

      // Post-processing: MSAA render target + gentle bloom on bright highlights
      const renderTarget = new THREE.WebGLRenderTarget(width * dpr, height * dpr, {
        samples: 4,
        type: THREE.HalfFloatType
      });
      const composer = new EffectComposer(renderer, renderTarget);
      const renderPass = new RenderPass(scene, camera);
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.12, // strength
        0.45, // radius
        0.82  // threshold
      );
      const outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enablePan = true;
      controls.minDistance = 0.35;
      controls.maxDistance = 14.0;
      controls.rotateSpeed = 0.72;
      controls.zoomSpeed = 0.90;

      const handleControlStart = () => {
        if (!userCamRef.current) {
          userCamRef.current = true;
          onUserCameraChange(true);
        }
      };
      controls.addEventListener('start', handleControlStart);

      const flowerGroup = new THREE.Group();
      scene.add(flowerGroup);

      const particleSystem = createTextParticlesSystem(languages, renderer);
      flowerGroup.add(particleSystem.mesh);
      flowerGroup.add(particleSystem.coreGlowSprite);

      const { timeline, animState, resetInitial } = createCinematicTimeline({
        uniforms: particleSystem.uniforms,
        coreGlowSprite: particleSystem.coreGlowSprite,
        glowMat: particleSystem.glowMat,
        totalParticles: particleSystem.particleCount,
        onStateUpdate: (st) => {
          bloomPass.strength = st.bloomStrength;
          onStateUpdate({
            ...st,
            totalParticles: particleSystem.particleCount
          });
        }
      });

      onStateUpdate({
        time: 0,
        scene: SCENES[0],
        displayedParticles: Math.round(0.06 * particleSystem.particleCount),
        totalParticles: particleSystem.particleCount,
        quoteOpacity: 0,
        bloomStrength: 0.44
      });

      onTimelineReady({
        replay: () => {
          flowerGroup.rotation.y = 0;
          userCamRef.current = false;
          onUserCameraChange(false);
          timeline.pause(0);
          resetInitial();
          timeline.play(0);
        },
        restartFormation: () => {
          flowerGroup.rotation.y = 0;
          userCamRef.current = false;
          onUserCameraChange(false);
          timeline.pause(0);
          resetInitial();
          timeline.play(0);
        },
        jumpToScene: (sceneTime) => {
          userCamRef.current = false;
          onUserCameraChange(false);
          timeline.seek(sceneTime, false);
          if (!pausedRef.current) {
            timeline.play();
          }
        },
        setPaused: (paused) => {
          if (paused) timeline.pause();
          else timeline.play();
        },
        resumeAutoCamera: () => {
          userCamRef.current = false;
          onUserCameraChange(false);
        }
      });

      const handleResize = () => {
        if (!container) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        composer.setSize(w, h);
        bloomPass.setSize(w, h);
      };

      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      const camRight = new THREE.Vector3();
      const camUp = new THREE.Vector3();
      const camForward = new THREE.Vector3();
      let lastNow = performance.now();

      const animate = (now) => {
        frameId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;

        if (!pausedRef.current) {
          particleSystem.uniforms.uTime.value += dt;

          // Gentle continuous rotation once Scene 6 settles
          if (timeline.time() >= TOTAL_DURATION - 0.05) {
            flowerGroup.rotation.y += dt * 0.14;
          }
        }

        // Sync camera from GSAP spherical orbit when user is not manually orbiting
        if (!userCamRef.current) {
          const { azimuth, elevation, radius, targetX, targetY, targetZ } = animState;
          const cosEl = Math.cos(elevation);
          camera.position.set(
            targetX + radius * cosEl * Math.sin(azimuth),
            targetY + radius * Math.sin(elevation),
            targetZ + radius * cosEl * Math.cos(azimuth)
          );
          controls.target.set(targetX, targetY, targetZ);
          camera.lookAt(controls.target);
        } else {
          controls.update();
          // When user manually zooms/orbits, keep all text 100% crisp and upright-readable
          particleSystem.uniforms.uDofStrength.value = 0.0;
          if (particleSystem.uniforms.uFormation.value > 0.9) {
            particleSystem.uniforms.uBillboardMix.value = 0.90;
          }
        }

        // Extract camera basis vectors for smooth billboard/petal-tangent hybrid orientation
        camera.matrixWorld.extractBasis(camRight, camUp, camForward);
        particleSystem.uniforms.uCamRight.value.copy(camRight);
        particleSystem.uniforms.uCamUp.value.copy(camUp);

        composer.render();
      };

      frameId = requestAnimationFrame(animate);

      cleanupFn = () => {
        cancelAnimationFrame(frameId);
        resizeObserver.disconnect();
        controls.removeEventListener('start', handleControlStart);
        controls.dispose();
        timeline.kill();
        particleSystem.dispose();
        composer.dispose();
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    };

    init();

    return () => {
      cancelled = true;
      if (cleanupFn) cleanupFn();
    };
  }, [languages]);

  return <div ref={containerRef} className="flower-canvas-container" />;
}
