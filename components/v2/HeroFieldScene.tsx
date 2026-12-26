"use client";

export interface HeroFieldOptions {
  isDark: boolean;
  reducedMotion: boolean;
}

export interface HeroFieldEngine {
  resize: (width: number, height: number, dpr: number) => void;
  setSafeTop: (safeTopY: number) => void;
  setTheme: (isDark: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  setScrollProgress: (progress: number, immediate?: boolean) => void;
  setPointer: (x: number, y: number, active: boolean) => void;
  triggerPulse: (x: number, y: number, opts?: { subtle?: boolean; countForEgg?: boolean }) => void;
  start: () => void;
  stop: () => void;
  renderStatic: () => void;
  destroy: () => void;
}

interface PulseWave {
  active: boolean;
  x: number;
  y: number;
  startTime: number;
  duration: number;
  maxRadius: number;
  strength: number;
}

interface OrbitDef {
  radiusScale: number;
  eccentricity: number;
  tiltX: number;
  tiltZ: number;
  yaw: number;
  speed: number;
  phase: number;
  lineAlpha: number;
  satSize: number;
  trailLen: number;
  hasTwin: boolean;
}

interface StarDef {
  nx: number;
  ny: number;
  size: number;
  phase: number;
  speed: number;
  cross: boolean;
}

interface SpriteBank {
  cobalt: HTMLCanvasElement;
  ice: HTMLCanvasElement;
  pearl: HTMLCanvasElement;
  beacon: HTMLCanvasElement;
}

const ORBITS: readonly OrbitDef[] = [
  {
    // Primary grazing halo orbit cresting cleanly above the horizon & dipping behind the flanks
    radiusScale: 1.068,
    eccentricity: 0.03,
    tiltX: 1.24,
    tiltZ: -0.16,
    yaw: 0.24,
    speed: 0.14,
    phase: 1.22,
    lineAlpha: 0.3,
    satSize: 3.1,
    trailLen: 0.42,
    hasTwin: false,
  },
  {
    // Front-sweeping inclined relay orbit crossing over the lit dot matrix & diving behind the limb
    radiusScale: 1.13,
    eccentricity: 0.055,
    tiltX: -1.16,
    tiltZ: 0.28,
    yaw: -0.34,
    speed: -0.105,
    phase: -1.28,
    lineAlpha: 0.22,
    satSize: 2.6,
    trailLen: 0.34,
    hasTwin: true,
  },
  {
    // Wide outer architectural arc adding spatial depth & sweeping diagonally across the sky
    radiusScale: 1.245,
    eccentricity: 0.045,
    tiltX: -1.32,
    tiltZ: -0.32,
    yaw: 0.46,
    speed: 0.072,
    phase: -1.86,
    lineAlpha: 0.14,
    satSize: 2.15,
    trailLen: 0.28,
    hasTwin: false,
  },
];

// Deterministic PRNG so star positions & micro-variations stay curated and hydration-safe
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function makeGlowSprite(
  size: number,
  stops: ReadonlyArray<readonly [number, string]>,
): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const gctx = off.getContext("2d");
  if (!gctx) return off;
  const half = size * 0.5;
  const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, size, size);
  return off;
}

function createSprites(): SpriteBank {
  return {
    cobalt: makeGlowSprite(24, [
      [0, "rgba(128, 184, 255, 0.96)"],
      [0.24, "rgba(59, 130, 246, 0.65)"],
      [0.58, "rgba(35, 72, 214, 0.18)"],
      [1, "rgba(35, 56, 201, 0)"],
    ]),
    ice: makeGlowSprite(24, [
      [0, "rgba(232, 246, 255, 1)"],
      [0.22, "rgba(147, 197, 253, 0.78)"],
      [0.56, "rgba(59, 130, 246, 0.22)"],
      [1, "rgba(37, 99, 235, 0)"],
    ]),
    pearl: makeGlowSprite(28, [
      [0, "rgba(255, 255, 255, 1)"],
      [0.2, "rgba(206, 234, 255, 0.88)"],
      [0.5, "rgba(96, 165, 250, 0.3)"],
      [1, "rgba(37, 99, 235, 0)"],
    ]),
    beacon: makeGlowSprite(40, [
      [0, "rgba(255, 255, 255, 1)"],
      [0.14, "rgba(219, 241, 255, 0.94)"],
      [0.36, "rgba(96, 165, 250, 0.44)"],
      [0.7, "rgba(37, 99, 235, 0.12)"],
      [1, "rgba(37, 99, 235, 0)"],
    ]),
  };
}

function createLightSprites(): SpriteBank {
  return {
    cobalt: makeGlowSprite(24, [
      [0, "rgba(35, 56, 201, 0.85)"],
      [0.28, "rgba(59, 130, 246, 0.42)"],
      [0.62, "rgba(96, 165, 250, 0.12)"],
      [1, "rgba(35, 56, 201, 0)"],
    ]),
    ice: makeGlowSprite(24, [
      [0, "rgba(35, 56, 201, 0.75)"],
      [0.26, "rgba(59, 130, 246, 0.36)"],
      [0.6, "rgba(147, 197, 253, 0.12)"],
      [1, "rgba(37, 99, 235, 0)"],
    ]),
    pearl: makeGlowSprite(28, [
      [0, "rgba(29, 78, 216, 0.92)"],
      [0.24, "rgba(59, 130, 246, 0.48)"],
      [0.56, "rgba(96, 165, 250, 0.16)"],
      [1, "rgba(37, 99, 235, 0)"],
    ]),
    beacon: makeGlowSprite(40, [
      [0, "rgba(35, 56, 201, 0.9)"],
      [0.18, "rgba(59, 130, 246, 0.52)"],
      [0.44, "rgba(96, 165, 250, 0.22)"],
      [0.74, "rgba(147, 197, 253, 0.06)"],
      [1, "rgba(35, 56, 201, 0)"],
    ]),
  };
}

function generateStars(count: number): StarDef[] {
  const rand = mulberry32(20260419);
  const stars: StarDef[] = [];
  let attempts = 0;
  while (stars.length < count && attempts < 240) {
    attempts++;
    const nx = 0.04 + rand() * 0.92;
    const ny = 0.06 + rand() * 0.56;
    // Keep the central headline reading corridor calm and uncluttered
    const inTitleBox = nx > 0.27 && nx < 0.73 && ny > 0.19 && ny < 0.53;
    if (inTitleBox && rand() < 0.88) continue;
    stars.push({
      nx,
      ny,
      size: 0.9 + rand() * 1.35,
      phase: rand() * Math.PI * 2,
      speed: 0.45 + rand() * 0.85,
      cross: rand() > 0.56,
    });
  }
  return stars;
}

/**
 * Generates an architecturally ordered spherical dot lattice (parallels & meridians)
 * packed in a flat Float32Array: [ux, uy, uz, ringNorm, seed] per dot (stride 5).
 */
function buildSphereLattice(width: number): { data: Float32Array; count: number } {
  const isCompact = width < 640;
  const isMedium = width < 1024;
  // Dense architectural geodesic lattice (~2x finer resolution for rich near-to-far perspective)
  const numLat = isCompact ? 56 : isMedium ? 74 : 94;
  const maxLon = isCompact ? 126 : isMedium ? 166 : 212;

  const temp: number[] = [];
  const rand = mulberry32(908172);

  for (let i = 1; i < numLat; i++) {
    // Polar angle phi from near north pole to near south pole
    const v = i / numLat;
    const phi = 0.06 * Math.PI + v * 0.88 * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    // Optically uniform geodesic density along each parallel circle
    const ringDots = Math.max(24, Math.round(maxLon * (0.18 + 0.82 * sinPhi)));
    const stagger = (i & 1) * (Math.PI / ringDots);

    for (let j = 0; j < ringDots; j++) {
      const lam = (j / ringDots) * Math.PI * 2 + stagger;
      const ux = sinPhi * Math.cos(lam);
      const uy = -cosPhi;
      const uz = sinPhi * Math.sin(lam);
      temp.push(ux, uy, uz, v, rand());
    }
  }

  return {
    data: new Float32Array(temp),
    count: temp.length / 5,
  };
}

