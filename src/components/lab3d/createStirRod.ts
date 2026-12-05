import * as THREE from 'three';

export interface StirRodRig {
  group: THREE.Group;
  triggerStir: () => void;
  update: (dt: number, meniscusLocalY: number) => number; // returns stirIntensity 0..1
  dispose: () => void;
}

/**
 * Glass stirring rod that lowers into the test tube, orbits smoothly for ~1.5s
 * to mix upper layers and swirl particles, then retracts cleanly.
 */
export function createStirRod(): StirRodRig {
  const group = new THREE.Group();
  group.name = 'GlassStirRod';
  group.visible = false;

  const rodGeo = new THREE.CylinderGeometry(0.011, 0.011, 1.25, 14);
  const rodMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    transparent: true,
    opacity: 0.68,
    clearcoat: 0.9,
  });
  const rodMesh = new THREE.Mesh(rodGeo, rodMat);
  rodMesh.position.set(0, 0.625, 0);
  rodMesh.renderOrder = 7;
  group.add(rodMesh);

  let active = false;
  let elapsed = 0;
  const DURATION = 1.6;

  return {
    group,
    triggerStir: () => {
      active = true;
      elapsed = 0;
      group.visible = true;
    },
    update: (dt: number, meniscusLocalY: number) => {
      if (!active) {
        group.visible = false;
        return 0;
      }

      elapsed += dt;
      if (elapsed >= DURATION) {
        active = false;
        group.visible = false;
        return 0;
      }

      const p = elapsed / DURATION;
      // Smooth enter (0..0.2), circular stir (0.2..0.8), smooth exit (0.8..1.0)
      let depthFactor = 1;
      if (p < 0.2) depthFactor = p / 0.2;
      else if (p > 0.8) depthFactor = (1 - p) / 0.2;

      const bottomTargetY = Math.max(0.10, meniscusLocalY - 0.34);
      const topEntryY = 1.28;
      const rodTipY = THREE.MathUtils.lerp(topEntryY, bottomTargetY, depthFactor);

      const angle = elapsed * Math.PI * 5.0; // ~2.5 revolutions/sec
      const orbitR = 0.048 * depthFactor;
      group.position.set(Math.cos(angle) * orbitR, rodTipY, Math.sin(angle) * orbitR);
      group.rotation.z = Math.sin(angle) * 0.06 * depthFactor;
      group.rotation.x = Math.cos(angle) * 0.06 * depthFactor;

      return depthFactor;
    },
    dispose: () => {
      rodGeo.dispose();
      rodMat.dispose();
    },
  };
}
