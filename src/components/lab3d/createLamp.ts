import * as THREE from 'three';

export interface LampRig {
  group: THREE.Group;
  clampMesh: THREE.Group;
  update: (dt: number, t: number, lampOn: boolean) => { tubeLiftY: number; flameStrength: number };
  dispose: () => void;
}

/**
 * Builds an interactive alcohol burner lamp (`userData.pick = 'lamp'`) with animated
 * two-layer flame shader, plus a wooden test-tube clamp that lifts the tube by +0.30 when heating.
 */
export function createLamp(): LampRig {
  const group = new THREE.Group();
  group.name = 'AlcoholLamp';
  group.position.set(0.86, -0.60, 0.12);
  const disposables: { dispose: () => void }[] = [];

  // Glass ethanol reservoir
  const baseGeo = new THREE.CylinderGeometry(0.11, 0.145, 0.14, 24);
  const baseMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.15,
    transparent: true,
    opacity: 0.62,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.set(0, 0.07, 0);
  baseMesh.userData.pick = 'lamp';
  group.add(baseMesh);
  disposables.push(baseGeo, baseMat);

  // Inner blue ethanol fuel
  const fuelGeo = new THREE.CylinderGeometry(0.095, 0.125, 0.09, 20);
  const fuelMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.3,
    transparent: true,
    opacity: 0.55,
  });
  const fuelMesh = new THREE.Mesh(fuelGeo, fuelMat);
  fuelMesh.position.set(0, 0.052, 0);
  fuelMesh.userData.pick = 'lamp';
  group.add(fuelMesh);
  disposables.push(fuelGeo, fuelMat);

  // Brass collar + wick
  const collarGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.045, 16);
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.72,
    roughness: 0.32,
  });
  const collarMesh = new THREE.Mesh(collarGeo, collarMat);
  collarMesh.position.set(0, 0.155, 0);
  collarMesh.userData.pick = 'lamp';
  group.add(collarMesh);
  disposables.push(collarGeo, collarMat);

  const wickGeo = new THREE.CylinderGeometry(0.011, 0.013, 0.04, 10);
  const wickMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 });
  const wickMesh = new THREE.Mesh(wickGeo, wickMat);
  wickMesh.position.set(0, 0.185, 0);
  wickMesh.userData.pick = 'lamp';
  group.add(wickMesh);
  disposables.push(wickGeo, wickMat);

  // 2-layer animated shader flame (outer orange + inner blue core)
  const flameUniforms = {
    uTime: { value: 0 },
    uStrength: { value: 0 },
  };

  const makeFlameMat = (innerCol: number, outerCol: number, opacity: number) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: flameUniforms.uTime,
        uStrength: flameUniforms.uStrength,
        uInner: { value: new THREE.Color(innerCol) },
        uOuter: { value: new THREE.Color(outerCol) },
        uAlpha: { value: opacity },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float tip = smoothstep(0.0, 1.0, uv.y);
          pos.x += sin(uTime * 15.0 + pos.y * 24.0) * 0.014 * tip;
          pos.z += cos(uTime * 13.0 + pos.y * 22.0) * 0.014 * tip;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform vec3 uInner;
        uniform vec3 uOuter;
        uniform float uAlpha;
        uniform float uStrength;
        void main() {
          float fade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
          vec3 col = mix(uInner, uOuter, vUv.y);
          gl_FragColor = vec4(col, fade * uAlpha * uStrength);
        }
      `,
    });

  // Teardrop cone geometry (pivot at bottom)
  const outerFlameGeo = new THREE.ConeGeometry(0.044, 0.18, 16, 10);
  outerFlameGeo.translate(0, 0.09, 0);
  const outerFlameMat = makeFlameMat(0xfef08a, 0xf97316, 0.85);
  const outerFlame = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  outerFlame.position.set(0, 0.195, 0);
  outerFlame.visible = false;
  outerFlame.renderOrder = 9;
  group.add(outerFlame);

  const innerFlameGeo = new THREE.ConeGeometry(0.025, 0.11, 14, 8);
  innerFlameGeo.translate(0, 0.055, 0);
  const innerFlameMat = makeFlameMat(0x38bdf8, 0xe0f2fe, 0.92);
  const innerFlame = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  innerFlame.position.set(0, 0.195, 0);
  innerFlame.visible = false;
  innerFlame.renderOrder = 9;
  group.add(innerFlame);
  disposables.push(outerFlameGeo, outerFlameMat, innerFlameGeo, innerFlameMat);

  // Wooden clamp sleeve + handle that holds the test tube when lifted
  const clampMesh = new THREE.Group();
  clampMesh.name = 'WoodenClamp';
  const clampRingGeo = new THREE.TorusGeometry(0.162, 0.015, 10, 28, Math.PI * 1.65);
  const clampWoodMat = new THREE.MeshStandardMaterial({
    color: 0xb47b48,
    roughness: 0.72,
    metalness: 0.05,
  });
  const clampRing = new THREE.Mesh(clampRingGeo, clampWoodMat);
  clampRing.rotation.x = Math.PI / 2;
  clampRing.rotation.z = 0.55;
  clampRing.position.set(0, 0.92, 0);
  clampMesh.add(clampRing);

  const handleGeo = new THREE.BoxGeometry(0.36, 0.024, 0.036);
  const handleMesh = new THREE.Mesh(handleGeo, clampWoodMat);
  handleMesh.position.set(-0.33, 0.92, 0);
  clampMesh.add(handleMesh);
  clampMesh.visible = false;
  disposables.push(clampRingGeo, clampWoodMat, handleGeo);

  let currentX = 0.86;
  let currentZ = 0.12;
  let currentLift = 0;
  let flameStrength = 0;

  return {
    group,
    clampMesh,
    update: (dt: number, t: number, lampOn: boolean) => {
      const targetX = lampOn ? 0 : 0.86;
      const targetZ = lampOn ? 0 : 0.12;
      const targetLift = lampOn ? 0.30 : 0;
      const targetFlame = lampOn ? 1 : 0;

      currentX = THREE.MathUtils.lerp(currentX, targetX, Math.min(1, dt * 6));
      currentZ = THREE.MathUtils.lerp(currentZ, targetZ, Math.min(1, dt * 6));
      currentLift = THREE.MathUtils.lerp(currentLift, targetLift, Math.min(1, dt * 5.5));
      flameStrength = THREE.MathUtils.lerp(flameStrength, targetFlame, Math.min(1, dt * 7));

      group.position.set(currentX, -0.60, currentZ);
      clampMesh.visible = currentLift > 0.03;

      const showFlame = flameStrength > 0.03;
      outerFlame.visible = showFlame;
      innerFlame.visible = showFlame;
      if (showFlame) {
        flameUniforms.uTime.value = t;
        flameUniforms.uStrength.value = flameStrength;
        const flicker = 0.94 + 0.08 * Math.sin(t * 22);
        outerFlame.scale.set(flameStrength, flameStrength * flicker, flameStrength);
        innerFlame.scale.set(flameStrength, flameStrength * (0.97 + 0.05 * Math.cos(t * 19)), flameStrength);
      }

      return { tubeLiftY: currentLift, flameStrength };
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
