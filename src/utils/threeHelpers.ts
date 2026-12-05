import * as THREE from 'three';

export const isHeadless =
  typeof navigator !== 'undefined' &&
  (Boolean(navigator.webdriver) || /HeadlessChrome/i.test(navigator.userAgent));

/**
 * Creates standard WebGLRenderer with optimal settings for EduVerse 3D
 */
export function createEduRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isHeadless,
    alpha: true,
    powerPreference: 'high-performance',
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(isHeadless ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isHeadless;
  if (!isHeadless) {
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  return renderer;
}

/**
 * Creates standard 3-point studio lighting with warm key and cool fill
 */
export function setupStudioLighting(scene: THREE.Scene, keyColor: number = 0xffffff, accentColor: number = 0x38bdf8): void {
  const ambient = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambient);

  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.6);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(keyColor, 1.2);
  keyLight.position.set(5, 8, 5);
  if (!isHeadless) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(accentColor, 0.8);
  rimLight.position.set(-6, 3, -6);
  scene.add(rimLight);
}

/**
 * Safely dispose a Three.js object hierarchy (meshes, lines, sprites, points, and textures)
 */
export function disposeHierarchy(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const anyChild = child as unknown as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (anyChild.geometry) {
      anyChild.geometry.dispose();
    }
    if (anyChild.material) {
      const mats = Array.isArray(anyChild.material) ? anyChild.material : [anyChild.material];
      mats.forEach((m) => {
        const texMat = m as THREE.Material & { map?: THREE.Texture | null };
        if (texMat.map) {
          texMat.map.dispose();
        }
        m.dispose();
      });
    }
  });
}

/**
 * Creates high-resolution procedural canvas textures for scientific 3D notations,
 * element symbols on spheres, mathematical formulas, and scientific badges.
 */
export function createTextTexture(
  text: string,
  options: {
    fontSize?: number;
    fontFamily?: string;
    textColor?: string;
    bgColor?: string;
    borderColor?: string;
    borderWidth?: number;
    subText?: string;
    subTextColor?: string;
    width?: number;
    height?: number;
    padding?: number;
    noBox?: boolean;
    outlineColor?: string;
  } = {}
): THREE.CanvasTexture {
  const width = options.width || 512;
  const height = options.height || 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  if (!options.noBox && options.bgColor) {
    ctx.fillStyle = options.bgColor;
    if (ctx.roundRect) {
      ctx.roundRect(8, 8, width - 16, height - 16, 24);
    } else {
      ctx.rect(8, 8, width - 16, height - 16);
    }
    ctx.fill();
  }

  if (!options.noBox && options.borderColor) {
    ctx.strokeStyle = options.borderColor;
    ctx.lineWidth = options.borderWidth || 8;
    ctx.stroke();
  }

  const fontSize = options.fontSize || 96;
  const fontFamily = options.fontFamily || "'DejaVu Sans', 'Arial', 'Be Vietnam Pro', system-ui, -apple-system, sans-serif";
  ctx.font = `bold ${fontSize}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const yOffset = options.subText ? height / 2 - fontSize * 0.25 : height / 2;
  if (options.noBox || options.outlineColor) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(6, Math.floor(fontSize * 0.16));
    ctx.strokeStyle = options.outlineColor || 'rgba(15, 23, 42, 0.94)';
    ctx.strokeText(text, width / 2, yOffset);
  }
  ctx.fillStyle = options.textColor || '#ffffff';
  ctx.fillText(text, width / 2, yOffset);

  if (options.subText) {
    const subFontSize = Math.floor(fontSize * 0.42);
    ctx.font = `600 ${subFontSize}px ${fontFamily}`;
    if (options.noBox || options.outlineColor) {
      ctx.lineWidth = Math.max(4, Math.floor(subFontSize * 0.16));
      ctx.strokeStyle = options.outlineColor || 'rgba(15, 23, 42, 0.94)';
      ctx.strokeText(options.subText, width / 2, height / 2 + fontSize * 0.52);
    }
    ctx.fillStyle = options.subTextColor || '#38bdf8';
    ctx.fillText(options.subText, width / 2, height / 2 + fontSize * 0.52);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Creates 3D Sprite with scientific label that always faces the camera
 */
export function createLabelSprite(
  text: string,
  options: {
    fontSize?: number;
    textColor?: string;
    bgColor?: string;
    borderColor?: string;
    borderWidth?: number;
    subText?: string;
    subTextColor?: string;
    width?: number;
    height?: number;
    scale?: [number, number, number];
    noBox?: boolean;
    outlineColor?: string;
  } = {}
): THREE.Sprite {
  const canvasWidth = options.width || 512;
  const canvasHeight = options.height || 256;
  const defaultFontSize = options.subText ? 52 : 72;

  const texture = createTextTexture(text, {
    fontSize: options.fontSize || defaultFontSize,
    textColor: options.textColor || '#ffffff',
    bgColor: options.noBox ? undefined : (options.bgColor || 'rgba(15, 23, 42, 0.85)'),
    borderColor: options.noBox ? undefined : (options.borderColor || '#38bdf8'),
    borderWidth: options.borderWidth ?? 4,
    subText: options.subText,
    subTextColor: options.subTextColor,
    width: canvasWidth,
    height: canvasHeight,
    noBox: options.noBox,
    outlineColor: options.outlineColor,
  });

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });

  const sprite = new THREE.Sprite(mat);
  const s = options.scale || [1.6, 0.8, 1];
  sprite.scale.set(s[0], s[1], s[2]);
  return sprite;
}

/**
 * Creates an authentic Glass / Gemstone material with PBR physical properties
 */
export function createPhysicalGlassMaterial(
  colorHex: number = 0xffffff,
  transmission: number = 0.95,
  roughness: number = 0.08,
  ior: number = 1.52
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: 0.05,
    roughness: roughness,
    transmission: transmission,
    ior: ior,
    thickness: 1.2,
    transparent: true,
    opacity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });
}

/**
 * Creates soft Frosted Glass material according to Golden Rule 3 (transmission=0.85, roughness=0.15, opacity=0.85, ior=1.4)
 */
export function createFrostedGlassMaterial(
  colorHex: number = 0x7dd3fc,
  opacity: number = 0.85
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: colorHex,
    transmission: 0.85,
    roughness: 0.15,
    ior: 1.4,
    transparent: true,
    opacity: opacity,
    thickness: 0.8,
  });
}

/**
 * Creates gentle Matte Metal material (metalness=0.3, roughness=0.5, no blinding glares)
 */
export function createMatteMetalMaterial(
  colorHex: number = 0xe2e8f0,
  emissiveHex: number = 0x000000
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: 0.3,
    roughness: 0.5,
    emissive: emissiveHex,
    emissiveIntensity: 0.1,
  });
}

/**
 * Creates natural matte sphere material for chemistry atoms (roughness=0.6, metalness=0.1, emissive=color, emissiveIntensity=0.15)
 */
export function createMatteAtomMaterial(
  colorHex: number
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: 0.1,
    roughness: 0.6,
    emissive: colorHex,
    emissiveIntensity: 0.15,
  });
}

/**
 * Creates an authentic Polished / Brushed Metallic material
 */
export function createPolishedMetalMaterial(
  colorHex: number = 0xe2e8f0,
  roughness: number = 0.12,
  emissiveHex: number = 0x000000
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: 0.98,
    roughness: roughness,
    emissive: emissiveHex,
    emissiveIntensity: 0.2,
  });
}
