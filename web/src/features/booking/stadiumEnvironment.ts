import * as THREE from 'three';

export interface EnvironmentHandles {
  skyUniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uGroundColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uSunIntensity: { value: number };
  };
  sunOrb: THREE.Group;
  sunMat: THREE.MeshBasicMaterial;
  sunHaloMat: THREE.SpriteMaterial;
  moonOrb: THREE.Group;
  moonHaloMat: THREE.SpriteMaterial;
  starsMat: THREE.PointsMaterial;
  cloudGroup: THREE.Group;
  cloudMat: THREE.MeshBasicMaterial;
  windowMat: THREE.MeshBasicMaterial;
  streetGlowMat: THREE.MeshBasicMaterial;
  hillsMat: THREE.MeshStandardMaterial;
  treeFoliageMat: THREE.MeshStandardMaterial;
  updateCrowd: (elapsed: number, cheerIntensity: number) => void;
}

/**
 * Procedural atmospheric sky dome shader with realistic horizon gradient + sun/moon disk glow.
 */
function createAtmosphericSkyDome(scene: THREE.Scene) {
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x06090e) },
    uHorizonColor: { value: new THREE.Color(0x162129) },
    uGroundColor: { value: new THREE.Color(0x0b0e10) },
    uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.5).normalize() },
    uSunColor: { value: new THREE.Color(0xffc98a) },
    uSunIntensity: { value: 0.0 },
  };

  const skyGeo = new THREE.SphereGeometry(56, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunIntensity;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;
        vec3 col;
        if (h >= 0.0) {
          float t = pow(clamp(h, 0.0, 1.0), 0.52);
          col = mix(uHorizonColor, uTopColor, t);
        } else {
          float t = pow(clamp(-h, 0.0, 1.0), 0.45);
          col = mix(uHorizonColor, uGroundColor, t);
        }

        // Soft solar / horizon atmospheric bloom
        if (uSunIntensity > 0.01) {
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float halo = pow(sunDot, 7.0) * 0.42 * uSunIntensity;
          float disk = pow(sunDot, 140.0) * 1.15 * uSunIntensity;
          col += uSunColor * (halo + disk);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);
  return skyUniforms;
}

/**
 * Adds a visible glowing 3D Sun, Night Moon, Twinkling Starfield Dome, and drifting high clouds.
 */