const DOT_BUCKETS = 24;
const BUCKET_CAP = 1024;

function buildDotPalette(): string[] {
  const styles: string[] = new Array(DOT_BUCKETS);
  for (let b = 0; b < DOT_BUCKETS; b++) {
    const u = b / (DOT_BUCKETS - 1);
    let rC: number;
    let gC: number;
    let bC: number;
    if (u < 0.42) {
      const k = u / 0.42;
      rC = Math.round(24 + k * 24);
      gC = Math.round(58 + k * 58);
      bC = Math.round(150 + k * 90);
    } else if (u < 0.8) {
      const k = (u - 0.42) / 0.38;
      rC = Math.round(48 + k * 92);
      gC = Math.round(116 + k * 88);
      bC = Math.round(240 + k * 15);
    } else {
      const k = (u - 0.8) / 0.2;
      rC = Math.round(140 + k * 88);
      gC = Math.round(204 + k * 40);
      bC = 255;
    }
    const alpha = 0.14 + Math.pow(u, 0.85) * 0.74;
    styles[b] = `rgba(${rC},${gC},${bC},${alpha.toFixed(3)})`;
  }
  return styles;
}

function buildLightDotPalette(): string[] {
  const styles: string[] = new Array(DOT_BUCKETS);
  for (let b = 0; b < DOT_BUCKETS; b++) {
    const u = b / (DOT_BUCKETS - 1);
    let rC: number;
    let gC: number;
    let bC: number;
    if (u < 0.45) {
      const k = u / 0.45;
      rC = Math.round(126 - k * 58);
      gC = Math.round(148 - k * 54);
      bC = Math.round(202 + k * 16);
    } else if (u < 0.82) {
      const k = (u - 0.45) / 0.37;
      rC = Math.round(68 - k * 33);
      gC = Math.round(94 - k * 38);
      bC = Math.round(218 - k * 17);
    } else {
      const k = (u - 0.82) / 0.18;
      rC = Math.round(35 - k * 13);
      gC = Math.round(56 - k * 18);
      bC = Math.round(201 - k * 25);
    }
    const alpha = 0.16 + Math.pow(u, 0.88) * 0.74;
    styles[b] = `rgba(${rC},${gC},${bC},${alpha.toFixed(3)})`;
  }
  return styles;
}

