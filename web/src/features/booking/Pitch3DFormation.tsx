import { useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  buildStadiumEnvironment,
  createBeamGradientTexture,
  createGlowSpriteTexture,
  createShadowBladeTexture,
} from './stadiumEnvironment';

export type MatchFormatKey = '5v5' | '6v6' | '7v7';
export type PitchLightingMode = 'sunrise' | 'daylight' | 'golden' | 'night';

interface Pitch3DFormationProps {
  formatKey: MatchFormatKey;
  lightingMode?: PitchLightingMode;
  compact?: boolean;
  heightClass?: string;
  celebrateNonce?: number;
}

const FLOODLIGHT_TOWERS: ReadonlyArray<[number, number]> = [
  [-9.4, -7.2],
  [9.4, -7.2],
  [-9.4, 7.2],
  [9.4, 7.2],
];

interface LightingPreset {
  label: string;
  dotColor: string;
  skyTopHex: number;
  skyHorizonHex: number;
  skyGroundHex: number;
  sunColorHex: number;
  sunGlowIntensity: number;
  fogHex: number;
  fogDensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  keyHex: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  rimHex: number;
  rimIntensity: number;
  apronHex: number;
  hillsHex: number;
  treeTintHex: number;
  floodlightOn: number; // 0 = off, 0.55 = golden warm-up, 1.0 = full 4-corner night LEDs
  ledColorHex: number;
  windowOpacity: number;
  starsOpacity: number;
  sunVisible: number;
  moonVisible: number;
  cloudHex: number;
  cloudOpacity: number;
  exposure: number;
}

const LIGHTING_PRESETS: Record<PitchLightingMode, LightingPreset> = {
  sunrise: {
    label: 'Sunrise · Morning',
    dotColor: '#f3b165',
    skyTopHex: 0x2d4e73,
    skyHorizonHex: 0xf0b27a,
    skyGroundHex: 0x1d2624,
    sunColorHex: 0xffd194,
    sunGlowIntensity: 1.0,
    fogHex: 0x5c6670,
    fogDensity: 0.012,
    hemiSkyHex: 0xffd7b0,
    hemiGroundHex: 0x1d3023,
    hemiIntensity: 1.05,
    keyHex: 0xffc684,
    keyIntensity: 1.75,
    keyPos: [-16, 5.0, -7],
    rimHex: 0x8ab8de,
    rimIntensity: 0.6,
    apronHex: 0x1c2422,
    hillsHex: 0x283a36,
    treeTintHex: 0x284e32,
    floodlightOn: 0.0,
    ledColorHex: 0x565c66,
    windowOpacity: 0.18,
    starsOpacity: 0.14,
    sunVisible: 1.0,
    moonVisible: 0.0,
    cloudHex: 0xffd7b3,
    cloudOpacity: 0.34,
    exposure: 1.14,
  },
  daylight: {
    label: 'Daylight · Afternoon',
    dotColor: '#e7c86b',
    skyTopHex: 0x2b6cb0,
    skyHorizonHex: 0xa6d1f2,
    skyGroundHex: 0x2a3b30,
    sunColorHex: 0xfff8e6,
    sunGlowIntensity: 0.75,
    fogHex: 0x8bb6d9,
    fogDensity: 0.0085,
    hemiSkyHex: 0xd9eeff,
    hemiGroundHex: 0x2d5436,
    hemiIntensity: 1.25,
    keyHex: 0xfffdf5,
    keyIntensity: 2.05,
    keyPos: [5, 18, 6],
    rimHex: 0xb0d7ff,
    rimIntensity: 0.55,
    apronHex: 0x232b26,
    hillsHex: 0x345542,
    treeTintHex: 0x2c5c36,
    floodlightOn: 0.0,
    ledColorHex: 0x626a73,
    windowOpacity: 0.04,
    starsOpacity: 0.0,
    sunVisible: 1.0,
    moonVisible: 0.0,
    cloudHex: 0xf4f8fc,
    cloudOpacity: 0.42,
    exposure: 1.16,
  },
  golden: {
    label: 'Golden hour · Evening',
    dotColor: '#eb8c4c',
    skyTopHex: 0x23243b,
    skyHorizonHex: 0xd9733d,
    skyGroundHex: 0x1a1514,
    sunColorHex: 0xff8c3b,
    sunGlowIntensity: 1.15,
    fogHex: 0x52342a,
    fogDensity: 0.0135,
    hemiSkyHex: 0xf7a468,
    hemiGroundHex: 0x1a1e18,
    hemiIntensity: 0.96,
    keyHex: 0xff9142,
    keyIntensity: 1.8,
    keyPos: [16, 3.8, -5],
    rimHex: 0x6f5a8c,
    rimIntensity: 0.55,
    apronHex: 0x191817,
    hillsHex: 0x262124,
    treeTintHex: 0x1e3824,
    floodlightOn: 0.48,
    ledColorHex: 0xfff1d0,
    windowOpacity: 0.68,
    starsOpacity: 0.28,
    sunVisible: 1.0,
    moonVisible: 0.15,
    cloudHex: 0xffa66b,
    cloudOpacity: 0.36,
    exposure: 1.14,
  },
  night: {
    label: 'Night · 4-Tower Floodlights',
    dotColor: '#2bb673',
    skyTopHex: 0x05070b,
    skyHorizonHex: 0x111a22,
    skyGroundHex: 0x090c0e,
    sunColorHex: 0x99d9bc,
    sunGlowIntensity: 0.0,
    fogHex: 0x0c1116,
    fogDensity: 0.016,
    hemiSkyHex: 0x9fd9be,
    hemiGroundHex: 0x0c1410,
    hemiIntensity: 0.72,
    keyHex: 0xeafff4,
    keyIntensity: 0.75,
    keyPos: [0, 16, 0],
    rimHex: 0x67b892,
    rimIntensity: 0.35,
    apronHex: 0x101315,
    hillsHex: 0x0d1417,
    treeTintHex: 0x142b1c,
    floodlightOn: 1.0,
    ledColorHex: 0xf8fffc,
    windowOpacity: 0.92,
    starsOpacity: 0.95,
    sunVisible: 0.0,
    moonVisible: 1.0,
    cloudHex: 0x1c2630,
    cloudOpacity: 0.14,
    exposure: 1.15,
  },
};