function createCelestialSkyElements(scene: THREE.Scene, glowTex: THREE.CanvasTexture) {
  // 1. Twinkling Starfield Dome (~380 crisp stars across upper hemisphere)
  const starCount = 380;
  const starPos = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const c = new THREE.Color();

  for (let i = 0; i < starCount; i++) {
    const u = Math.sin(i * 12.9898) * 43758.5453;
    const v = Math.sin(i * 78.233) * 43758.5453;
    const f1 = u - Math.floor(u);
    const f2 = v - Math.floor(v);

    const theta = f1 * Math.PI * 2;
    // Place stars above the distant hills (elevation 12°..84°)
    const phi = 0.12 + f2 * 1.25;
    const radius = 50;

    starPos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = radius * Math.cos(phi);
    starPos[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    // Realistic star tint (cool blue-white, pure white, soft warm gold)
    const tint = i % 5 === 0 ? 0xffe4b8 : i % 3 === 0 ? 0xcfe4ff : 0xffffff;
    const brightness = 0.55 + ((i * 37) % 100) / 220;
    c.setHex(tint).multiplyScalar(brightness);
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
  }

  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starsGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

  const starsMat = new THREE.PointsMaterial({
    size: 0.58,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  });
  const stars = new THREE.Points(starsGeo, starsMat);
  scene.add(stars);

  // 2. Luminous 3D Sun Disk + Atmospheric Corona Halo
  const sunOrb = new THREE.Group();
  const sunMat = new THREE.MeshBasicMaterial({
    color: 0xffe0a3,
    transparent: true,
    opacity: 1.0,
    fog: false,
  });
  const sunSphere = new THREE.Mesh(new THREE.SphereGeometry(2.1, 20, 20), sunMat);
  sunOrb.add(sunSphere);

  const sunHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffc67a,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sunHalo = new THREE.Sprite(sunHaloMat);
  sunHalo.scale.set(15, 15, 1);
  sunOrb.add(sunHalo);
  scene.add(sunOrb);

  // 3. Crisp Night Moon + Soft Lunar Halo
  const moonOrb = new THREE.Group();
  const moonSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 18, 18),
    new THREE.MeshBasicMaterial({ color: 0xe6effa, fog: false })
  );
  moonOrb.add(moonSphere);

  const moonHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbcd8ff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.scale.set(8.5, 8.5, 1);
  moonOrb.add(moonHalo);
  moonOrb.position.set(-26, 22, -28);
  scene.add(moonOrb);

  // 4. Soft Drifting High-Altitude Clouds (tinted automatically by Sunrise / Daylight / Golden Hour / Night)
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    fog: false,
  });

  const cloudSeeds: Array<[number, number, number, number]> = [
    [-22, 16, -24, 1.3],
    [6, 18, -28, 1.55],
    [26, 15, -18, 1.2],
    [-28, 17, 10, 1.4],
    [18, 19, 22, 1.35],
    [-8, 16, 26, 1.25],
    [28, 15, 4, 1.15],
  ];

  const puffGeo = new THREE.SphereGeometry(1, 10, 8);
  for (const [cx, cy, cz, sc] of cloudSeeds) {
    const cluster = new THREE.Group();
    const offsets: Array<[number, number, number, number, number]> = [
      [0, 0, 0, 2.8, 0.85],
      [2.1, -0.15, 0.4, 2.1, 0.72],
      [-2.0, -0.1, -0.3, 2.0, 0.7],
      [0.8, 0.35, -0.5, 1.8, 0.65],
    ];
    for (const [ox, oy, oz, rx, ry] of offsets) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(ox * sc, oy * sc, oz * sc);
      puff.scale.set(rx * sc, ry * sc, rx * 0.65 * sc);
      cluster.add(puff);
    }
    cluster.position.set(cx, cy, cz);
    cloudGroup.add(cluster);
  }
  scene.add(cloudGroup);

  return {
    sunOrb,
    sunMat,
    sunHaloMat,
    moonOrb,
    moonHaloMat,
    starsMat,
    cloudGroup,
    cloudMat,
  };
}

/**
 * Generates a realistic soft circular bloom sprite texture for stadium floodlights & streetlamps.
 */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.18, 'rgba(225, 255, 240, 0.65)');
    grad.addColorStop(0.45, 'rgba(155, 235, 198, 0.22)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft tapered volumetric cone texture so stadium floodlight beams dissolve smoothly onto the grass.
 */
export function createBeamGradientTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(0.28, 'rgba(225, 255, 242, 0.36)');
    grad.addColorStop(0.75, 'rgba(180, 245, 215, 0.08)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a subtle radial shadow blade texture for physical 4-way night floodlight shadows.
 */
export function createShadowBladeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 92, 4, 32, 64, 58);
    grad.addColorStop(0.0, 'rgba(3, 8, 6, 0.92)');
    grad.addColorStop(0.55, 'rgba(3, 8, 6, 0.45)');
    grad.addColorStop(1.0, 'rgba(3, 8, 6, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
  }
  return new THREE.CanvasTexture(c);
}

/**
 * Distant Manipur valley mountain/hill silhouette ring surrounding the arena.
 */
function createDistantValleyHills(scene: THREE.Scene): THREE.MeshStandardMaterial {
  const hillsMat = new THREE.MeshStandardMaterial({
    color: 0x16221c,
    roughness: 0.98,
    metalness: 0.0,
    flatShading: true,
  });

  const segments = 64;
  const innerR = 32;
  const outerR = 46;
  const geo = new THREE.RingGeometry(innerR, outerR, segments, 3);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    // Elevate middle/outer ridge into soft undulating Manipur valley hills
    const t = Math.max(0, Math.min(1, (r - innerR) / (outerR - innerR)));
    const ridgeProfile = Math.sin(t * Math.PI);
    const wave =
      Math.sin(angle * 5 + 0.6) * 1.9 +
      Math.cos(angle * 9 - 1.1) * 1.1 +
      Math.sin(angle * 15 + 2.3) * 0.45;
    const height = Math.max(0, (3.2 + wave) * ridgeProfile);
    pos.setY(i, height - 0.15);
  }
  geo.computeVertexNormals();

  const hills = new THREE.Mesh(geo, hillsMat);
  scene.add(hills);
  return hillsMat;
}

