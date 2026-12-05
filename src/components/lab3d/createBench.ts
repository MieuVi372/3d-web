import * as THREE from 'three';

export interface BenchRig {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Builds the 3D chemistry workbench: tabletop, shadow receiver, wooden 3-slot test-tube rack,
 * two decorative side test tubes sharing `glassGeo`, and an optional distant decorative shelf.
 */
export function createBench(
  glassGeo: THREE.BufferGeometry,
  glassMat: THREE.Material,
  isSoftwareGl: boolean,
  isMobile: boolean
): BenchRig {
  const group = new THREE.Group();
  group.name = 'LabWorkbench';
  const disposables: { dispose: () => void }[] = [];

  // 1. Dark slate laboratory tabletop at y = -0.615
  const tableGeo = new THREE.BoxGeometry(3.4, 0.06, 1.9);
  const tableMat = new THREE.MeshStandardMaterial({
    color: 0x162033,
    roughness: 0.72,
    metalness: 0.12,
  });
  const tableMesh = new THREE.Mesh(tableGeo, tableMat);
  tableMesh.position.set(0, -0.645, 0);
  tableMesh.receiveShadow = !isSoftwareGl;
  group.add(tableMesh);
  disposables.push(tableGeo, tableMat);

  // Subtle rim trim on front edge of bench
  const trimGeo = new THREE.BoxGeometry(3.42, 0.015, 0.02);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.4,
  });
  const trimMesh = new THREE.Mesh(trimGeo, trimMat);
  trimMesh.position.set(0, -0.62, 0.95);
  group.add(trimMesh);
  disposables.push(trimGeo, trimMat);

  // 2. Wooden 3-slot Test Tube Rack (center slot at x=0 left open for active tube)
  const rackGroup = new THREE.Group();
  rackGroup.name = 'TestTubeRack';
  group.add(rackGroup);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x92623a,
    roughness: 0.78,
    metalness: 0.05,
  });
  const rodMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.35,
    metalness: 0.75,
  });
  disposables.push(woodMat, rodMat);

  // Base plate
  const basePlateGeo = new THREE.BoxGeometry(1.36, 0.026, 0.44);
  const basePlate = new THREE.Mesh(basePlateGeo, woodMat);
  basePlate.position.set(0, -0.60, 0);
  basePlate.receiveShadow = !isSoftwareGl;
  basePlate.castShadow = !isSoftwareGl;
  rackGroup.add(basePlate);
  disposables.push(basePlateGeo);

  // Top perforated wooden shelf with 3 circular holes (center x=0, sides x=±0.46)
  const topShape = new THREE.Shape();
  const hw = 0.68;
  const hd = 0.22;
  topShape.moveTo(-hw, -hd);
  topShape.lineTo(hw, -hd);
  topShape.lineTo(hw, hd);
  topShape.lineTo(-hw, hd);
  topShape.closePath();

  [-0.46, 0, 0.46].forEach((hx) => {
    const hole = new THREE.Path();
    hole.absarc(hx, 0, 0.165, 0, Math.PI * 2, true);
    topShape.holes.push(hole);
  });

  const topPlateGeo = new THREE.ExtrudeGeometry(topShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  topPlateGeo.rotateX(Math.PI / 2);
  const topPlate = new THREE.Mesh(topPlateGeo, woodMat);
  topPlate.position.set(0, -0.14, 0);
  topPlate.castShadow = !isSoftwareGl;
  topPlate.receiveShadow = !isSoftwareGl;
  rackGroup.add(topPlate);
  disposables.push(topPlateGeo);

  // 4 brushed metal support pillars
  const pillarGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.46, 12);
  disposables.push(pillarGeo);
  [
    [-0.63, -0.17],
    [0.63, -0.17],
    [-0.63, 0.17],
    [0.63, 0.17],
  ].forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(pillarGeo, rodMat);
    pillar.position.set(px, -0.37, pz);
    pillar.castShadow = !isSoftwareGl;
    rackGroup.add(pillar);
  });

  // 2 secondary empty glass test tubes in side slots (reusing passed glassGeo)
  [-0.46, 0.46].forEach((sx) => {
    const sideTube = new THREE.Mesh(glassGeo, glassMat);
    sideTube.position.set(sx, -0.58, 0);
    sideTube.renderOrder = 6;
    rackGroup.add(sideTube);
  });

  // 3. Distant decorative reagent shelf (desktop GPU only for zero clutter on weak GPUs)
  if (!isSoftwareGl && !isMobile) {
    const shelfGeo = new THREE.BoxGeometry(2.6, 0.025, 0.24);
    const shelfMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.65,
      metalness: 0.2,
    });
    const shelf = new THREE.Mesh(shelfGeo, shelfMat);
    shelf.position.set(0, 0.45, -1.15);
    group.add(shelf);
    disposables.push(shelfGeo, shelfMat);

    const bottleGeo = new THREE.CylinderGeometry(0.055, 0.06, 0.18, 12);
    const bottleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      transparent: true,
      opacity: 0.42,
    });
    const colors = [0x0284c7, 0xb45309, 0x6d28d9, 0x059669, 0xdb2777, 0xe0f2fe];
    const inst = new THREE.InstancedMesh(bottleGeo, bottleMat, colors.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    colors.forEach((hex, idx) => {
      dummy.position.set(-0.95 + idx * 0.38, 0.555, -1.15);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      inst.setColorAt(idx, col.setHex(hex));
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
    disposables.push(bottleGeo, bottleMat);
  }

  return {
    group,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