const FORMATION_COORDS: Record<MatchFormatKey, Array<[number, number]>> = {
  '5v5': [
    [-7.1, 0.0],
    [-4.2, -2.2],
    [-4.2, 2.2],
    [-2.0, 0.0],
    [-0.75, 0.0],
  ],
  '6v6': [
    [-7.2, 0.0],
    [-4.6, -2.35],
    [-4.6, 2.35],
    [-2.35, -2.55],
    [-2.35, 2.55],
    [-0.8, 0.0],
  ],
  '7v7': [
    [-7.3, 0.0],
    [-4.9, -2.95],
    [-5.15, 0.0],
    [-4.9, 2.95],
    [-2.5, -1.85],
    [-2.5, 1.85],
    [-0.8, 0.0],
  ],
};

const CAMERA_DISTANCE: Record<MatchFormatKey, { radius: number; height: number }> = {
  '5v5': { radius: 14.2, height: 9.6 },
  '6v6': { radius: 15.2, height: 10.4 },
  '7v7': { radius: 16.2, height: 11.2 },
};

interface PlayerRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  contactShadow: THREE.Mesh;
  quadShadows: THREE.Mesh[]; // 4 real directional floodlight shadows (1 per corner mast!)
  team: 'home' | 'away';
  slotIndex: number;
  active: boolean;
  targetPos: THREE.Vector3;
  currentScale: number;
  targetScale: number;
  stridePhase: number;
  baseFacing: number;
}

function createTurfPitchTexture(): {
  colorTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 320;
  const bCtx = bumpCanvas.getContext('2d');

  if (ctx) {
    const stripeCount = 12;
    const stripeW = canvas.width / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#173f27' : '#1e4e31';
      ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
    }

    // Subtle artificial turf blade & rubber crumb speckle
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let i = 0; i < 6500; i++) {
      ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 1.5);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    for (let i = 0; i < 4500; i++) {
      ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 1.5);
    }

    const padX = 48;
    const padY = 40;
    const pw = canvas.width - padX * 2;
    const ph = canvas.height - padY * 2;
    const midX = canvas.width / 2;
    const midY = canvas.height / 2;

    ctx.strokeStyle = 'rgba(240, 246, 242, 0.88)';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeRect(padX, padY, pw, ph);

    ctx.beginPath();
    ctx.moveTo(midX, padY);
    ctx.lineTo(midX, padY + ph);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(midX, midY, 76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(240, 246, 242, 0.92)';
    ctx.beginPath();
    ctx.arc(midX, midY, 5, 0, Math.PI * 2);
    ctx.fill();

    const penW = 136;
    const penH = 290;
    const sixW = 54;
    const sixH = 148;

    ctx.strokeRect(padX, midY - penH / 2, penW, penH);
    ctx.strokeRect(padX, midY - sixH / 2, sixW, sixH);
    ctx.beginPath();
    ctx.arc(padX + 98, midY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(padX + 98, midY, 64, -0.68, 0.68);
    ctx.stroke();

    ctx.strokeRect(padX + pw - penW, midY - penH / 2, penW, penH);
    ctx.strokeRect(padX + pw - sixW, midY - sixH / 2, sixW, sixH);
    ctx.beginPath();
    ctx.arc(padX + pw - 98, midY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(padX + pw - 98, midY, 64, Math.PI - 0.68, Math.PI + 0.68);
    ctx.stroke();

    const cornerR = 18;
    ctx.beginPath();
    ctx.arc(padX, padY, cornerR, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX + pw, padY, cornerR, Math.PI / 2, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX + pw, padY + ph, cornerR, Math.PI, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX, padY + ph, cornerR, Math.PI * 1.5, Math.PI * 2);
    ctx.stroke();
  }

  if (bCtx) {
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, bumpCanvas.width, bumpCanvas.height);
    for (let i = 0; i < 8000; i++) {
      const shade = Math.random() > 0.5 ? '#9c9c9c' : '#646464';
      bCtx.fillStyle = shade;
      bCtx.fillRect(Math.random() * bumpCanvas.width, Math.random() * bumpCanvas.height, 2, 2);
    }
  }

  const colorTex = new THREE.CanvasTexture(canvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = 8;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.anisotropy = 4;

  return { colorTex, bumpTex };
}

function createGoalNetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);
    ctx.strokeStyle = 'rgba(235, 240, 238, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 64; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 64);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(64, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createGoalPost(side: -1 | 1, netTex: THREE.CanvasTexture): THREE.Group {
  const goal = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xf1f4f6,
    roughness: 0.28,
    metalness: 0.18,
  });
  const netMat = new THREE.MeshBasicMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const goalW = 3.0;
  const goalH = 1.25;
  const goalD = 0.85;
  const r = 0.055;

  const postGeo = new THREE.CylinderGeometry(r, r, goalH, 10);
  const leftPost = new THREE.Mesh(postGeo, postMat);
  leftPost.position.set(0, goalH / 2, -goalW / 2);
  const rightPost = new THREE.Mesh(postGeo, postMat);
  rightPost.position.set(0, goalH / 2, goalW / 2);

  const crossbarGeo = new THREE.CylinderGeometry(r, r, goalW + r * 2, 10);
  crossbarGeo.rotateX(Math.PI / 2);
  const crossbar = new THREE.Mesh(crossbarGeo, postMat);
  crossbar.position.set(0, goalH, 0);

  const backX = side * goalD;
  const backNet = new THREE.Mesh(new THREE.PlaneGeometry(goalW, goalH), netMat);
  backNet.rotation.y = Math.PI / 2;
  backNet.position.set(backX, goalH / 2, 0);

  const topNet = new THREE.Mesh(new THREE.PlaneGeometry(goalD, goalW), netMat);
  topNet.rotation.x = Math.PI / 2;
  topNet.position.set(backX / 2, goalH, 0);

  const sideNetGeo = new THREE.PlaneGeometry(goalD, goalH);
  const sideNetL = new THREE.Mesh(sideNetGeo, netMat);
  sideNetL.position.set(backX / 2, goalH / 2, -goalW / 2);
  const sideNetR = new THREE.Mesh(sideNetGeo, netMat);
  sideNetR.position.set(backX / 2, goalH / 2, goalW / 2);

  goal.add(leftPost, rightPost, crossbar, backNet, topNet, sideNetL, sideNetR);
  goal.position.set(side * 8.15, 0, 0);
  return goal;
}