/**
 * Surrounding neighborhood buildings, ILSA clubhouse / gym, streetlamps, roads & lush tree belt.
 */
function createSurroundingWorld(
  scene: THREE.Scene,
  glowTex: THREE.CanvasTexture
): {
  windowMat: THREE.MeshBasicMaterial;
  streetGlowMat: THREE.MeshBasicMaterial;
  treeFoliageMat: THREE.MeshStandardMaterial;
} {
  // Subtle neighborhood asphalt road along the West & North perimeter
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.92 });
  const northRoad = new THREE.Mesh(new THREE.PlaneGeometry(54, 3.2), roadMat);
  northRoad.rotation.x = -Math.PI / 2;
  northRoad.position.set(0, -0.005, -12.6);
  const eastRoad = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 46), roadMat);
  eastRoad.rotation.x = -Math.PI / 2;
  eastRoad.position.set(14.5, -0.005, 0);
  scene.add(northRoad, eastRoad);

  // Subtle dashed road center stripes
  const stripeMat = new THREE.MeshBasicMaterial({
    color: 0x6f757d,
    transparent: true,
    opacity: 0.35,
  });
  for (let x = -22; x <= 22; x += 3.2) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.12), stripeMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.004, -12.6);
    scene.add(dash);
  }

  // Materials for neighborhood buildings & clubhouse
  const wallPalette = [0x24282e, 0x2c3037, 0x22262b, 0x32343a, 0x282d2b];
  const wallMats = wallPalette.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.86, metalness: 0.05 })
  );
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x1c242b,
    roughness: 0.65,
    metalness: 0.25,
  });
  const windowMat = new THREE.MeshBasicMaterial({
    color: 0xffdf9e,
    transparent: true,
    opacity: 0.85,
  });

  // Curated ring of realistic buildings (clubhouse/gym nearby + surrounding Imphal residences/shops)
  const buildingSpecs: Array<{
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    rotY?: number;
    pitched?: boolean;
  }> = [
    // Nearby Clubhouse / Sayon Gym pavilion on West end (set back cleanly so 360° camera behind goal is unobstructed)
    { x: -17.2, z: -3.2, w: 3.6, h: 2.8, d: 6.8, pitched: true },
    { x: -17.4, z: 5.4, w: 3.2, h: 2.3, d: 4.2, pitched: false },
    // North side neighborhood across road
    { x: -16.5, z: -17.5, w: 4.8, h: 4.2, d: 4.2 },
    { x: -9.8, z: -17.0, w: 5.4, h: 3.2, d: 3.8, pitched: true },
    { x: -2.6, z: -18.2, w: 4.4, h: 5.2, d: 4.4 },
    { x: 4.6, z: -17.4, w: 5.8, h: 3.6, d: 4.0, pitched: true },
    { x: 11.8, z: -18.0, w: 4.6, h: 4.8, d: 4.2 },
    { x: 20.0, z: -16.2, w: 5.2, h: 3.8, d: 4.8 },
    // East side buildings across road
    { x: 19.6, z: -6.8, w: 4.4, h: 4.6, d: 5.2 },
    { x: 19.8, z: 1.5, w: 4.8, h: 3.4, d: 6.0, pitched: true },
    { x: 19.4, z: 9.8, w: 4.2, h: 5.0, d: 4.6 },
    // South side neighborhood behind south stand
    { x: -15.5, z: 15.8, w: 5.0, h: 4.4, d: 4.2 },
    { x: -7.6, z: 16.2, w: 5.8, h: 3.3, d: 4.0, pitched: true },
    { x: 0.8, z: 16.8, w: 4.6, h: 4.9, d: 4.2 },
    { x: 8.6, z: 16.0, w: 5.4, h: 3.5, d: 4.0, pitched: true },
    { x: 16.2, z: 16.8, w: 4.8, h: 4.1, d: 4.6 },
    // Far West neighborhood
    { x: -20.5, z: -8.5, w: 4.8, h: 4.6, d: 5.0 },
    { x: -21.0, z: 1.2, w: 4.4, h: 3.8, d: 5.6, pitched: true },
    { x: -20.2, z: 10.2, w: 5.0, h: 4.2, d: 4.4 },
  ];

  buildingSpecs.forEach((b, idx) => {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      wallMats[idx % wallMats.length]
    );
    body.position.y = b.h / 2;
    body.receiveShadow = true;
    grp.add(body);

    if (b.pitched) {
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.72, 1.15, 4),
        roofMat
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = b.h + 0.55;
      roof.scale.set(b.w / Math.max(b.w, b.d), 1, b.d / Math.max(b.w, b.d));
      grp.add(roof);
    } else {
      const parapet = new THREE.Mesh(
        new THREE.BoxGeometry(b.w + 0.14, 0.22, b.d + 0.14),
        roofMat
      );
      parapet.position.y = b.h + 0.11;
      grp.add(parapet);
    }

    // Warm lit window strips facing the arena
    const floors = Math.max(1, Math.floor(b.h / 1.55));
    const facingZ = b.z > 0 ? -b.d / 2 - 0.02 : b.d / 2 + 0.02;
    const facingX = b.x > 0 ? -b.w / 2 - 0.02 : b.w / 2 + 0.02;
    const useZFace = Math.abs(b.z) >= Math.abs(b.x) * 0.65;

    for (let f = 0; f < floors; f++) {
      const wy = 1.0 + f * 1.45;
      if (wy > b.h - 0.45) continue;
      for (let wIdx = -1; wIdx <= 1; wIdx++) {
        // Leave realistic unlit rooms
        if ((idx + f * 3 + wIdx * 5) % 4 === 0) continue;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), windowMat);
        if (useZFace) {
          win.position.set(wIdx * (b.w * 0.27), wy, facingZ);
          if (b.z > 0) win.rotation.y = Math.PI;
        } else {
          win.position.set(facingX, wy, wIdx * (b.d * 0.27));
          win.rotation.y = b.x > 0 ? -Math.PI / 2 : Math.PI / 2;
        }
        grp.add(win);
      }
    }

    grp.position.set(b.x, 0, b.z);
    if (b.rotY) grp.rotation.y = b.rotY;
    scene.add(grp);
  });

  // Perimeter High Turf Cage Netting Poles around the arena
  const fencePoleMat = new THREE.MeshStandardMaterial({
    color: 0x2b2f36,
    roughness: 0.7,
    metalness: 0.4,
  });
  const fenceNetMat = new THREE.MeshBasicMaterial({
    color: 0x9aa3ad,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  // End-line ball-stop netting behind both goals
  for (const side of [-1, 1] as const) {
    const netPlane = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 3.0), fenceNetMat);
    netPlane.rotation.y = Math.PI / 2;
    netPlane.position.set(side * 9.8, 1.5, 0);
    scene.add(netPlane);

    for (let z = -5.5; z <= 5.5; z += 2.75) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 3.1, 6), fencePoleMat);
      p.position.set(side * 9.8, 1.55, z);
      scene.add(p);
    }
  }

  // Lush Instanced Trees ringing the arena & neighborhood (~76 multi-canopy trees!)
  const treeCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 76; i++) {
    const angle = (i / 76) * Math.PI * 2 + (i % 3) * 0.04;
    const ring = i % 2 === 0 ? 13.8 : 23.5;
    const jitter = Math.sin(i * 19.7) * 2.2;
    const tx = Math.cos(angle) * (ring + jitter) * 1.15;
    const tz = Math.sin(angle) * (ring + jitter) * 0.92;

    // Keep trees cleanly off the pitch, stands, and roads
    if (Math.abs(tx) < 11.2 && Math.abs(tz) < 9.5) continue;
    if (Math.abs(tz + 12.6) < 2.2) continue;
    if (Math.abs(tx - 14.5) < 2.2) continue;

    const scale = 0.75 + ((Math.sin(i * 7.3) + 1) * 0.5) * 0.75;
    treeCoords.push([tx, tz, scale]);
  }

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.95 });
  const treeFoliageMat = new THREE.MeshStandardMaterial({
    color: 0x1e4028,
    roughness: 0.88,
    flatShading: true,
  });

  const tCount = treeCoords.length;
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.09, 0.15, 1.3, 6),
    trunkMat,
    tCount
  );
  const lowerCanopy = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.95, 0),
    treeFoliageMat,
    tCount
  );
  const upperCanopy = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.68, 0),
    treeFoliageMat,
    tCount
  );

  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const foliageShades = [0x1c3d26, 0x224b2e, 0x183420, 0x295434];

  treeCoords.forEach(([tx, tz, sc], i) => {
    dummy.position.set(tx, 0.65 * sc, tz);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 1.65 * sc, tz);
    dummy.rotation.set(0.1, i * 1.7, 0.08);
    dummy.scale.set(sc * 1.05, sc * 0.92, sc * 1.05);
    dummy.updateMatrix();
    lowerCanopy.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx + 0.14 * sc, 2.35 * sc, tz - 0.1 * sc);
    dummy.rotation.set(-0.1, i * 2.3, 0.12);
    dummy.scale.set(sc * 0.9, sc * 0.88, sc * 0.9);
    dummy.updateMatrix();
    upperCanopy.setMatrixAt(i, dummy.matrix);

    c.setHex(foliageShades[i % foliageShades.length]);
    lowerCanopy.setColorAt(i, c);
    upperCanopy.setColorAt(i, c);
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  lowerCanopy.instanceMatrix.needsUpdate = true;
  upperCanopy.instanceMatrix.needsUpdate = true;
  if (lowerCanopy.instanceColor) lowerCanopy.instanceColor.needsUpdate = true;
  if (upperCanopy.instanceColor) upperCanopy.instanceColor.needsUpdate = true;
  scene.add(trunkInst, lowerCanopy, upperCanopy);

  // Warm Streetlamps along the North & East road
  const streetGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffd79a,
    transparent: true,
    opacity: 0.9,
  });
  const lampPositions: Array<[number, number]> = [
    [-14, -10.8],
    [-4, -10.8],
    [6, -10.8],
    [12.7, -6.5],
    [12.7, 2.5],
    [12.7, 10.0],
  ];

  for (const [lx, lz] of lampPositions) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 3.1, 6), fencePoleMat);
    pole.position.set(lx, 1.55, lz);
    scene.add(pole);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), streetGlowMat);
    bulb.position.set(lx, 3.12, lz);
    scene.add(bulb);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffcf88,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(lx, 3.12, lz);
    halo.scale.set(1.5, 1.5, 1);
    scene.add(halo);
  }

  return { windowMat, streetGlowMat, treeFoliageMat };
}

