import * as THREE from 'three';

export interface PourCommand {
  nonce: number;
  colorHex: number;
  formula: string;
  state: 'lỏng' | 'rắn' | 'khí';
  ml: number;
}

export interface HoverPreview {
  colorHex: number;
  formula: string;
  state: 'lỏng' | 'rắn' | 'khí';
}

export interface BottleRig {
  group: THREE.Group;
  mouthRing: THREE.Mesh;
  triggerPour: (cmd: PourCommand) => void;
  update: (
    dt: number,
    t: number,
    meniscusWorldY: number,
    hover: HoverPreview | null,
    dragOver: boolean,
    onImpact: () => void
  ) => { isStreaming: boolean; impactRipple: number };
  dispose: () => void;
}

/**
 * Builds the animated pouring reagent bottle (tilts smoothly and streams into the meniscus),
 * a falling-pellet scoop for solids, a translucent hover-preview bottle, and a glowing mouth ring.
 */
export function createBottle(): BottleRig {
  const group = new THREE.Group();
  group.name = 'PourBottleRig';
  const disposables: { dispose: () => void }[] = [];

  // 1. Active Pouring Bottle
  const bottleGroup = new THREE.Group();
  bottleGroup.visible = false;
  group.add(bottleGroup);

  const glassBodyGeo = new THREE.CylinderGeometry(0.085, 0.092, 0.24, 20);
  const glassBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.14,
    transparent: true,
    opacity: 0.55,
  });
  const glassBody = new THREE.Mesh(glassBodyGeo, glassBodyMat);
  bottleGroup.add(glassBody);

  const neckGeo = new THREE.CylinderGeometry(0.032, 0.055, 0.075, 16);
  const neckMesh = new THREE.Mesh(neckGeo, glassBodyMat);
  neckMesh.position.set(0, 0.155, 0);
  bottleGroup.add(neckMesh);

  const innerFluidGeo = new THREE.CylinderGeometry(0.075, 0.082, 0.16, 18);
  const innerFluidMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0284c7,
    emissiveIntensity: 0.2,
    roughness: 0.3,
    transparent: true,
    opacity: 0.85,
  });
  const innerFluid = new THREE.Mesh(innerFluidGeo, innerFluidMat);
  innerFluid.position.set(0, -0.02, 0);
  bottleGroup.add(innerFluid);
  disposables.push(glassBodyGeo, glassBodyMat, neckGeo, innerFluidGeo, innerFluidMat);

  // Dynamic liquid stream cylinder (pivot at top so scale.y reaches meniscus cleanly)
  const streamGeo = new THREE.CylinderGeometry(0.011, 0.008, 1.0, 12);
  streamGeo.translate(0, -0.5, 0);
  const streamMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0284c7,
    emissiveIntensity: 0.22,
    roughness: 0.22,
    transparent: true,
    opacity: 0.86,
  });
  const streamMesh = new THREE.Mesh(streamGeo, streamMat);
  streamMesh.visible = false;
  streamMesh.renderOrder = 6;
  group.add(streamMesh);
  disposables.push(streamGeo, streamMat);

  // Solid pellet grains falling from spoon
  const PELLET_COUNT = 8;
  const pelletGeo = new THREE.DodecahedronGeometry(0.015, 0);
  const pelletMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.45,
    metalness: 0.65,
  });
  const pelletInst = new THREE.InstancedMesh(pelletGeo, pelletMat, PELLET_COUNT);
  pelletInst.visible = false;
  group.add(pelletInst);
  disposables.push(pelletGeo, pelletMat);

  // 2. Hover Ghost Bottle beside the tube
  const ghostGroup = new THREE.Group();
  ghostGroup.position.set(-0.46, 0.12, 0.08);
  ghostGroup.visible = false;
  group.add(ghostGroup);

  const ghostMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.42,
    roughness: 0.35,
  });
  const ghostBody = new THREE.Mesh(glassBodyGeo, ghostMat);
  ghostGroup.add(ghostBody);
  const ghostNeck = new THREE.Mesh(neckGeo, ghostMat);
  ghostNeck.position.set(0, 0.155, 0);
  ghostGroup.add(ghostNeck);
  disposables.push(ghostMat);

  // 3. Mouth glow ring when dragging chemical over the test tube
  const mouthRingGeo = new THREE.TorusGeometry(0.185, 0.011, 10, 40);
  const mouthRingMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mouthRing = new THREE.Mesh(mouthRingGeo, mouthRingMat);
  mouthRing.rotation.x = Math.PI / 2;
  mouthRing.position.set(0, 1.205, 0);
  disposables.push(mouthRingGeo, mouthRingMat);

  // Animation state
  let activeCmd: PourCommand | null = null;
  let animElapsed = 0;
  let impactFired = false;
  const dummy = new THREE.Object3D();

  return {
    group,
    mouthRing,
    triggerPour: (cmd: PourCommand) => {
      activeCmd = cmd;
      animElapsed = 0;
      impactFired = false;
      innerFluidMat.color.setHex(cmd.colorHex);
      innerFluidMat.emissive.setHex(cmd.colorHex);
      streamMat.color.setHex(cmd.colorHex);
      streamMat.emissive.setHex(cmd.colorHex);
      pelletMat.color.setHex(cmd.colorHex);
    },
    update: (
      dt: number,
      t: number,
      meniscusWorldY: number,
      hover: HoverPreview | null,
      dragOver: boolean,
      onImpact: () => void
    ) => {
      // Hover ghost bottle & mouth ring
      if (hover && !activeCmd) {
        ghostGroup.visible = true;
        ghostMat.color.setHex(hover.colorHex);
        ghostMat.emissive.setHex(hover.colorHex);
        ghostGroup.position.y = 0.12 + Math.sin(t * 2.5) * 0.025;
        ghostGroup.rotation.y = t * 0.8;
      } else {
        ghostGroup.visible = false;
      }

      const ringTargetOpacity = dragOver ? 0.85 : hover ? 0.35 : 0;
      mouthRingMat.opacity = THREE.MathUtils.lerp(mouthRingMat.opacity, ringTargetOpacity, Math.min(1, dt * 10));
      if (dragOver) {
        const s = 1 + 0.06 * Math.sin(t * 8);
        mouthRing.scale.set(s, s, 1);
      } else {
        mouthRing.scale.set(1, 1, 1);
      }

      if (!activeCmd) {
        bottleGroup.visible = false;
        streamMesh.visible = false;
        pelletInst.visible = false;
        return { isStreaming: false, impactRipple: 0 };
      }

      animElapsed += dt;
      const totalDur = 1.15;
      if (animElapsed >= totalDur) {
        activeCmd = null;
        bottleGroup.visible = false;
        streamMesh.visible = false;
        pelletInst.visible = false;
        return { isStreaming: false, impactRipple: 0 };
      }

      bottleGroup.visible = true;
      const p = animElapsed / totalDur;
      let moveT = 1;
      let tiltT = 0;
      let streaming = false;

      if (p < 0.24) {
        moveT = p / 0.24;
        tiltT = moveT * 0.4;
      } else if (p < 0.76) {
        moveT = 1;
        const holdP = (p - 0.24) / 0.52;
        tiltT = 0.4 + Math.sin(Math.min(1, holdP * 1.8) * (Math.PI / 2)) * 0.6;
        streaming = holdP > 0.1;
      } else {
        const retP = (p - 0.76) / 0.24;
        moveT = 1 - retP;
        tiltT = (1 - retP) * 0.85;
      }

      const startX = 0.55;
      const targetX = 0.17;
      const spoutBaseY = meniscusWorldY + 0.55;
      const bx = THREE.MathUtils.lerp(startX, targetX, moveT);
      const by = Math.max(0.82, spoutBaseY);

      bottleGroup.position.set(bx, by, 0);
      bottleGroup.rotation.z = tiltT * 1.12; // Tilt left toward tube mouth

      // Fire impact callback once when liquid/solid hits tube
      if (streaming && !impactFired && animElapsed >= 0.40) {
        impactFired = true;
        onImpact();
      }

      if (streaming && activeCmd.state !== 'rắn') {
        streamMesh.visible = true;
        pelletInst.visible = false;
        const spoutY = by - 0.05;
        const streamLen = Math.max(0.18, spoutY - meniscusWorldY);
        streamMesh.position.set(0.015, spoutY, 0);
        streamMesh.scale.set(
          1 + Math.sin(t * 26) * 0.08,
          streamLen,
          1 + Math.cos(t * 26) * 0.08
        );
      } else if (streaming && activeCmd.state === 'rắn') {
        streamMesh.visible = false;
        pelletInst.visible = true;
        const spoutY = by - 0.04;
        for (let i = 0; i < PELLET_COUNT; i++) {
          const dropPhase = ((animElapsed - 0.3) * 2.2 + i * 0.11) % 1;
          const py = THREE.MathUtils.lerp(spoutY, Math.max(-0.45, meniscusWorldY - 0.15), dropPhase);
          dummy.position.set(
            (Math.sin(i * 3.1) * 0.025) * (1 - dropPhase),
            py,
            Math.cos(i * 2.7) * 0.025
          );
          dummy.rotation.set(t * 4 + i, t * 3, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          pelletInst.setMatrixAt(i, dummy.matrix);
        }
        pelletInst.instanceMatrix.needsUpdate = true;
      } else {
        streamMesh.visible = false;
        pelletInst.visible = false;
      }

      return {
        isStreaming: streaming,
        impactRipple: streaming ? 0.9 : 0,
      };
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