interface FloodlightHandles {
  group: THREE.Group;
  ledMat: THREE.MeshBasicMaterial;
  beamMat: THREE.MeshBasicMaterial;
  glowSpriteMat: THREE.SpriteMaterial;
  pointLight: THREE.PointLight;
}

function createFloodlightTower(
  x: number,
  z: number,
  glowTex: THREE.CanvasTexture,
  beamTex: THREE.CanvasTexture
): FloodlightHandles {
  const tower = new THREE.Group();
  tower.position.set(x, 0, z);

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.55,
    metalness: 0.55,
  });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xf8fffc });

  // Tapered mast
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.12, 5.1, 8), poleMat);
  pole.position.y = 2.55;
  tower.add(pole);

  // Aim head directly DOWNWARD toward the turf in world space
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 0.16), poleMat);
  bar.position.y = 5.15;
  tower.add(bar);
  tower.updateMatrixWorld(true);
  bar.lookAt(x * 0.25, 0.0, z * 0.25);

  const ledPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.25), ledMat);
  ledPanel.position.set(0, 0, 0.085);
  bar.add(ledPanel);

  // Realistic soft lens-bloom halo around LED head
  const glowSpriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xeafff5,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowSprite = new THREE.Sprite(glowSpriteMat);
  glowSprite.position.set(0, 5.18, 0);
  glowSprite.scale.set(2.8, 2.8, 1);
  tower.add(glowSprite);

  // Volumetric light cone pointing STRICTLY FORWARD & DOWNWARD (+Z of bar) onto the green turf!
  const beamGeo = new THREE.ConeGeometry(2.8, 7.6, 20, 1, true);
  beamGeo.translate(0, -3.8, 0);
  beamGeo.rotateX(-Math.PI / 2); // Maps -Y -> +Z so beam projects DOWN toward pitch!
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    color: 0xe6fff2,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(0, 0, 0.1);
  bar.add(beam);

  // Real corner PointLight illuminating turf, jerseys & stands from this mast's direction!
  const pointLight = new THREE.PointLight(0xf0fff7, 18, 28, 1.35);
  pointLight.position.set(x * 0.82, 5.2, z * 0.82);

  return { group: tower, ledMat, beamMat, glowSpriteMat, pointLight };
}