export function createHeroFieldEngine(
  canvas: HTMLCanvasElement,
  initial: HeroFieldOptions,
): HeroFieldEngine {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) {
    return {
      resize: () => {},
      setSafeTop: () => {},
      setTheme: () => {},
      setReducedMotion: () => {},
      setScrollProgress: () => {},
      setPointer: () => {},
      triggerPulse: () => {},
      start: () => {},
      stop: () => {},
      renderStatic: () => {},
      destroy: () => {},
    };
  }

  const darkSprites = createSprites();
  const lightSprites = createLightSprites();
  const stars = generateStars(24);
  const darkDotPalette = buildDotPalette();
  const lightDotPalette = buildLightDotPalette();
  const bucketCoords: Float32Array[] = Array.from(
    { length: DOT_BUCKETS },
    () => new Float32Array(BUCKET_CAP * 3),
  );
  const bucketCounts = new Uint16Array(DOT_BUCKETS);

  let width = 1280;
  let height = 820;
  let safeTopY = 0;
  let dpr = 1;
  let isDark = initial.isDark;
  let reducedMotion = initial.reducedMotion;

  let lattice = buildSphereLattice(width);
  let latticeBucket = 2; // 0 compact, 1 medium, 2 desktop

  // Smooth interactive state
  let scrollTarget = 0;
  let scrollSmooth = 0;

  const ptr = {
    tx: 0.5,
    ty: 0.45,
    tActive: 0,
    x: 0.5,
    y: 0.45,
    active: 0,
  };

  // Fixed ring buffer of signal pulses (zero runtime allocations)
  const pulses: PulseWave[] = Array.from({ length: 5 }, () => ({
    active: false,
    x: 0,
    y: 0,
    startTime: -10,
    duration: 2.1,
    maxRadius: 680,
    strength: 1,
  }));
  let pulseCursor = 0;

  // Non-blocking Easter Egg: 3 sky taps/clicks within 2.4s trigger harmonic alignment
  const tapTimes: number[] = [];
  let resonanceStart = -10;
  const RESONANCE_DURATION = 2.6;

  // Reusable orbit satellite screen positions for harmonic chord drawing
  const satScreenX = new Float32Array(ORBITS.length);
  const satScreenY = new Float32Array(ORBITS.length);
  const satVisible = new Uint8Array(ORBITS.length);

  // Reusable silhouette points (72 segments)
  const SIL_STEPS = 72;
  const silX = new Float32Array(SIL_STEPS + 1);
  const silY = new Float32Array(SIL_STEPS + 1);

  let rafId = 0;
  let running = false;
  let elapsed = 4.2; // Curated initial phase for immediate aesthetic balance
  let lastNow = performance.now();

  const updateLatticeForWidth = (w: number) => {
    const bucket = w < 640 ? 0 : w < 1024 ? 1 : 2;
    if (bucket !== latticeBucket) {
      latticeBucket = bucket;
      lattice = buildSphereLattice(w);
    }
  };

  const computeCameraAndSphere = (p: number) => {
    const narrow = width < 640;
    const intermediate = !narrow && width <= 900;
    const R = clamp(narrow ? width * 0.94 : width * 0.62, 330, 880);
    const fov = clamp(Math.max(width, height) * 0.86, 620, 1180);

    // Scroll pulls the horizon gently closer and opens its curved perspective
    const scrollEased = smoothstep(0, 1.15, p);
    const Zc = R * (narrow ? 0.34 : 0.28) - scrollEased * R * 0.14;

    // Guarantee clean 50-75px desktop clearance below CTA buttons while preserving mobile framing
    let restApexY = height * (narrow ? 0.665 : 0.635);
    if (safeTopY > 0) {
      if (narrow) {
        restApexY = Math.min(height * 0.74, Math.max(restApexY, safeTopY + 46));
      } else {
        const minGap = intermediate ? 56 : 62;
        const maxGap = intermediate ? 72 : 74;
        const minApex = safeTopY + minGap;
        const maxApex = Math.min(height * 0.74, safeTopY + maxGap);
        restApexY = clamp(restApexY, minApex, Math.max(minApex, maxApex));
        restApexY = Math.min(restApexY, height * 0.745);
      }
    }

    // Gentle upward horizon glide paired with upward content parallax so buttons & limb never collide
    const apexY = restApexY - scrollEased * height * 0.046;
    const tanGamma = (apexY - height * 0.5) / fov;
    const gamma = Math.atan(tanGamma);
    const cosG = Math.cos(gamma);
    const sinG = Math.sin(gamma);

    // Exact analytic sphere center Y so the perspective tangent limb hits apexY cleanly
    const Yc = (R + (fov + Zc) * sinG) / cosG;

    return { R, fov, Yc, Zc, apexY, scrollEased };
  };

  const isOccludedBySphere = (
    px: number,
    py: number,
    pz: number,
    fov: number,
    Yc: number,
    Zc: number,
    R: number,
  ): boolean => {
    // Camera sits at (0, 0, -fov). Point is (px, py, pz).
    const dx = px;
    const dy = py;
    const dz = pz + fov;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 1e-4) return false;
    const inv = 1 / dist;
    const rx = dx * inv;
    const ry = dy * inv;
    const rz = dz * inv;

    const ocY = Yc;
    const ocZ = fov + Zc;
    const tClosest = ocY * ry + ocZ * rz;
    if (tClosest <= 0 || tClosest >= dist) return false;

    const ocSq = ocY * ocY + ocZ * ocZ;
    const perpSq = ocSq - tClosest * tClosest;
    return perpSq < R * R * 0.992;
  };

  const evalOrbitPoint = (
    orbit: OrbitDef,
    angle: number,
    R: number,
    scrollEased: number,
    ptrTiltX: number,
    ptrTiltY: number,
  ): [number, number, number] => {
    const a = R * orbit.radiusScale;
    const b = a * (1 - orbit.eccentricity);
    const ox = Math.cos(angle) * a;
    const oz = Math.sin(angle) * b;

    // Apply orbital inclination + subtle scroll & pointer depth tilt
    const tx = orbit.tiltX + scrollEased * 0.14 + ptrTiltX * 0.6;
    const tz = orbit.tiltZ + ptrTiltY * 0.4;
    const ty = orbit.yaw;

    // Rotate around X
    const cX = Math.cos(tx);
    const sX = Math.sin(tx);
    const y1 = -oz * sX;
    const z1 = oz * cX;

    // Rotate around Z
    const cZ = Math.cos(tz);
    const sZ = Math.sin(tz);
    const x2 = ox * cZ - y1 * sZ;
    const y2 = ox * sZ + y1 * cZ;

    // Rotate around Y
    const cY = Math.cos(ty);
    const sY = Math.sin(ty);
    const x3 = x2 * cY + z1 * sY;
    const z3 = -x2 * sY + z1 * cY;

    return [x3, y2, z3];
  };

  const drawFrame = (t: number) => {
    ctx.clearRect(0, 0, width, height);

    const { R, fov, Yc, Zc, apexY, scrollEased } = computeCameraAndSphere(scrollSmooth);
    const halfW = width * 0.5;
    const halfH = height * 0.5;
    const ptrPx = ptr.x * width;
    const ptrPy = ptr.y * height;

    // Active harmonic resonance intensity (0..1)
    const resAge = t - resonanceStart;
    const resEnv =
      resAge >= 0 && resAge < RESONANCE_DURATION
        ? Math.sin((resAge / RESONANCE_DURATION) * Math.PI)
        : 0;
    const resSweepX = resAge >= 0 && resAge < RESONANCE_DURATION ? resAge / RESONANCE_DURATION : -1;

    // Light azimuth responds subtly to cursor & scroll
    const lightX = 0.14 + (ptr.x - 0.5) * 0.42 * ptr.active + Math.sin(t * 0.18) * 0.08;
    const lightY = -0.82;
    const lightZ = 0.54;
    const lLen = Math.hypot(lightX, lightY, lightZ);
    const lx = lightX / lLen;
    const ly = lightY / lLen;
    const lz = lightZ / lLen;

    // Compute exact 3D tangent-cone silhouette polygon once for occlusion + rim glow
    const D = Math.hypot(Yc, fov + Zc);
    const wy = Yc / D;
    const wz = (fov + Zc) / D;
    const cShift = (R * R) / D;
    const silCy = Yc - wy * cShift;
    const silCz = Zc - wz * cShift;
    const silR = R * Math.sqrt(Math.max(0.01, 1 - (R * R) / (D * D)));

    for (let i = 0; i <= SIL_STEPS; i++) {
      const ang = (i / SIL_STEPS) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const px = silR * ca;
      const py = silCy + wz * silR * sa;
      const pz = silCz - wy * silR * sa;
      const scale = fov / Math.max(120, fov + pz);
      silX[i] = halfW + px * scale;
      silY[i] = halfH + py * scale;
    }

    const sprites = isDark ? darkSprites : lightSprites;
    const dotPalette = isDark ? darkDotPalette : lightDotPalette;

    // ------------------------------------------------------------------
    // LAYER 1: Celestial Backdrop Glow & Atmospheric Scattering
    // ------------------------------------------------------------------
    const glowCenterX = halfW + (ptr.x - 0.5) * width * 0.14 * ptr.active;
    const glowCenterY = apexY + Math.min(140, height * 0.15);

    ctx.save();
    // Horizon aura behind planet limb (deep cobalt nebula in dark mode, daylight azure in light mode)
    const skyBloomR = Math.max(width * 0.62, 540);
    const skyBloom = ctx.createRadialGradient(
      glowCenterX,
      glowCenterY,
      20,
      glowCenterX,
      glowCenterY,
      skyBloomR,
    );
    const bloomBoost = 1 + scrollEased * 0.28 + resEnv * 0.25;
    if (isDark) {
      skyBloom.addColorStop(0, `rgba(56, 132, 255, ${(0.28 * bloomBoost).toFixed(3)})`);
      skyBloom.addColorStop(0.28, `rgba(35, 84, 224, ${(0.17 * bloomBoost).toFixed(3)})`);
      skyBloom.addColorStop(0.58, "rgba(18, 36, 98, 0.07)");
      skyBloom.addColorStop(1, "rgba(7, 9, 15, 0)");
    } else {
      skyBloom.addColorStop(0, `rgba(59, 130, 246, ${(0.11 * bloomBoost).toFixed(3)})`);
      skyBloom.addColorStop(0.32, `rgba(35, 56, 201, ${(0.055 * bloomBoost).toFixed(3)})`);
      skyBloom.addColorStop(0.62, "rgba(147, 197, 253, 0.025)");
      skyBloom.addColorStop(1, "rgba(250, 250, 249, 0)");
    }
    ctx.fillStyle = skyBloom;
    ctx.fillRect(0, 0, width, height);

    // Subtle pointer ambient aura in upper sky
    if (ptr.active > 0.01) {
      const pGrad = ctx.createRadialGradient(ptrPx, ptrPy, 4, ptrPx, ptrPy, 210);
      if (isDark) {
        pGrad.addColorStop(0, `rgba(96, 165, 250, ${(0.11 * ptr.active).toFixed(3)})`);
        pGrad.addColorStop(0.5, `rgba(37, 99, 235, ${(0.04 * ptr.active).toFixed(3)})`);
        pGrad.addColorStop(1, "rgba(37, 99, 235, 0)");
      } else {
        pGrad.addColorStop(0, `rgba(35, 56, 201, ${(0.06 * ptr.active).toFixed(3)})`);
        pGrad.addColorStop(0.5, `rgba(59, 130, 246, ${(0.025 * ptr.active).toFixed(3)})`);
        pGrad.addColorStop(1, "rgba(35, 56, 201, 0)");
      }
      ctx.fillStyle = pGrad;
      ctx.fillRect(ptrPx - 210, ptrPy - 210, 420, 420);
    }
    ctx.restore();

    // ------------------------------------------------------------------
    // LAYER 2: Architectural Micro-Dot Grid & Sparse Celestial Star Glints
    // ------------------------------------------------------------------
    const gridSpacing = width < 640 ? 34 : 30;
    const parallaxY = -scrollSmooth * 46;
    const offsetX = ((width % gridSpacing) * 0.5) + (ptr.x - 0.5) * -8 * ptr.active;
    const offsetY = ((parallaxY % gridSpacing) + gridSpacing) % gridSpacing;
    const gridMaxY = Math.min(height, apexY + 190);

    for (let gx = offsetX; gx < width; gx += gridSpacing) {
      for (let gy = offsetY; gy < gridMaxY; gy += gridSpacing) {
        // Gentle mask: calmest behind central headline, crisper along flanks & near horizon
        const dxCenter = (gx - halfW) / (width * 0.36);
        const dyTitle = (gy - height * 0.34) / (height * 0.24);
        const titleClear = smoothstep(0.45, 1.35, Math.hypot(dxCenter, dyTitle));
        const edgeFade = smoothstep(0, 80, gy) * (1 - smoothstep(gridMaxY - 120, gridMaxY, gy));
        const horizonLift = smoothstep(apexY - 220, apexY + 40, gy);

        let alpha = (0.055 + 0.088 * titleClear + 0.075 * horizonLift) * edgeFade;
        let shiftX = 0;
        let shiftY = 0;
        let radius = 0.8;
        let bright = 0;

        // Pointer magnetic lens on background grid
        if (ptr.active > 0.01) {
          const pdx = gx - ptrPx;
          const pdy = gy - ptrPy;
          const pDist = Math.hypot(pdx, pdy);
          if (pDist < 165 && pDist > 0.5) {
            const inf = Math.pow(1 - pDist / 165, 2) * ptr.active;
            const pull = inf * 2.6;
            shiftX -= (pdx / pDist) * pull;
            shiftY -= (pdy / pDist) * pull;
            alpha += inf * 0.28;
            radius += inf * 0.65;
            bright += inf * 0.8;
          }
        }

        // Click / tap signal pulse illumination across background dots
        for (let k = 0; k < pulses.length; k++) {
          const pw = pulses[k];
          if (!pw.active) continue;
          const age = t - pw.startTime;
          if (age < 0 || age > pw.duration) continue;
          const prog = age / pw.duration;
          const waveR = prog * pw.maxRadius;
          const dist = Math.hypot(gx - pw.x, gy - pw.y);
          const band = Math.abs(dist - waveR);
          if (band < 44) {
            const env = (1 - band / 44) * Math.pow(1 - prog, 1.2) * pw.strength;
            alpha += env * 0.42;
            radius += env * 0.75;
            bright += env;
          }
        }

        if (alpha < 0.015) continue;
        const clampedA = Math.min(0.85, alpha);
        if (isDark) {
          if (bright > 0.35) {
            ctx.fillStyle = `rgba(186, 224, 255, ${clampedA.toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(154, 186, 245, ${clampedA.toFixed(3)})`;
          }
        } else {
          if (bright > 0.35) {
            ctx.fillStyle = `rgba(35, 56, 201, ${Math.min(0.72, clampedA * 1.15).toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(58, 86, 178, ${(clampedA * 0.92).toFixed(3)})`;
          }
        }
        const px = gx + shiftX;
        const py = gy + shiftY;
        if (radius <= 1.05) {
          const d = radius * 1.9;
          ctx.fillRect(px - d * 0.5, py - d * 0.5, d, d);
        } else {
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Sparse delicate celestial star glints (deep background parallax)
    const starShiftY = -scrollSmooth * 18;
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const sx = st.nx * width + (ptr.x - 0.5) * -4 * ptr.active;
      const sy = st.ny * height + starShiftY;
      if (sy < 6 || sy > apexY + 30) continue;

      const twinkle = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
      const a = twinkle * (0.48 + resEnv * 0.35);

      if (st.cross && st.size > 1.35) {
        const arm = st.size * (3.1 + twinkle * 1.6);
        ctx.strokeStyle = isDark
          ? `rgba(214, 234, 255, ${(a * 0.62).toFixed(3)})`
          : `rgba(35, 56, 201, ${(a * 0.34).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }

      const sprSize = st.size * 6.5;
      ctx.globalAlpha = clamp(a * (isDark ? 0.9 : 0.45), 0, 1);
      ctx.drawImage(sprites.ice, sx - sprSize * 0.5, sy - sprSize * 0.5, sprSize, sprSize);
    }
    ctx.globalAlpha = 1;

    // Expanding translucent signal wave rings in sky
    for (let k = 0; k < pulses.length; k++) {
      const pw = pulses[k];
      if (!pw.active) continue;
      const age = t - pw.startTime;
      if (age < 0 || age > pw.duration) {
        pw.active = false;
        continue;
      }
      const prog = age / pw.duration;
      const eased = 1 - Math.pow(1 - prog, 2.2);
      const rad = eased * pw.maxRadius;
      const alpha = Math.pow(1 - prog, 1.55) * 0.32 * pw.strength;
      if (alpha > 0.008 && rad > 2) {
        ctx.beginPath();
        ctx.arc(pw.x, pw.y, rad, 0, Math.PI * 2);
        ctx.strokeStyle = isDark
          ? `rgba(147, 197, 253, ${alpha.toFixed(3)})`
          : `rgba(35, 56, 201, ${(alpha * 0.95).toFixed(3)})`;
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }
    }

    // Helper to render either back-side (behind planet) or front-side (over planet) orbital arcs
    const ptrTiltX = (ptr.y - 0.5) * 0.055 * ptr.active;
    const ptrTiltY = (ptr.x - 0.5) * 0.07 * ptr.active;
    // Exact silhouette tangent-plane depth along camera->sphere axis w = (0, wy, wz)
    const silPlaneDepth = D - cShift;

    const drawOrbitsPass = (frontPass: boolean) => {
      const orbitSteps = width < 640 ? 96 : 136;

      for (let oi = 0; oi < ORBITS.length; oi++) {
        const orbit = ORBITS[oi];
        ctx.beginPath();
        let penDown = false;

        for (let s = 0; s <= orbitSteps; s++) {
          const ang = (s / orbitSteps) * Math.PI * 2;
          const [ox, oy, oz] = evalOrbitPoint(orbit, ang, R, scrollEased, ptrTiltX, ptrTiltY);
          const wx = ox;
          const wyWorld = Yc + oy;
          const wzWorld = Zc + oz;
          const denom = fov + wzWorld;
          if (denom < 120) {
            penDown = false;
            continue;
          }

          const occluded = isOccludedBySphere(wx, wyWorld, wzWorld, fov, Yc, Zc, R);
          if (occluded) {
            penDown = false;
            continue;
          }

          // Projection along camera->sphere axis determines exact front vs behind-limb pass
          const axialDepth = wyWorld * wy + denom * wz;
          const isFront = axialDepth <= silPlaneDepth;
          if (frontPass !== isFront) {
            penDown = false;
            continue;
          }

          const sc = fov / denom;
          const sx = halfW + wx * sc;
          const sy = halfH + wyWorld * sc;

          if (sy > height + 60 || sx < -120 || sx > width + 120) {
            penDown = false;
            continue;
          }

          if (!penDown) {
            ctx.moveTo(sx, sy);
            penDown = true;
          } else {
            ctx.lineTo(sx, sy);
          }
        }

        const baseA = orbit.lineAlpha * (frontPass ? 1 : 0.52) * (1 + resEnv * 0.75);
        if (isDark) {
          ctx.strokeStyle = frontPass
            ? `rgba(156, 206, 255, ${Math.min(0.7, baseA).toFixed(3)})`
            : `rgba(82, 134, 240, ${Math.min(0.46, baseA).toFixed(3)})`;
        } else {
          ctx.strokeStyle = frontPass
            ? `rgba(35, 56, 201, ${Math.min(0.45, baseA * 0.92).toFixed(3)})`
            : `rgba(98, 122, 184, ${Math.min(0.32, baseA * 0.78).toFixed(3)})`;
        }
        ctx.lineWidth = frontPass ? 1.05 : 0.8;
        ctx.stroke();

        // Draw satellite(s) on this orbit if belonging to this depth pass
        const satCount = orbit.hasTwin ? 2 : 1;
        for (let si = 0; si < satCount; si++) {
          const satAngle =
            orbit.phase +
            t * orbit.speed +
            scrollEased * (oi % 2 === 0 ? 0.52 : -0.44) +
            si * Math.PI;
          const [sx3, sy3, sz3] = evalOrbitPoint(
            orbit,
            satAngle,
            R,
            scrollEased,
            ptrTiltX,
            ptrTiltY,
          );
          const wx = sx3;
          const wyWorld = Yc + sy3;
          const wzWorld = Zc + sz3;
          const denom = fov + wzWorld;
          if (denom < 120) continue;

          const occluded = isOccludedBySphere(wx, wyWorld, wzWorld, fov, Yc, Zc, R);
          if (occluded) {
            if (si === 0) satVisible[oi] = 0;
            continue;
          }

          const axialDepth = wyWorld * wy + denom * wz;
          const isFrontSat = axialDepth <= silPlaneDepth;
          if (frontPass !== isFrontSat) continue;

          const sc = fov / denom;
          const screenX = halfW + wx * sc;
          const screenY = halfH + wyWorld * sc;
          if (screenY > height + 30 || screenX < -40 || screenX > width + 40) {
            if (si === 0) satVisible[oi] = 0;
            continue;
          }

          if (si === 0) {
            satScreenX[oi] = screenX;
            satScreenY[oi] = screenY;
            satVisible[oi] = 1;
          }

          // Check if a click pulse wavefront just pinged this satellite
          let pingBoost = 0;
          for (let k = 0; k < pulses.length; k++) {
            const pw = pulses[k];
            if (!pw.active) continue;
            const age = t - pw.startTime;
            if (age < 0 || age > pw.duration) continue;
            const prog = age / pw.duration;
            const waveR = (1 - Math.pow(1 - prog, 2.2)) * pw.maxRadius;
            const dist = Math.hypot(screenX - pw.x, screenY - pw.y);
            const band = Math.abs(dist - waveR);
            if (band < 48) {
              pingBoost = Math.max(pingBoost, (1 - band / 48) * (1 - prog));
            }
          }

          // Graceful curving orbital trail behind satellite
          const trailSegs = 14;
          const dir = orbit.speed >= 0 ? -1 : 1;
          ctx.save();
          ctx.lineCap = "round";
          let prevX = screenX;
          let prevY = screenY;
          for (let tr = 1; tr <= trailSegs; tr++) {
            const frac = tr / trailSegs;
            const tAng = satAngle + dir * orbit.trailLen * frac;
            const [tx3, ty3, tz3] = evalOrbitPoint(
              orbit,
              tAng,
              R,
              scrollEased,
              ptrTiltX,
              ptrTiltY,
            );
            const tDen = fov + Zc + tz3;
            if (tDen < 120) break;
            if (isOccludedBySphere(tx3, Yc + ty3, Zc + tz3, fov, Yc, Zc, R)) break;
            const tsc = fov / tDen;
            const nx = halfW + tx3 * tsc;
            const ny = halfH + (Yc + ty3) * tsc;
            const fade = Math.pow(1 - frac, 1.8) * (frontPass ? 0.65 : 0.34);
            ctx.beginPath();
            ctx.moveTo(prevX, prevY);
            ctx.lineTo(nx, ny);
            ctx.strokeStyle = isDark
              ? `rgba(186, 230, 255, ${fade.toFixed(3)})`
              : `rgba(35, 56, 201, ${(fade * 0.78).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.6, orbit.satSize * 0.65 * (1 - frac * 0.7));
            ctx.stroke();
            prevX = nx;
            prevY = ny;
          }
          ctx.restore();

          // Luminous beacon sprite + crisp core
          const glowDiam = orbit.satSize * (9.5 + pingBoost * 8 + resEnv * 5) * clamp(sc, 0.7, 1.25);
          ctx.save();
          if (isDark) ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = clamp((frontPass ? (isDark ? 0.92 : 0.72) : 0.48) + pingBoost * 0.25, 0, 1);
          ctx.drawImage(
            sprites.beacon,
            screenX - glowDiam * 0.5,
            screenY - glowDiam * 0.5,
            glowDiam,
            glowDiam,
          );
          ctx.restore();

          ctx.fillStyle = isDark ? "#ffffff" : "#2338c9";
          ctx.beginPath();
          ctx.arc(screenX, screenY, orbit.satSize * (0.58 + pingBoost * 0.35), 0, Math.PI * 2);
          ctx.fill();
          if (!isDark) {
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(screenX, screenY, Math.max(0.8, orbit.satSize * 0.22), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    // ------------------------------------------------------------------
    // LAYER 3: Back-Hemisphere Orbital Arcs (Behind Planetary Body)
    // ------------------------------------------------------------------
    satVisible.fill(0);
    drawOrbitsPass(false);

    // ------------------------------------------------------------------
    // LAYER 4: Dark Planetary Dome Occluder & Grazing Atmosphere Corona
    // ------------------------------------------------------------------
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(silX[0], silY[0]);
    for (let i = 1; i <= SIL_STEPS; i++) {
      ctx.lineTo(silX[i], silY[i]);
    }
    ctx.closePath();

    // Solid planetary dome occluder (obsidian-sapphire in dark mode, luminous porcelain in light mode)
    const bodyGrad = ctx.createRadialGradient(
      halfW + (ptr.x - 0.5) * 120 * ptr.active,
      apexY - 12,
      14,
      halfW,
      apexY + R * 0.55,
      R * 0.96,
    );
    if (isDark) {
      bodyGrad.addColorStop(0, "#102049");
      bodyGrad.addColorStop(0.16, "#0b142c");
      bodyGrad.addColorStop(0.45, "#070c18");
      bodyGrad.addColorStop(1, "#05070e");
    } else {
      bodyGrad.addColorStop(0, "#e6eefc");
      bodyGrad.addColorStop(0.18, "#f0f4fc");
      bodyGrad.addColorStop(0.48, "#f7f9fc");
      bodyGrad.addColorStop(1, "#fafaf9");
    }
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.restore();

    // Seamless optical radial atmospheric diffusion concentric with the curved limb
    // (zero stepped concentric strokes or hard outer bands)
    const sideIdx = Math.round(SIL_STEPS * 0.67);
    const limbDx = Math.abs(silX[sideIdx] - halfW);
    const limbDy = Math.max(8, silY[sideIdx] - apexY);
    const oscR = (limbDx * limbDx + limbDy * limbDy) / (2 * limbDy);
    const oscCy = apexY + oscR;

    const innerBand = width < 640 ? 38 : 54;
    const outerBand = width < 640 ? 64 : 92;
    const rIn = Math.max(20, oscR - innerBand);
    const rOut = oscR + outerBand;
    const limbStop = clamp((oscR - rIn) / (rOut - rIn), 0.18, 0.65);
    const atmoGain = 1 + resEnv * 0.32 + scrollEased * 0.12;

    ctx.save();
    if (isDark) ctx.globalCompositeOperation = "lighter";
    const atmoGrad = ctx.createRadialGradient(halfW, oscCy, rIn, halfW, oscCy, rOut);
    if (isDark) {
      atmoGrad.addColorStop(0, "rgba(18, 48, 148, 0)");
      atmoGrad.addColorStop(Math.max(0.02, limbStop - 0.18), `rgba(28, 72, 206, ${(0.065 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(Math.max(0.05, limbStop - 0.045), `rgba(56, 126, 248, ${(0.17 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(limbStop, `rgba(140, 202, 255, ${(0.28 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(Math.min(0.95, limbStop + 0.055), `rgba(68, 138, 252, ${(0.16 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(Math.min(0.97, limbStop + 0.18), `rgba(34, 82, 218, ${(0.072 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(Math.min(0.99, limbStop + 0.4), `rgba(20, 48, 138, ${(0.024 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(1, "rgba(12, 24, 68, 0)");
    } else {
      atmoGrad.addColorStop(0, "rgba(35, 56, 201, 0)");
      atmoGrad.addColorStop(Math.max(0.02, limbStop - 0.18), `rgba(59, 130, 246, ${(0.04 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(Math.max(0.05, limbStop - 0.045), `rgba(35, 56, 201, ${(0.095 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(limbStop, `rgba(35, 56, 201, ${(0.145 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(Math.min(0.95, limbStop + 0.055), `rgba(59, 130, 246, ${(0.085 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(Math.min(0.97, limbStop + 0.18), `rgba(96, 165, 250, ${(0.042 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(Math.min(0.99, limbStop + 0.4), `rgba(147, 197, 253, ${(0.015 * atmoGain).toFixed(3)})`);
      atmoGrad.addColorStop(1, "rgba(250, 250, 249, 0)");
    }

    const atmoTopY = Math.max(0, apexY - outerBand - 8);
    ctx.fillStyle = atmoGrad;
    ctx.fillRect(0, atmoTopY, width, height - atmoTopY);

    // Directional grazing sunlight bloom concentrated gently near the upper limb crest
    const focusU = clamp(0.5 + (ptr.x - 0.5) * 0.24 * ptr.active, 0.25, 0.75);
    const keyX = width * focusU;
    const keyR = Math.min(width * 0.42, 460);
    ctx.save();
    ctx.translate(keyX, apexY + 8);
    ctx.scale(1, 0.34);
    const keyGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, keyR);
    if (isDark) {
      keyGrad.addColorStop(0, `rgba(148, 208, 255, ${(0.22 * atmoGain).toFixed(3)})`);
      keyGrad.addColorStop(0.32, `rgba(59, 130, 246, ${(0.12 * atmoGain).toFixed(3)})`);
      keyGrad.addColorStop(0.7, "rgba(29, 78, 216, 0.03)");
      keyGrad.addColorStop(1, "rgba(29, 78, 216, 0)");
    } else {
      keyGrad.addColorStop(0, `rgba(59, 130, 246, ${(0.13 * atmoGain).toFixed(3)})`);
      keyGrad.addColorStop(0.34, `rgba(35, 56, 201, ${(0.065 * atmoGain).toFixed(3)})`);
      keyGrad.addColorStop(0.7, "rgba(96, 165, 250, 0.018)");
      keyGrad.addColorStop(1, "rgba(96, 165, 250, 0)");
    }
    ctx.fillStyle = keyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, keyR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Single whisper-soft hairline feather + jewel-thin core contour along exact limb
    const traceUpperLimb = () => {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= SIL_STEPS; i++) {
        const ang = (i / SIL_STEPS) * Math.PI * 2;
        if (ang < Math.PI * 1.03 || ang > Math.PI * 1.97) continue;
        if (!started) {
          ctx.moveTo(silX[i], silY[i]);
          started = true;
        } else {
          ctx.lineTo(silX[i], silY[i]);
        }
      }
    };

    ctx.lineCap = "round";
    const sheenGrad = ctx.createLinearGradient(0, apexY, width, apexY);
    if (isDark) {
      sheenGrad.addColorStop(0, "rgba(96, 165, 250, 0)");
      sheenGrad.addColorStop(Math.max(0.14, focusU - 0.32), "rgba(116, 180, 255, 0.12)");
      sheenGrad.addColorStop(focusU, `rgba(176, 224, 255, ${(0.22 + resEnv * 0.14).toFixed(3)})`);
      sheenGrad.addColorStop(Math.min(0.86, focusU + 0.32), "rgba(116, 180, 255, 0.12)");
      sheenGrad.addColorStop(1, "rgba(96, 165, 250, 0)");
    } else {
      sheenGrad.addColorStop(0, "rgba(35, 56, 201, 0)");
      sheenGrad.addColorStop(Math.max(0.14, focusU - 0.32), "rgba(59, 130, 246, 0.14)");
      sheenGrad.addColorStop(focusU, `rgba(35, 56, 201, ${(0.22 + resEnv * 0.12).toFixed(3)})`);
      sheenGrad.addColorStop(Math.min(0.86, focusU + 0.32), "rgba(59, 130, 246, 0.14)");
      sheenGrad.addColorStop(1, "rgba(35, 56, 201, 0)");
    }

    traceUpperLimb();
    ctx.strokeStyle = sheenGrad;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    const coreGrad = ctx.createLinearGradient(0, apexY, width, apexY);
    if (isDark) {
      coreGrad.addColorStop(0, "rgba(147, 197, 253, 0)");
      coreGrad.addColorStop(Math.max(0.16, focusU - 0.28), "rgba(164, 214, 255, 0.34)");
      coreGrad.addColorStop(focusU, `rgba(232, 246, 255, ${(0.82 + resEnv * 0.14).toFixed(3)})`);
      coreGrad.addColorStop(Math.min(0.84, focusU + 0.28), "rgba(164, 214, 255, 0.34)");
      coreGrad.addColorStop(1, "rgba(147, 197, 253, 0)");
    } else {
      coreGrad.addColorStop(0, "rgba(35, 56, 201, 0)");
      coreGrad.addColorStop(Math.max(0.16, focusU - 0.28), "rgba(59, 130, 246, 0.3)");
      coreGrad.addColorStop(focusU, `rgba(35, 56, 201, ${(0.58 + resEnv * 0.14).toFixed(3)})`);
      coreGrad.addColorStop(Math.min(0.84, focusU + 0.28), "rgba(59, 130, 246, 0.3)");
      coreGrad.addColorStop(1, "rgba(35, 56, 201, 0)");
    }

    traceUpperLimb();
    ctx.strokeStyle = coreGrad;
    ctx.lineWidth = 1.05;
    ctx.stroke();
    ctx.restore();

    // ------------------------------------------------------------------
    // LAYER 5: 3D Spherical Wireframe Arcs & Curved Perspective Dot Matrix
    // ------------------------------------------------------------------
    // Sphere orientation: pole tucked gracefully beyond the far limb so mid-latitude
    // parallels sweep horizontally across the horizon; scrolling pitches forward seamlessly!
    const pitch = -0.82 + scrollEased * 0.38 + ptrTiltX * 0.75;
    const yaw = t * 0.042 + ptrTiltY * 0.95;
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    const rotateSphereUnit = (ux: number, uy: number, uz: number): [number, number, number] => {
      // Yaw around Y
      const x1 = ux * cosY + uz * sinY;
      const z1 = -ux * sinY + uz * cosY;
      // Pitch around X
      const y2 = uy * cosP - z1 * sinP;
      const z2 = uy * sinP + z1 * cosP;
      return [x1, y2, z2];
    };

    // 5A. Subtle Architectural Latitude & Meridian Hairline Contours
    ctx.save();
    ctx.lineWidth = 0.75;

    // 5 curved parallels
    const parallelPhis = [0.24, 0.36, 0.48, 0.6, 0.72];
    const wireSteps = width < 640 ? 48 : 68;
    for (let pi = 0; pi < parallelPhis.length; pi++) {
      const phi = parallelPhis[pi] * Math.PI;
      const sp = Math.sin(phi);
      const cp = Math.cos(phi);
      ctx.beginPath();
      let down = false;
      for (let s = 0; s <= wireSteps; s++) {
        const lam = (s / wireSteps) * Math.PI * 2;
        const [nx, ny, nz] = rotateSphereUnit(sp * Math.cos(lam), -cp, sp * Math.sin(lam));
        const wx = nx * R;
        const wyWorld = Yc + ny * R;
        const wzWorld = Zc + nz * R;
        const vx = -wx;
        const vy = -wyWorld;
        const vz = -(fov + wzWorld);
        const vInv = 1 / Math.hypot(vx, vy, vz);
        const ndv = (nx * vx + ny * vy + nz * vz) * vInv;
        if (ndv <= 0.015 || ny > 0.25) {
          down = false;
          continue;
        }
        const sc = fov / Math.max(120, fov + wzWorld);
        const sx = halfW + wx * sc;
        const sy = halfH + wyWorld * sc;
        if (sy > height + 30) {
          down = false;
          continue;
        }
        if (!down) {
          ctx.moveTo(sx, sy);
          down = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.strokeStyle = isDark
        ? `rgba(118, 174, 255, ${(0.075 + scrollEased * 0.03 + resEnv * 0.08).toFixed(3)})`
        : `rgba(35, 56, 201, ${(0.095 + scrollEased * 0.03 + resEnv * 0.07).toFixed(3)})`;
      ctx.stroke();
    }

    // 8 curved meridians
    const meridianCount = 8;
    for (let mi = 0; mi < meridianCount; mi++) {
      const lam = (mi / meridianCount) * Math.PI * 2;
      const cl = Math.cos(lam);
      const sl = Math.sin(lam);
      ctx.beginPath();
      let down = false;
      for (let s = 0; s <= 40; s++) {
        const phi = (0.14 + (s / 40) * 0.72) * Math.PI;
        const sp = Math.sin(phi);
        const cp = Math.cos(phi);
        const [nx, ny, nz] = rotateSphereUnit(sp * cl, -cp, sp * sl);
        const wx = nx * R;
        const wyWorld = Yc + ny * R;
        const wzWorld = Zc + nz * R;
        const vx = -wx;
        const vy = -wyWorld;
        const vz = -(fov + wzWorld);
        const vInv = 1 / Math.hypot(vx, vy, vz);
        const ndv = (nx * vx + ny * vy + nz * vz) * vInv;
        if (ndv <= 0.015 || ny > 0.25) {
          down = false;
          continue;
        }
        const sc = fov / Math.max(120, fov + wzWorld);
        const sx = halfW + wx * sc;
        const sy = halfH + wyWorld * sc;
        if (sy > height + 30) {
          down = false;
          continue;
        }
        if (!down) {
          ctx.moveTo(sx, sy);
          down = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.strokeStyle = isDark
        ? `rgba(96, 152, 248, ${(0.065 + resEnv * 0.07).toFixed(3)})`
        : `rgba(35, 56, 201, ${(0.08 + resEnv * 0.06).toFixed(3)})`;
      ctx.stroke();
    }
    ctx.restore();

    // 5B. 3D Perspective Curved Dot Matrix (Fine, Dense, Batched Zero-GC Renderer)
    const data = lattice.data;
    const count = lattice.count;
    const baseDotScale = width < 640 ? 0.88 : 0.96;

    bucketCounts.fill(0);

    // Restrained specular crest / ripple points for soft additive micro-bloom
    const bloomX: number[] = [];
    const bloomY: number[] = [];
    const bloomR: number[] = [];
    const bloomA: number[] = [];
    const bloomType: number[] = []; // 0 cobalt, 1 ice, 2 pearl

    for (let i = 0; i < count; i++) {
      const idx = i * 5;
      const ux = data[idx];
      const uy = data[idx + 1];
      const uz = data[idx + 2];
      const ringNorm = data[idx + 3];
      const seed = data[idx + 4];

      // Rotate unit point on sphere
      const x1 = ux * cosY + uz * sinY;
      const z1 = -ux * sinY + uz * cosY;
      const ny = uy * cosP - z1 * sinP;
      const nz = uy * sinP + z1 * cosP;
      const nx = x1;

      // Early cull lower hidden hemisphere far below viewport
      if (ny > 0.1) continue;

      // Subtle living topographic wave along planetary surface
      const surfWave =
        Math.sin(ux * 5.2 + uz * 4.4 + t * 0.65) * 3.0 +
        Math.cos(uy * 6.0 - t * 0.45 + seed * 6.28) * 1.8;

      const radBase = R + surfWave;
      let wx = nx * radBase;
      let wyWorld = Yc + ny * radBase;
      let wzWorld = Zc + nz * radBase;

      // View vector toward camera at (0, 0, -fov)
      const vx = -wx;
      const vy = -wyWorld;
      const vz = -(fov + wzWorld);
      const vInv = 1 / Math.hypot(vx, vy, vz);
      const ndv = (nx * vx + ny * vy + nz * vz) * vInv;

      // Strict front-face culling (keep grazing limb edge crisp)
      if (ndv <= 0.008) continue;

      const denom = fov + wzWorld;
      if (denom < 120) continue;
      let sc = fov / denom;
      let sx = halfW + wx * sc;
      let sy = halfH + wyWorld * sc;

      if (sx < -20 || sx > width + 20 || sy < apexY - 28 || sy > height + 20) continue;

      // Interactive local pointer gravity (3D outward surface normal displacement!)
      let excite = 0;
      let lift = 0;
      if (ptr.active > 0.01) {
        const pdx = sx - ptrPx;
        const pdy = sy - ptrPy;
        const pDist = Math.hypot(pdx, pdy);
        if (pDist < 150) {
          const inf = Math.pow(1 - pDist / 150, 2.1) * ptr.active;
          lift += inf * 13;
          excite += inf * 0.85;
        }
      }

      // Click / tap geodesic ripple across the 3D sphere
      for (let k = 0; k < pulses.length; k++) {
        const pw = pulses[k];
        if (!pw.active) continue;
        const age = t - pw.startTime;
        if (age < 0 || age > pw.duration) continue;
        const prog = age / pw.duration;
        const waveR = (1 - Math.pow(1 - prog, 2.2)) * pw.maxRadius;
        const dist = Math.hypot(sx - pw.x, sy - pw.y);
        const band = Math.abs(dist - waveR);
        if (band < 54) {
          const wave = Math.cos((band / 54) * Math.PI * 0.5) * Math.pow(1 - prog, 1.15) * pw.strength;
          lift += wave * 16;
          excite += wave * 1.05;
        }
      }

      // Easter-egg aurora sweep across the planetary horizon
      if (resSweepX >= 0) {
        const normX = sx / width;
        const band = Math.abs(normX - resSweepX);
        if (band < 0.22) {
          const aura = Math.cos((band / 0.22) * Math.PI * 0.5) * resEnv;
          lift += aura * 14;
          excite += aura * 0.95;
        }
      }

      // Re-project with true 3D radial normal elevation if excited
      if (lift > 0.2) {
        wx = nx * (radBase + lift);
        wyWorld = Yc + ny * (radBase + lift);
        wzWorld = Zc + nz * (radBase + lift);
        sc = fov / Math.max(120, fov + wzWorld);
        sx = halfW + wx * sc;
        sy = halfH + wyWorld * sc;
      }

      // Physical grazing Fresnel + directional cobalt-ice lighting (restrained to prevent rim blowout)
      const fresnel = Math.pow(1 - clamp(ndv, 0, 1), 2.35);
      const wrapLight = clamp((nx * lx + ny * ly + nz * lz + 0.52) / 1.52, 0, 1);
      const horizonBand = smoothstep(0.06, -0.82, ny);
      const rimIntensity = fresnel * horizonBand * (0.45 + 0.55 * wrapLight);

      const sideFade = 1 - smoothstep(0.36, 0.54, Math.abs(sx - halfW) / width);
      const depthFade = smoothstep(0.008, 0.14, ndv);

      const scrollLift = scrollEased * 0.14 * (1 - ringNorm * 0.3);
      const lum = clamp(
        0.14 +
          wrapLight * 0.3 +
          rimIntensity * 0.78 +
          scrollLift +
          excite * 0.62 +
          (seed - 0.5) * 0.07,
        0,
        1.25,
      );

      const visibility = (0.36 + 0.64 * sideFade) * (0.42 + 0.58 * depthFade);
      const level = clamp(lum * visibility, 0, 1);
      if (level < 0.04) continue;

      // Finer perspective dot scale: delicate pinpoints receding toward the horizon, crisp detail near viewer
      const dotR = clamp(
        (0.52 + sc * 0.48 + rimIntensity * 0.24 + excite * 0.48) * baseDotScale,
        0.54,
        1.85,
      );

      const bIdx = Math.min(DOT_BUCKETS - 1, Math.floor(level * DOT_BUCKETS));
      const bCount = bucketCounts[bIdx];
      if (bCount < BUCKET_CAP) {
        const buf = bucketCoords[bIdx];
        const off = bCount * 3;
        buf[off] = sx;
        buf[off + 1] = sy;
        buf[off + 2] = dotR * 2;
        bucketCounts[bIdx] = bCount + 1;
      }

      // Selective subtle halo only on brightest grazing crests or interactive ripples
      if ((lum > 0.9 || excite > 0.44) && bloomX.length < 110) {
        bloomX.push(sx);
        bloomY.push(sy);
        bloomR.push(dotR * (3.2 + excite * 2.2));
        bloomA.push(clamp((lum - 0.84) * 0.52 + excite * 0.36, 0.08, 0.52));
        bloomType.push(excite > 0.68 || lum > 1.08 ? 2 : lum > 0.96 ? 1 : 0);
      }
    }

    // Batched zero-GC dot draw across 24 quantized cobalt-to-ice luminance buckets
    for (let b = 0; b < DOT_BUCKETS; b++) {
      const n = bucketCounts[b];
      if (n === 0) continue;
      ctx.fillStyle = dotPalette[b];
      const buf = bucketCoords[b];
      let hasRound = false;
      for (let i = 0; i < n; i++) {
        const off = i * 3;
        const d = buf[off + 2];
        if (d <= 2.35) {
          ctx.fillRect(buf[off] - d * 0.5, buf[off + 1] - d * 0.5, d, d);
        } else {
          hasRound = true;
        }
      }
      if (hasRound) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const off = i * 3;
          const d = buf[off + 2];
          if (d > 2.35) {
            const r = d * 0.5;
            const x = buf[off];
            const y = buf[off + 1];
            ctx.moveTo(x + r, y);
            ctx.arc(x, y, r, 0, Math.PI * 2);
          }
        }
        ctx.fill();
      }
    }

    // Restrained sprite bloom for peak specular & ripple-excited micro-points
    if (bloomX.length > 0) {
      ctx.save();
      if (isDark) ctx.globalCompositeOperation = "lighter";
      const alphaScale = isDark ? 1 : 0.52;
      for (let i = 0; i < bloomX.length; i++) {
        const spr =
          bloomType[i] === 2
            ? sprites.pearl
            : bloomType[i] === 1
              ? sprites.ice
              : sprites.cobalt;
        const size = bloomR[i] * 2;
        ctx.globalAlpha = bloomA[i] * alphaScale;
        ctx.drawImage(spr, bloomX[i] - size * 0.5, bloomY[i] - size * 0.5, size, size);
      }
      ctx.restore();
    }

    // ------------------------------------------------------------------
    // LAYER 6: Front-Hemisphere Orbital Arcs, Satellites & Harmonic Chord
    // ------------------------------------------------------------------
    drawOrbitsPass(true);

    // Subtle Easter-Egg Harmonic Resonance Chord between visible satellites
    if (resEnv > 0.02) {
      const pts: Array<[number, number]> = [];
      for (let oi = 0; oi < ORBITS.length; oi++) {
        if (satVisible[oi]) pts.push([satScreenX[oi], satScreenY[oi]]);
      }
      if (pts.length >= 2) {
        ctx.save();
        if (isDark) ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = isDark
          ? `rgba(165, 218, 255, ${(resEnv * 0.42).toFixed(3)})`
          : `rgba(35, 56, 201, ${(resEnv * 0.38).toFixed(3)})`;
        ctx.lineWidth = 1.05;
        for (let a = 0; a < pts.length; a++) {
          for (let b = a + 1; b < pts.length; b++) {
            const mx = (pts[a][0] + pts[b][0]) * 0.5;
            const my = (pts[a][1] + pts[b][1]) * 0.5 - 32;
            ctx.beginPath();
            ctx.moveTo(pts[a][0], pts[a][1]);
            ctx.quadraticCurveTo(mx, my, pts[b][0], pts[b][1]);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // ------------------------------------------------------------------
    // LAYER 7: Lower Horizon Daylight Paper Fade (Light Mode Seamless Join)
    // ------------------------------------------------------------------
    if (!isDark) {
      const bridgeTop = height * (0.76 - scrollEased * 0.06);
      const bridge = ctx.createLinearGradient(0, bridgeTop, 0, height);
      bridge.addColorStop(0, "rgba(250, 250, 249, 0)");
      bridge.addColorStop(0.5, "rgba(250, 250, 249, 0.52)");
      bridge.addColorStop(0.84, "rgba(250, 250, 249, 0.88)");
      bridge.addColorStop(1, "rgba(250, 250, 249, 0.98)");
      ctx.fillStyle = bridge;
      ctx.fillRect(0, bridgeTop, width, height - bridgeTop);
    }
  };

  const tick = (now: number) => {
    rafId = 0;
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    elapsed += dt;

    // Frame-rate-independent exponential smoothing for scroll & pointer
    const scrollLerp = 1 - Math.exp(-dt * 9.5);
    const ptrLerp = 1 - Math.exp(-dt * 7.5);
    scrollSmooth += (scrollTarget - scrollSmooth) * scrollLerp;
    ptr.x += (ptr.tx - ptr.x) * ptrLerp;
    ptr.y += (ptr.ty - ptr.y) * ptrLerp;
    ptr.active += (ptr.tActive - ptr.active) * ptrLerp;

    drawFrame(elapsed);

    if (running && !reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const stop = () => {
    running = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const start = () => {
    if (reducedMotion) {
      scrollSmooth = scrollTarget;
      drawFrame(elapsed);
      return;
    }
    running = true;
    if (!rafId) {
      lastNow = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const renderStatic = () => {
    scrollSmooth = scrollTarget;
    drawFrame(elapsed);
  };

  return {
    resize(nextW, nextH, nextDpr) {
      width = Math.max(320, nextW);
      height = Math.max(480, nextH);
      dpr = Math.min(Math.max(nextDpr || 1, 1), 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      updateLatticeForWidth(width);
      if (reducedMotion || !running) {
        drawFrame(elapsed);
      }
    },

    setSafeTop(nextSafeTopY) {
      if (Math.abs(safeTopY - nextSafeTopY) < 1) return;
      safeTopY = nextSafeTopY;
      if (reducedMotion || !running) {
        drawFrame(elapsed);
      }
    },

    setTheme(nextDark) {
      if (isDark === nextDark) return;
      isDark = nextDark;
      if (reducedMotion || !running) {
        drawFrame(elapsed);
      }
    },

    setReducedMotion(nextReduced) {
      if (reducedMotion === nextReduced) return;
      reducedMotion = nextReduced;
      if (reducedMotion) {
        stop();
        scrollSmooth = scrollTarget;
        drawFrame(elapsed);
      } else {
        start();
      }
    },

    setScrollProgress(progress, immediate = false) {
      scrollTarget = clamp(progress, 0, 1.3);
      if (reducedMotion) {
        // Keep static composition calm in reduced-motion mode
        scrollSmooth = 0;
      } else if (immediate) {
        scrollSmooth = scrollTarget;
      }
    },

    setPointer(nx, ny, active) {
      if (reducedMotion) return;
      ptr.tx = clamp(nx, 0.04, 0.96);
      ptr.ty = clamp(ny, 0.04, 0.96);
      ptr.tActive = active ? 1 : 0;
    },

    triggerPulse(x, y, opts) {
      if (reducedMotion) return;
      const slot = pulses[pulseCursor % pulses.length];
      pulseCursor++;
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.startTime = elapsed;
      slot.duration = opts?.subtle ? 1.65 : 2.15;
      slot.maxRadius = Math.max(width, height) * (opts?.subtle ? 0.48 : 0.68);
      slot.strength = opts?.subtle ? 0.68 : 1;

      if (opts?.countForEgg) {
        const nowSec = elapsed;
        tapTimes.push(nowSec);
        while (tapTimes.length > 3) tapTimes.shift();
        if (tapTimes.length === 3 && nowSec - tapTimes[0] <= 2.4) {
          resonanceStart = nowSec;
          tapTimes.length = 0;
        }
      }
    },

    start,
    stop,
    renderStatic,
    destroy() {
      stop();
    },
  };
}
