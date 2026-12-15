import * as THREE from 'three';
import { buildMultilingualAtlas } from './textAtlas';
import { generateFlowerParticles } from './petalCoordinates';
import { wordVertexShader, wordFragmentShader } from './wordShaders';

/**
 * Creates the single-draw-call InstancedBufferGeometry particle system + central pink glow halo.
 */
export function createTextParticlesSystem(languages, renderer) {
  const atlas = buildMultilingualAtlas(languages, 6);

  // Set crisp anisotropic filtering on atlas pages
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  atlas.textures.forEach((tex) => {
    tex.anisotropy = maxAniso;
  });

  const particleData = generateFlowerParticles(languages, atlas.entries);

  const baseQuad = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = baseQuad.index;
  geometry.attributes.position = baseQuad.attributes.position;
  geometry.attributes.uv = baseQuad.attributes.uv;
  geometry.instanceCount = particleData.count;

  const { attributes } = particleData;
  geometry.setAttribute('aScatterPos', new THREE.InstancedBufferAttribute(attributes.aScatterPos, 3));
  geometry.setAttribute('aBudPos', new THREE.InstancedBufferAttribute(attributes.aBudPos, 3));
  geometry.setAttribute('aBloomPos', new THREE.InstancedBufferAttribute(attributes.aBloomPos, 3));
  geometry.setAttribute('aTangent', new THREE.InstancedBufferAttribute(attributes.aTangent, 3));
  geometry.setAttribute('aBitangent', new THREE.InstancedBufferAttribute(attributes.aBitangent, 3));
  geometry.setAttribute('aColor', new THREE.InstancedBufferAttribute(attributes.aColor, 3));
  geometry.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(attributes.aUvRect, 4));
  geometry.setAttribute('aMeta', new THREE.InstancedBufferAttribute(attributes.aMeta, 4));
  geometry.setAttribute('aReveal', new THREE.InstancedBufferAttribute(attributes.aReveal, 4));

  // Generous bounding sphere so frustum culling never drops zoomed-out or scattered particles
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.5, 0), 18);

  const uniforms = {
    uTime: { value: 0 },
    uCountProgress: { value: 0.12 },
    uFormation: { value: 0 },
    uStemGrowth: { value: 0 },
    uBloom: { value: 0 },
    uBillboardMix: { value: 1.0 },
    uCoreGlowBoost: { value: 0.45 },
    uDofStrength: { value: 0.0 },
    uFocusDist: { value: 1.8 },
    uFocusBand: { value: 0.58 },
    uFocusFalloff: { value: 1.35 },
    uCamRight: { value: new THREE.Vector3(1, 0, 0) },
    uCamUp: { value: new THREE.Vector3(0, 1, 0) },
    uAtlas0: { value: atlas.textures[0] },
    uAtlas1: { value: atlas.textures[1] },
    uAtlas2: { value: atlas.textures[2] },
    uAtlas3: { value: atlas.textures[3] },
    uAtlas4: { value: atlas.textures[4] },
    uAtlas5: { value: atlas.textures[5] }
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: wordVertexShader,
    fragmentShader: wordFragmentShader,
    uniforms,
    transparent: true,
    depthWrite: true,
    depthTest: true,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  // Soft radial pink core glow sprite visible during Scene 1–2 introduction
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 256;
  glowCanvas.height = 256;
  const gctx = glowCanvas.getContext('2d');
  const grad = gctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  grad.addColorStop(0.0, 'rgba(244, 114, 182, 0.42)');
  grad.addColorStop(0.32, 'rgba(236, 72, 153, 0.18)');
  grad.addColorStop(0.66, 'rgba(219, 39, 119, 0.05)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 256, 256);

  const glowTex = new THREE.CanvasTexture(glowCanvas);
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.9
  });
  const coreGlowSprite = new THREE.Sprite(glowMat);
  coreGlowSprite.position.set(0, 0.35, -0.15);
  coreGlowSprite.scale.set(4.5, 4.5, 1);

  return {
    mesh,
    coreGlowSprite,
    glowMat,
    uniforms,
    particleCount: particleData.count,
    atlasPages: atlas.pageCount,
    dispose() {
      baseQuad.dispose();
      geometry.dispose();
      material.dispose();
      glowTex.dispose();
      glowMat.dispose();
      atlas.dispose();
    }
  };
}