function createPlayerModel(
  team: 'home' | 'away',
  slotIndex: number,
  shadowBladeTex: THREE.CanvasTexture
): PlayerRig {
  const isGk = slotIndex === 0;
  const jerseyColor = isGk
    ? team === 'home'
      ? 0xd99b38
      : 0x3b82f6
    : team === 'home'
      ? 0x2bb673
      : 0xededee;
  const shortsColor = isGk ? 0x16181c : team === 'home' ? 0x111513 : 0x23262b;
  const sockColor = isGk ? 0x202329 : team === 'home' ? 0x2bb673 : 0xd0d4da;
  const skinColor = 0xd6a580;

  const jerseyMat = new THREE.MeshStandardMaterial({ color: jerseyColor, roughness: 0.48 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: shortsColor, roughness: 0.62 });
  const sockMat = new THREE.MeshStandardMaterial({ color: sockColor, roughness: 0.58 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.4 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1918, roughness: 0.8 });

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Soft ground contact shadow directly under boots
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 14),
    new THREE.MeshBasicMaterial({
      color: 0x040806,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.012;
  root.add(contactShadow);

  // 4-Way Physical Stadium Floodlight Shadow Blades (1 per corner tower -> realistic X-shadow at Night!)
  const bladeGeo = new THREE.PlaneGeometry(0.46, 1.38);
  bladeGeo.rotateX(-Math.PI / 2);
  // Shift pivot to player's feet so shadow stretches outward away from each floodlight mast
  bladeGeo.translate(0, 0, 0.58);

  const quadShadows: THREE.Mesh[] = [];
  for (let k = 0; k < 4; k++) {
    const bladeMat = new THREE.MeshBasicMaterial({
      map: shadowBladeTex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.y = 0.014 + k * 0.001;
    root.add(blade);
    quadShadows.push(blade);
  }

  // Torso (Jersey) + subtle collar trim
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.24, 6, 10), jerseyMat);
  torso.position.y = 0.72;
  torso.scale.set(1.08, 1.0, 0.76);
  torso.castShadow = true;
  body.add(torso);

  // Pelvis / Shorts
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.14, 10), shortsMat);
  pelvis.position.y = 0.5;
  pelvis.scale.set(1.05, 1, 0.78);
  body.add(pelvis);

  // Head + Hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 12), skinMat);
  head.position.y = 1.04;
  head.castShadow = true;
  body.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat
  );
  hair.position.y = 1.055;
  hair.rotation.x = -0.18;
  body.add(hair);

  // Articulated Legs
  const buildLeg = (xOffset: number) => {
    const hip = new THREE.Group();
    hip.position.set(xOffset, 0.46, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.2, 8), shortsMat);
    thigh.position.y = -0.1;
    hip.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.22, 8), sockMat);
    shin.position.y = -0.3;
    hip.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.15), bootMat);
    boot.position.set(0, -0.43, 0.03);
    hip.add(boot);

    return hip;
  };

  const leftLeg = buildLeg(-0.075);
  const rightLeg = buildLeg(0.075);
  body.add(leftLeg, rightLeg);

  // Articulated Arms
  const buildArm = (xOffset: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOffset, 0.84, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.14, 8), jerseyMat);
    sleeve.position.y = -0.07;
    shoulder.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.2, 8), skinMat);
    forearm.position.y = -0.22;
    shoulder.add(forearm);

    return shoulder;
  };

  const leftArm = buildArm(-0.2);
  const rightArm = buildArm(0.2);
  body.add(leftArm, rightArm);

  const baseFacing = team === 'home' ? Math.PI / 2 : -Math.PI / 2;
  body.rotation.y = baseFacing;

  return {
    root,
    body,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    contactShadow,
    quadShadows,
    team,
    slotIndex,
    active: false,
    targetPos: new THREE.Vector3(),
    currentScale: 0.001,
    targetScale: 0.001,
    stridePhase: Math.random() * Math.PI * 2,
    baseFacing,
  };
}

function normalizeAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function Pitch3DFormation({
  formatKey,
  lightingMode = 'night',
  compact = false,
  heightClass,
  celebrateNonce = 0,
}: Pitch3DFormationProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const formatRef = useRef<MatchFormatKey>(formatKey);
  const lightingRef = useRef<PitchLightingMode>(lightingMode);
  const celebrateRef = useRef<number>(celebrateNonce);
  const spinRemainingRef = useRef<number>(0);
  const resetViewRef = useRef<boolean>(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    formatRef.current = formatKey;
  }, [formatKey]);

  useEffect(() => {
    lightingRef.current = lightingMode;
  }, [lightingMode]);

  useEffect(() => {
    if (celebrateNonce > 0) {
      celebrateRef.current = celebrateNonce;
    }
  }, [celebrateNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 440, container.clientHeight || 250);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const initialLight = LIGHTING_PRESETS[lightingRef.current];
    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(initialLight.fogHex, initialLight.fogDensity);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(
      36,
      (container.clientWidth || 440) / (container.clientHeight || 250),
      0.1,
      110
    );

    // Dynamic ambient + directional sun lighting
    const hemi = new THREE.HemisphereLight(
      initialLight.hemiSkyHex,
      initialLight.hemiGroundHex,
      initialLight.hemiIntensity
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(initialLight.keyHex, initialLight.keyIntensity);
    keyLight.position.set(...initialLight.keyPos);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 45;
    const d = 13;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initialLight.rimHex, initialLight.rimIntensity);
    rimLight.position.set(-10, 8, -8);
    scene.add(rimLight);

    // Wide surrounding valley ground apron
    const apronMat = new THREE.MeshStandardMaterial({
      color: initialLight.apronHex,
      roughness: 0.94,
    });
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.03;
    apron.receiveShadow = true;
    scene.add(apron);

    // Main mowed artificial turf pitch with realistic micro-grain bump texture
    const { colorTex: pitchTex, bumpTex: pitchBumpTex } = createTurfPitchTexture();
    const pitchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(18.0, 11.4),
      new THREE.MeshStandardMaterial({
        map: pitchTex,
        bumpMap: pitchBumpTex,
        bumpScale: 0.045,
        roughness: 0.82,
        metalness: 0.03,
      })
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    scene.add(pitchMesh);

    // Perimeter touchline boards
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.7 });
    const northBoard = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.32, 0.14), boardMat);
    northBoard.position.set(0, 0.16, -6.2);
    const southBoard = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.32, 0.14), boardMat);
    southBoard.position.set(0, 0.16, 6.2);
    scene.add(northBoard, southBoard);

    // Goalposts + nets
    const netTex = createGoalNetTexture();
    scene.add(createGoalPost(-1, netTex), createGoalPost(1, netTex));

    // Shared soft glow, volumetric beam & 4-way shadow textures
    const glowTex = createGlowSpriteTexture();
    const beamTex = createBeamGradientTexture();
    const shadowBladeTex = createShadowBladeTexture();

    // 4 Corner Stadium Floodlights (real corner PointLights + bloom halos + downward volumetric beam cones)
    const floodlights: FloodlightHandles[] = FLOODLIGHT_TOWERS.map(([tx, tz]) =>
      createFloodlightTower(tx, tz, glowTex, beamTex)
    );
    for (const fl of floodlights) {
      fl.ledMat.color.setHex(initialLight.ledColorHex);
      fl.beamMat.opacity = initialLight.floodlightOn * 0.24;
      fl.glowSpriteMat.opacity = initialLight.floodlightOn * 0.85;
      fl.pointLight.intensity = initialLight.floodlightOn * 22;
      scene.add(fl.group, fl.pointLight);
    }

    // Build atmospheric Sky Dome, Manipur Valley Hills, Clubhouse, Buildings, Trees, Roads & Cheering Crowd!
    const env = buildStadiumEnvironment(scene, glowTex);
    env.skyUniforms.uTopColor.value.setHex(initialLight.skyTopHex);
    env.skyUniforms.uHorizonColor.value.setHex(initialLight.skyHorizonHex);
    env.skyUniforms.uGroundColor.value.setHex(initialLight.skyGroundHex);
    env.skyUniforms.uSunColor.value.setHex(initialLight.sunColorHex);
    env.skyUniforms.uSunIntensity.value = initialLight.sunGlowIntensity;
    env.skyUniforms.uSunDir.value.set(...initialLight.keyPos).normalize();
    env.windowMat.opacity = initialLight.windowOpacity;
    env.streetGlowMat.opacity = Math.max(0.15, initialLight.windowOpacity);
    env.hillsMat.color.setHex(initialLight.hillsHex);
    env.treeFoliageMat.color.setHex(initialLight.treeTintHex);
    env.starsMat.opacity = initialLight.starsOpacity;
    env.cloudMat.color.setHex(initialLight.cloudHex);
    env.cloudMat.opacity = initialLight.cloudOpacity;
    env.sunOrb.visible = initialLight.sunVisible > 0.02;
    env.moonOrb.visible = initialLight.moonVisible > 0.02;

    // Match ball at center kickoff spot
    const ball = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.18, 1),
      new THREE.MeshStandardMaterial({
        color: 0xf4f6f7,
        roughness: 0.35,
        metalness: 0.05,
        flatShading: true,
      })
    );
    ball.position.set(0, 0.18, 0);
    ball.castShadow = true;
    scene.add(ball);

    // 14 articulated 3D footballers with 4-way night floodlight shadows
    const players: PlayerRig[] = [];
    for (const team of ['home', 'away'] as const) {
      for (let i = 0; i < 7; i++) {
        const rig = createPlayerModel(team, i, shadowBladeTex);
        rig.root.position.set(team === 'home' ? -2.2 - i * 0.6 : 2.2 + i * 0.6, 0, 5.7);
        rig.root.scale.setScalar(0.001);
        scene.add(rig.root);
        players.push(rig);
      }
    }

    const applyFormation = (fmt: MatchFormatKey, immediate: boolean) => {
      const coords = FORMATION_COORDS[fmt];
      const count = coords.length;

      for (const p of players) {
        const isActive = p.slotIndex < count;
        const wasActive = p.active;
        p.active = isActive;

        if (isActive) {
          const [hx, hz] = coords[p.slotIndex];
          const tx = p.team === 'home' ? hx : -hx;
          const tz = p.team === 'home' ? hz : -hz;
          p.targetPos.set(tx, 0, tz);
          p.targetScale = 1.0;

          if (immediate) {
            p.root.position.copy(p.targetPos);
            p.currentScale = 1.0;
            p.root.scale.setScalar(1.0);
          } else if (!wasActive) {
            p.root.position.set(tx * 0.7, 0, tz >= 0 ? 5.65 : -5.65);
            p.currentScale = 0.2;
          }
        } else {
          const benchZ = p.root.position.z >= 0 ? 5.75 : -5.75;
          p.targetPos.set(p.root.position.x * 0.85, 0, benchZ);
          p.targetScale = 0.001;
          if (immediate) {
            p.root.position.copy(p.targetPos);
            p.currentScale = 0.001;
            p.root.scale.setScalar(0.001);
          }
        }
      }
    };

    let lastAppliedFormat: MatchFormatKey = formatRef.current;
    applyFormation(lastAppliedFormat, true);

    // Full free-view OrbitControls: 360° orbit, vertical tilt (ground-level to bird's-eye), pinch/wheel zoom, and pan!
    const initCam = CAMERA_DISTANCE[lastAppliedFormat];
    camera.position.set(0, initCam.height, initCam.radius);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.45, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.screenSpacePanning = false;
    controls.rotateSpeed = 0.78;
    controls.zoomSpeed = 0.9;
    controls.panSpeed = 0.75;
    controls.minDistance = 6.2;
    controls.maxDistance = 30.0;
    controls.minPolarAngle = 0.14; // Near overhead tactical bird's-eye view
    controls.maxPolarAngle = Math.PI / 2 - 0.06; // Low dramatic touchline eye-level view without clipping underground
    controls.update();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let userInteracting = false;
    let resumeOrbitAt = 0;
    let idleOrbitVel = 0;
    const onControlStart = () => {
      userInteracting = true;
      idleOrbitVel = 0;
      spinRemainingRef.current = 0; // Hand control immediately to user on drag/pinch
    };
    const onControlEnd = () => {
      userInteracting = false;
      resumeOrbitAt = performance.now() + 2400; // Resume slow idle orbit cleanly after user pauses
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    let crowdCheer = 0.35;
    let lastCelebrateNonce = celebrateRef.current;
    let currentFloodlightLevel = initialLight.floodlightOn;
    let currentSunVisible = initialLight.sunVisible;
    let currentMoonVisible = initialLight.moonVisible;
    let currentStarsBase = initialLight.starsOpacity;
    const tmpColor = new THREE.Color();
    const tmpPos = new THREE.Vector3();
    const offsetVec = new THREE.Vector3();
    const spherical = new THREE.Spherical();
    let rafId = 0;
    let elapsed = 0;
    let prevTime = performance.now();

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (!isVisible) {
        prevTime = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      elapsed += dt;

      if (formatRef.current !== lastAppliedFormat) {
        lastAppliedFormat = formatRef.current;
        applyFormation(lastAppliedFormat, false);
        crowdCheer = 1.0;
      }

      if (celebrateRef.current !== lastCelebrateNonce) {
        lastCelebrateNonce = celebrateRef.current;
        crowdCheer = 1.4;
        spinRemainingRef.current = Math.PI * 2;
      }

      if (resetViewRef.current) {
        resetViewRef.current = false;
        const goal = CAMERA_DISTANCE[lastAppliedFormat];
        controls.target.set(0, 0.45, 0);
        camera.position.set(0, goal.height, goal.radius);
      }

      // Smoothly transition full stadium environment (Sky Dome, Hills, Buildings, Trees, Sun & 4 Floodlights)
      const lightGoal = LIGHTING_PRESETS[lightingRef.current];
      const lightLerp = 1 - Math.exp(-dt * 3.8);

      tmpColor.setHex(lightGoal.skyTopHex);
      env.skyUniforms.uTopColor.value.lerp(tmpColor, lightLerp);
      tmpColor.setHex(lightGoal.skyHorizonHex);
      env.skyUniforms.uHorizonColor.value.lerp(tmpColor, lightLerp);
      tmpColor.setHex(lightGoal.skyGroundHex);
      env.skyUniforms.uGroundColor.value.lerp(tmpColor, lightLerp);
      tmpColor.setHex(lightGoal.sunColorHex);
      env.skyUniforms.uSunColor.value.lerp(tmpColor, lightLerp);
      env.skyUniforms.uSunIntensity.value +=
        (lightGoal.sunGlowIntensity - env.skyUniforms.uSunIntensity.value) * lightLerp;

      tmpColor.setHex(lightGoal.fogHex);
      fog.color.lerp(tmpColor, lightLerp);
      fog.density += (lightGoal.fogDensity - fog.density) * lightLerp;

      tmpColor.setHex(lightGoal.hemiSkyHex);
      hemi.color.lerp(tmpColor, lightLerp);
      tmpColor.setHex(lightGoal.hemiGroundHex);
      hemi.groundColor.lerp(tmpColor, lightLerp);
      hemi.intensity += (lightGoal.hemiIntensity - hemi.intensity) * lightLerp;

      tmpColor.setHex(lightGoal.keyHex);
      keyLight.color.lerp(tmpColor, lightLerp);
      keyLight.intensity += (lightGoal.keyIntensity - keyLight.intensity) * lightLerp;
      tmpPos.set(...lightGoal.keyPos);
      keyLight.position.lerp(tmpPos, lightLerp);
      env.skyUniforms.uSunDir.value.copy(keyLight.position).normalize();

      tmpColor.setHex(lightGoal.rimHex);
      rimLight.color.lerp(tmpColor, lightLerp);
      rimLight.intensity += (lightGoal.rimIntensity - rimLight.intensity) * lightLerp;

      tmpColor.setHex(lightGoal.apronHex);
      apronMat.color.lerp(tmpColor, lightLerp);
      tmpColor.setHex(lightGoal.hillsHex);
      env.hillsMat.color.lerp(tmpColor, lightLerp);
      tmpColor.setHex(lightGoal.treeTintHex);
      env.treeFoliageMat.color.lerp(tmpColor, lightLerp);

      env.windowMat.opacity += (lightGoal.windowOpacity - env.windowMat.opacity) * lightLerp;
      env.streetGlowMat.opacity = Math.max(0.15, env.windowMat.opacity);

      // Update Sun, Moon, Twinkling Stars & Gently Drifting Clouds!
      currentSunVisible += (lightGoal.sunVisible - currentSunVisible) * lightLerp;
      env.sunOrb.visible = currentSunVisible > 0.02;
      if (env.sunOrb.visible) {
        env.sunOrb.position.copy(env.skyUniforms.uSunDir.value).multiplyScalar(44);
        tmpColor.setHex(lightGoal.sunColorHex);
        env.sunMat.color.lerp(tmpColor, lightLerp);
        env.sunHaloMat.color.lerp(tmpColor, lightLerp);
        env.sunMat.opacity = currentSunVisible;
        env.sunHaloMat.opacity = currentSunVisible * 0.85;
      }

      currentMoonVisible += (lightGoal.moonVisible - currentMoonVisible) * lightLerp;
      env.moonOrb.visible = currentMoonVisible > 0.02;
      env.moonHaloMat.opacity = currentMoonVisible * 0.45;

      currentStarsBase += (lightGoal.starsOpacity - currentStarsBase) * lightLerp;
      const starTwinkle = 0.9 + Math.sin(elapsed * 2.2) * 0.1;
      env.starsMat.opacity = currentStarsBase * starTwinkle;

      tmpColor.setHex(lightGoal.cloudHex);
      env.cloudMat.color.lerp(tmpColor, lightLerp);
      env.cloudMat.opacity += (lightGoal.cloudOpacity - env.cloudMat.opacity) * lightLerp;
      env.cloudGroup.rotation.y = elapsed * 0.008;

      renderer.toneMappingExposure +=
        (lightGoal.exposure - renderer.toneMappingExposure) * lightLerp;

      currentFloodlightLevel += (lightGoal.floodlightOn - currentFloodlightLevel) * lightLerp;
      tmpColor.setHex(lightGoal.ledColorHex);
      for (const fl of floodlights) {
        fl.ledMat.color.lerp(tmpColor, lightLerp);
        fl.beamMat.opacity = currentFloodlightLevel * 0.24;
        fl.glowSpriteMat.opacity = currentFloodlightLevel * 0.88;
        fl.pointLight.intensity = currentFloodlightLevel * 22;
      }

      // Crowd wave animation
      crowdCheer *= Math.exp(-dt * 1.15);
      env.updateCrowd(elapsed, crowdCheer);

      // Smooth 360° cinematic spin when triggered, else gentle mobile-game idle auto-orbit
      if (!userInteracting && spinRemainingRef.current > 0.001) {
        idleOrbitVel = 0;
        const stepAngle = Math.min(spinRemainingRef.current, dt * 1.9);
        spinRemainingRef.current -= stepAngle;
        offsetVec.copy(camera.position).sub(controls.target);
        spherical.setFromVector3(offsetVec);
        spherical.theta += stepAngle;
        offsetVec.setFromSpherical(spherical);
        camera.position.copy(controls.target).add(offsetVec);
      } else if (!prefersReducedMotion && !userInteracting && performance.now() >= resumeOrbitAt) {
        // Silky-smooth mobile-game lobby orbit (~1 slow 360° loop every 55s) with ease-in ramp
        const targetVel = 0.115;
        idleOrbitVel += (targetVel - idleOrbitVel) * (1 - Math.exp(-dt * 1.8));
        offsetVec.copy(camera.position).sub(controls.target);
        spherical.setFromVector3(offsetVec);
        spherical.theta += idleOrbitVel * dt;
        offsetVec.setFromSpherical(spherical);
        camera.position.copy(controls.target).add(offsetVec);
      }

      // Clamp pan target softly inside the stadium neighborhood so user never gets lost
      controls.target.x = Math.max(-12, Math.min(12, controls.target.x));
      controls.target.z = Math.max(-10, Math.min(10, controls.target.z));
      controls.target.y = Math.max(0.1, Math.min(3.5, controls.target.y));
      controls.update();

      ball.rotation.y = elapsed * 0.65;
      ball.rotation.x = Math.sin(elapsed * 0.9) * 0.12;

      const posFactor = 1 - Math.exp(-dt * 5.2);
      const scaleFactor = 1 - Math.exp(-dt * 7.5);
      const rotFactor = 1 - Math.exp(-dt * 9.0);

      // Update every footballer + real 4-way geometric stadium floodlight shadows!
      for (const p of players) {
        const dx = p.targetPos.x - p.root.position.x;
        const dz = p.targetPos.z - p.root.position.z;
        const dist = Math.hypot(dx, dz);

        p.root.position.x += dx * posFactor;
        p.root.position.z += dz * posFactor;

        p.currentScale += (p.targetScale - p.currentScale) * scaleFactor;
        const clampedScale = Math.max(0.001, p.currentScale);
        p.root.scale.setScalar(clampedScale);
        p.root.visible = clampedScale > 0.02;

        if (!p.root.visible) continue;

        const isRunning = dist > 0.08;
        if (isRunning) {
          const moveAngle = Math.atan2(dx, dz);
          p.body.rotation.y += normalizeAngleDelta(p.body.rotation.y, moveAngle) * rotFactor;

          const runIntensity = Math.min(1, dist * 0.85);
          p.stridePhase += dt * (11 + runIntensity * 5);
          const swing = Math.sin(p.stridePhase) * 0.72 * runIntensity;

          p.leftLeg.rotation.x = swing;
          p.rightLeg.rotation.x = -swing;
          p.leftArm.rotation.x = -swing * 0.85;
          p.rightArm.rotation.x = swing * 0.85;
          p.body.position.y = Math.abs(Math.cos(p.stridePhase)) * 0.07 * runIntensity;
          p.body.rotation.x = 0.14 * runIntensity;
        } else {
          p.body.rotation.y += normalizeAngleDelta(p.body.rotation.y, p.baseFacing) * rotFactor;
          p.leftLeg.rotation.x *= 1 - posFactor;
          p.rightLeg.rotation.x *= 1 - posFactor;
          p.leftArm.rotation.x *= 1 - posFactor;
          p.rightArm.rotation.x *= 1 - posFactor;
          p.body.rotation.x *= 1 - posFactor;
          p.body.position.y = Math.sin(elapsed * 2.8 + p.stridePhase) * 0.018;
        }

        // Project 4 real floodlight shadows radiating away from all 4 corner towers!
        const showQuad = currentFloodlightLevel > 0.02;
        for (let k = 0; k < 4; k++) {
          const blade = p.quadShadows[k];
          blade.visible = showQuad;
          if (!showQuad) continue;

          const [tx, tz] = FLOODLIGHT_TOWERS[k];
          const vx = p.root.position.x - tx;
          const vz = p.root.position.z - tz;
          const towerDist = Math.hypot(vx, vz);

          // Orient shadow directly opposite the floodlight tower
          blade.rotation.y = Math.atan2(vx, vz);
          // Stretch length realistically with distance from tower (farther = slightly longer shadow)
          const stretch = Math.min(1.55, Math.max(0.65, towerDist / 11.5));
          blade.scale.set(0.95, 1, stretch);

          // Closer floodlights cast stronger shadows; farther ones softer
          const proximity = Math.max(0.32, 1.15 - towerDist / 24);
          const mat = blade.material as THREE.MeshBasicMaterial;
          mat.opacity = currentFloodlightLevel * 0.44 * proximity;
        }
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();

      pitchTex.dispose();
      pitchBumpTex.dispose();
      netTex.dispose();
      glowTex.dispose();
      beamTex.dispose();
      shadowBladeTex.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="flex h-[220px] items-center justify-center rounded-xl border border-white/[0.08] bg-[#111214] text-xs text-[#7c7f87]">
        3D pitch preview unavailable on this device
      </div>
    );
  }

  const activeLightingMeta = LIGHTING_PRESETS[lightingMode];

  const resolvedHeight =
    heightClass || (compact ? 'h-[195px] sm:h-[240px]' : 'h-[215px] sm:h-[265px]');

  return (
    <div
      className={`relative ${resolvedHeight} w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#111214] select-none touch-none`}
    >
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing touch-none" />

      {/* Top-left squad legend */}
      <div className="pointer-events-none absolute top-2.5 left-3 flex items-center gap-2 rounded-md border border-white/[0.08] bg-[#111214]/75 backdrop-blur-sm px-2 py-1 text-[10px] text-[#a1a3a8]">
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2bb673]" />
          Home
        </span>
        <span className="text-white/20">·</span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#ededee]" />
          Away
        </span>
      </div>

      {/* Top-right live environment lighting indicator */}
      <div className="pointer-events-none absolute top-2.5 right-3 inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#111214]/75 backdrop-blur-sm px-2 py-1 text-[10px] text-[#ededee]">
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: activeLightingMeta.dotColor }}
        />
        <span>{activeLightingMeta.label}</span>
      </div>

      <button
        type="button"
        onClick={() => {
          spinRemainingRef.current = Math.PI * 2;
        }}
        className="absolute bottom-2.5 right-3 inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#111214]/80 hover:bg-[#1c1e22] backdrop-blur-sm px-2.5 py-1 text-[10px] font-medium text-[#d4d5d8] hover:text-[#ededee] transition-colors cursor-pointer"
        title="Spin camera 360 degrees"
      >
        <RotateCw className="w-3 h-3 text-[#2bb673]" strokeWidth={1.75} />
        <span className="font-mono-num">360°</span>
      </button>

      <div className="pointer-events-none absolute bottom-2.5 left-3 rounded-md border border-white/[0.08] bg-[#111214]/75 backdrop-blur-sm px-2 py-0.5 text-[10px] text-[#7c7f87]">
        Drag · Tilt · Pinch zoom
      </div>
    </div>
  );
}