interface SpectatorMeta {
  x: number;
  y: number;
  z: number;
  phase: number;
  speed: number;
  scaleY: number;
}

function createStadiumStandsAndCrowd(scene: THREE.Scene) {
  const standMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e23,
    roughness: 0.85,
    metalness: 0.1,
  });
  const riserTrimMat = new THREE.MeshStandardMaterial({
    color: 0x262a30,
    roughness: 0.7,
    metalness: 0.2,
  });
  const railAccentMat = new THREE.MeshStandardMaterial({
    color: 0x2bb673,
    roughness: 0.45,
    metalness: 0.15,
  });

  const spectators: SpectatorMeta[] = [];
  const standLength = 15.6;
  const rows = 3;

  for (const side of [-1, 1] as const) {
    const frontAccent = new THREE.Mesh(
      new THREE.BoxGeometry(standLength, 0.06, 0.08),
      railAccentMat
    );
    frontAccent.position.set(0, 0.36, side * 6.26);
    scene.add(frontAccent);

    for (let r = 0; r < rows; r++) {
      const stepH = 0.34 + r * 0.34;
      const stepZ = side * (6.72 + r * 0.58);
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(standLength, stepH, 0.56),
        r % 2 === 0 ? standMat : riserTrimMat
      );
      stepMesh.position.set(0, stepH / 2, stepZ);
      stepMesh.receiveShadow = true;
      scene.add(stepMesh);

      const seatsInRow = 28;
      for (let s = 0; s < seatsInRow; s++) {
        const seed = Math.sin(side * 31.7 + r * 17.3 + s * 11.9) * 43758.5453;
        const frac = seed - Math.floor(seed);
        if (frac < 0.13) continue;

        const u = (s + 0.5) / seatsInRow - 0.5;
        const jitterX = (frac - 0.5) * 0.14;
        const sx = u * (standLength - 0.9) + jitterX;
        const sz = stepZ + (frac - 0.5) * 0.08;

        spectators.push({
          x: sx,
          y: stepH,
          z: sz,
          phase: frac * Math.PI * 2,
          speed: 1.9 + frac * 1.4,
          scaleY: 0.92 + frac * 0.18,
        });
      }
    }

    // Back wall + subtle architectural canopy pillars
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(standLength + 0.2, 1.5, 0.12),
      standMat
    );
    backWall.position.set(0, 0.75, side * (6.72 + rows * 0.58));
    scene.add(backWall);
  }

  const count = spectators.length;
  const torsoGeo = new THREE.CapsuleGeometry(0.11, 0.2, 4, 8);
  const headGeo = new THREE.SphereGeometry(0.088, 8, 8);
  const torsoMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });

  const torsoMesh = new THREE.InstancedMesh(torsoGeo, torsoMat, count);
  const headMesh = new THREE.InstancedMesh(headGeo, headMat, count);
  torsoMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  headMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const fanKitPalette = [
    0x2bb673,
    0x2bb673,
    0xd8dde2,
    0x2a2e35,
    0x373c44,
    0xd99b38,
    0x2d4a6e,
    0x9e3b43,
  ];
  const skinPalette = [0xd4a17a, 0xc7926b, 0xdfb18c, 0xb57f59];
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    color.setHex(fanKitPalette[i % fanKitPalette.length]);
    torsoMesh.setColorAt(i, color);
    color.setHex(skinPalette[i % skinPalette.length]);
    headMesh.setColorAt(i, color);
  }
  if (torsoMesh.instanceColor) torsoMesh.instanceColor.needsUpdate = true;
  if (headMesh.instanceColor) headMesh.instanceColor.needsUpdate = true;
  scene.add(torsoMesh, headMesh);

  const dummy = new THREE.Object3D();

  const updateCrowd = (elapsed: number, cheerIntensity: number) => {
    for (let i = 0; i < count; i++) {
      const sp = spectators[i];
      const wave = Math.max(0, Math.sin(elapsed * 7.5 - sp.x * 0.55 + sp.phase * 0.3));
      const cheerHop = cheerIntensity * wave * 0.22;
      const idleBob = Math.sin(elapsed * sp.speed + sp.phase) * 0.025;
      const yOffset = idleBob + cheerHop;

      dummy.position.set(sp.x, sp.y + 0.19 * sp.scaleY + yOffset, sp.z);
      dummy.rotation.set(
        0,
        sp.z > 0 ? Math.PI : 0,
        Math.sin(elapsed * sp.speed * 0.7 + sp.phase) * 0.05
      );
      dummy.scale.set(1, sp.scaleY, 0.85);
      dummy.updateMatrix();
      torsoMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(sp.x, sp.y + 0.44 * sp.scaleY + yOffset * 1.08, sp.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      headMesh.setMatrixAt(i, dummy.matrix);
    }
    torsoMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
  };

  updateCrowd(0, 0);
  return { updateCrowd };
}

export function buildStadiumEnvironment(
  scene: THREE.Scene,
  glowTex: THREE.CanvasTexture
): EnvironmentHandles {
  const skyUniforms = createAtmosphericSkyDome(scene);
  const celestial = createCelestialSkyElements(scene, glowTex);
  const hillsMat = createDistantValleyHills(scene);
  const { windowMat, streetGlowMat, treeFoliageMat } = createSurroundingWorld(scene, glowTex);
  const { updateCrowd } = createStadiumStandsAndCrowd(scene);

  return {
    skyUniforms,
    ...celestial,
    windowMat,
    streetGlowMat,
    hillsMat,
    treeFoliageMat,
    updateCrowd,
  };
}
