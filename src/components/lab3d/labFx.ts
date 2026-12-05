import * as THREE from 'three';
import { buildGraduationTicks, fillToMl } from '../../utils/labPhysics';
import { createLabelSprite } from '../../utils/threeHelpers';

export interface GraduationRig {
  group: THREE.Group;
  updateReadout: (fillLevel: number, meniscusLocalY: number) => void;
  dispose: () => void;
}

/**
 * Renders 2–20 mL graduation ticks directly on curved borosilicate wall overlays
 * plus a live meniscus volume readout sprite (`◂ 12.4 mL`).
 */
export function createGraduationOverlay(): GraduationRig {
  const group = new THREE.Group();
  group.name = 'GraduationTicks';
  const disposables: { dispose: () => void }[] = [];

  const ticks = buildGraduationTicks(20, 2);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 512);

  // Map y ∈ [0, 1.2] onto canvas y ∈ [512, 0]
  const mapY = (y: number) => 512 - (y / 1.2) * 512;

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
  ctx.font = 'bold 20px monospace';
  ctx.textBaseline = 'middle';

  ticks.forEach((tk) => {
    const py = mapY(tk.y);
    ctx.lineWidth = tk.major ? 3.5 : 2;
    const xStart = tk.major ? 86 : 108;
    ctx.beginPath();
    ctx.moveTo(xStart, py);
    ctx.lineTo(146, py);
    ctx.stroke();

    if (tk.major && tk.label) {
      ctx.fillText(`${tk.label}`, 154, py);
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const arcGeo = new THREE.CylinderGeometry(0.1518, 0.1518, 1.2, 24, 1, true, -0.35, 0.95);
  const arcMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const frontArc = new THREE.Mesh(arcGeo, arcMat);
  frontArc.position.set(0, 0.6, 0);
  frontArc.renderOrder = 9;
  group.add(frontArc);

  const backArc = new THREE.Mesh(arcGeo, arcMat);
  backArc.position.set(0, 0.6, 0);
  backArc.rotation.y = Math.PI;
  backArc.renderOrder = 9;
  group.add(backArc);

  disposables.push(tex, arcGeo, arcMat);

  // Meniscus mL readout sprite
  let lastText = '';
  let readoutSprite = createLabelSprite('◂ 12.0 mL', {
    fontSize: 48,
    textColor: '#7dd3fc',
    bgColor: 'rgba(15, 23, 42, 0.85)',
    borderColor: '#38bdf8',
    borderWidth: 2,
    width: 320,
    height: 110,
    scale: [0.34, 0.12, 1],
  });
  readoutSprite.position.set(0.30, 0.58, 0);
  group.add(readoutSprite);

  return {
    group,
    updateReadout: (fillLevel: number, meniscusLocalY: number) => {
      if (fillLevel <= 0.015) {
        readoutSprite.visible = false;
        return;
      }
      readoutSprite.visible = true;
      readoutSprite.position.set(0.31, meniscusLocalY, 0);

      const ml = Math.max(0, fillToMl(fillLevel));
      const nextText = `◂ ${ml.toFixed(1)} mL`;
      if (nextText !== lastText) {
        lastText = nextText;
        const oldMat = readoutSprite.material as THREE.SpriteMaterial;
        oldMat.map?.dispose();
        oldMat.dispose();
        group.remove(readoutSprite);

        readoutSprite = createLabelSprite(nextText, {
          fontSize: 48,
          textColor: '#7dd3fc',
          bgColor: 'rgba(15, 23, 42, 0.88)',
          borderColor: '#38bdf8',
          borderWidth: 2,
          width: 320,
          height: 110,
          scale: [0.34, 0.12, 1],
        });
        readoutSprite.position.set(0.31, meniscusLocalY, 0);
        group.add(readoutSprite);
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      const mat = readoutSprite.material as THREE.SpriteMaterial;
      mat.map?.dispose();
      mat.dispose();
    },
  };
}

export interface LabFxPool {
  points: THREE.Points;
  emitSparks: (origin: THREE.Vector3, colorHex: number, count?: number) => void;
  update: (dt: number, lampOn: boolean, boiling: boolean, mouthWorldPos: THREE.Vector3) => void;
  dispose: () => void;
}

/**
 * Shared 48-particle Points pool for lamp sparks, stopper-pop bursts, and boiling steam wisps.
 */
export function createLabFxPool(reducedMotion: boolean): LabFxPool {
  const COUNT = reducedMotion ? 24 : 48;
  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.032,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.renderOrder = 10;

  const particles = Array.from({ length: COUNT }, () => ({
    life: 0,
    maxLife: 1,
    vx: 0,
    vy: 0,
    vz: 0,
    r: 1,
    g: 0.8,
    b: 0.4,
  }));

  let cursor = 0;
  let steamTimer = 0;
  let sparkTimer = 0;
  const colObj = new THREE.Color();

  const spawn = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    hex: number,
    maxLife: number
  ) => {
    const p = particles[cursor];
    const idx = cursor * 3;
    positions[idx] = x;
    positions[idx + 1] = y;
    positions[idx + 2] = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = maxLife;
    p.maxLife = maxLife;
    colObj.setHex(hex);
    p.r = colObj.r;
    p.g = colObj.g;
    p.b = colObj.b;
    cursor = (cursor + 1) % COUNT;
  };

  return {
    points,
    emitSparks: (origin: THREE.Vector3, colorHex: number, count = 20) => {
      const n = Math.min(COUNT, count);
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.45 + Math.random() * 0.9;
        spawn(
          origin.x,
          origin.y,
          origin.z,
          Math.cos(ang) * spd,
          0.6 + Math.random() * 1.1,
          Math.sin(ang) * spd,
          colorHex,
          0.55 + Math.random() * 0.35
        );
      }
    },
    update: (dt: number, lampOn: boolean, boiling: boolean, mouthWorldPos: THREE.Vector3) => {
      if (lampOn) {
        sparkTimer += dt;
        if (sparkTimer > 0.14) {
          sparkTimer = 0;
          spawn(
            (Math.random() - 0.5) * 0.04,
            -0.38,
            (Math.random() - 0.5) * 0.04,
            (Math.random() - 0.5) * 0.14,
            0.35 + Math.random() * 0.25,
            (Math.random() - 0.5) * 0.14,
            0xfb923c,
            0.45
          );
        }
      }

      if (boiling) {
        steamTimer += dt;
        if (steamTimer > 0.08) {
          steamTimer = 0;
          spawn(
            mouthWorldPos.x + (Math.random() - 0.5) * 0.08,
            mouthWorldPos.y + 0.02,
            mouthWorldPos.z + (Math.random() - 0.5) * 0.08,
            (Math.random() - 0.5) * 0.08,
            0.32 + Math.random() * 0.22,
            (Math.random() - 0.5) * 0.08,
            0xe0f2fe,
            0.95
          );
        }
      }

      for (let i = 0; i < COUNT; i++) {
        const p = particles[i];
        const idx = i * 3;
        if (p.life > 0) {
          p.life -= dt;
          positions[idx] += p.vx * dt;
          positions[idx + 1] += p.vy * dt;
          positions[idx + 2] += p.vz * dt;
          const fade = Math.max(0, p.life / p.maxLife);
          colors[idx] = p.r * fade;
          colors[idx + 1] = p.g * fade;
          colors[idx + 2] = p.b * fade;
        } else {
          positions[idx + 1] = -99;
        }
      }

      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
