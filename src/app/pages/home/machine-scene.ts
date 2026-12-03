/**
 * Interactive 3D CNC gantry machine (three.js), built from code — no 3D files to download.
 * The spindle engraves "CNC" into an aluminium block, throwing sparks, then starts again.
 * Loaded lazily in the browser only, after the page is displayed.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type SceneTheme = 'dark' | 'light';

export interface SceneOptions {
  theme: SceneTheme;
  reducedMotion: boolean;
  /** "low" for phones and small computers: fewer pixels, cheaper shadows, fewer sparks, 30 fps */
  quality?: 'high' | 'low';
  onReady?: () => void;
}

export interface SceneHandle {
  setTheme(theme: SceneTheme): void;
  dispose(): void;
}

// ---------- Dimensions (scene units) ----------
const BLOCK = { w: 2.6, h: 0.7, d: 1.7 };
const TABLE_TOP = 1.0;
const BLOCK_TOP = TABLE_TOP + BLOCK.h;
const CUT_Y = BLOCK_TOP - 0.03;
const SAFE_Y = BLOCK_TOP + 0.55;
const HOME = new THREE.Vector3(0, SAFE_Y + 0.25, -0.2);
const SPEED = { rapid: 2.4, cut: 0.62, plunge: 0.9 };

interface Waypoint {
  p: THREE.Vector3;
  cut: boolean;
}

/** Tool path that engraves the letters C N C (letters drawn in the XZ plane of the block top). */
function buildToolpath(): Waypoint[] {
  const strokes: THREE.Vector2[][] = [];
  const r = 0.34;
  const arc = (cx: number) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 44; i++) {
      const a = THREE.MathUtils.degToRad(42 + (276 * i) / 44);
      pts.push(new THREE.Vector2(cx + r * Math.cos(a), -r * Math.sin(a)));
    }
    return pts;
  };
  const n = (cx: number) => [
    new THREE.Vector2(cx - 0.27, r),
    new THREE.Vector2(cx - 0.27, -r),
    new THREE.Vector2(cx + 0.27, r),
    new THREE.Vector2(cx + 0.27, -r),
  ];
  strokes.push(arc(-0.82), n(0), arc(0.82));

  const path: Waypoint[] = [{ p: HOME.clone(), cut: false }];
  for (const stroke of strokes) {
    const first = stroke[0];
    path.push({ p: new THREE.Vector3(first.x, SAFE_Y, first.y), cut: false });
    path.push({ p: new THREE.Vector3(first.x, CUT_Y, first.y), cut: false });
    for (const pt of stroke.slice(1)) path.push({ p: new THREE.Vector3(pt.x, CUT_Y, pt.y), cut: true });
    const last = stroke[stroke.length - 1];
    path.push({ p: new THREE.Vector3(last.x, SAFE_Y, last.y), cut: false });
  }
  path.push({ p: HOME.clone(), cut: false });
  return path;
}

/** End mill with 4 helical flutes (a twisted, scalloped cylinder). */
function flutedTool(radius: number, length: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(radius, radius, length, 48, 36);
  const pos = g.attributes['position'] as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const rr = Math.hypot(x, z);
    if (rr < 1e-6) continue;
    const a = Math.atan2(z, x);
    const twist = (y + length / 2) * 10;
    const k = 0.7 + 0.3 * Math.pow(Math.abs(Math.cos(2 * (a - twist))), 0.55);
    pos.setXYZ(i, Math.cos(a) * rr * k, y, Math.sin(a) * rr * k);
  }
  g.computeVertexNormals();
  return g;
}

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  draw(c.getContext('2d')!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft round dot used for sparks and glows */
function glowTexture(): THREE.CanvasTexture {
  return canvasTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,220,170,0.9)');
    g.addColorStop(1, 'rgba(255,140,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
}

export function createMachineScene(canvas: HTMLCanvasElement, options: SceneOptions): SceneHandle {
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(d: T) => (disposables.push(d), d);

  // ---------- Renderer, scene, camera ----------
  const low = options.quality === 'low';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, alpha: true, powerPreference: low ? 'default' : 'high-performance' });
  let pixelRatio = Math.min(window.devicePixelRatio, low ? 1.25 : 1.5);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Checking each shader for errors forces the page to wait for the GPU compiler (frozen frames): skip it
  renderer.debug.checkShaderErrors = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // (PCFSoft is deprecated: three switches it to PCF on the first frame and recompiles every shader)
  // Shadows are refreshed every other frame (every third on "low"): the machine moves slowly
  renderer.shadowMap.autoUpdate = false;
  let shadowEvery = low ? 3 : 2;
  let frameCount = 0;

  const scene = new THREE.Scene();
  // Reflections of a soft studio. Generated in its own task at the end (it is the heaviest GPU step)
  const addEnvironment = () => {
    const pmrem = track(new THREE.PMREMGenerator(renderer));
    scene.environment = track(pmrem.fromScene(new RoomEnvironment(), 0.04, 0.1, 100, { size: low ? 32 : 64 }).texture);
  };
  scene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(8.6, 6.4, 10);
  const target = new THREE.Vector3(0, 1.75, 0);

  // ---------- Materials ----------
  const mat = {
    body: track(new THREE.MeshStandardMaterial({ color: 0x1c2d47, metalness: 0.4, roughness: 0.5 })),
    bodyLight: track(new THREE.MeshStandardMaterial({ color: 0xe9edf2, metalness: 0.2, roughness: 0.45 })),
    steel: track(new THREE.MeshStandardMaterial({ color: 0xb9c2cc, metalness: 0.95, roughness: 0.25 })),
    darkSteel: track(new THREE.MeshStandardMaterial({ color: 0x404b5a, metalness: 0.85, roughness: 0.38 })),
    black: track(new THREE.MeshStandardMaterial({ color: 0x0c1119, metalness: 0.5, roughness: 0.55 })),
    accent: track(new THREE.MeshStandardMaterial({ color: 0xff8a1f, metalness: 0.35, roughness: 0.35, emissive: 0xff5a00, emissiveIntensity: 0.25 })),
    tool: track(new THREE.MeshStandardMaterial({ color: 0xd8c27a, metalness: 1, roughness: 0.22 })),
    alu: track(new THREE.MeshStandardMaterial({ color: 0xc8ced6, metalness: 0.88, roughness: 0.34 })),
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, r = 0.05) => {
    const mesh = new THREE.Mesh(track(new RoundedBoxGeometry(w, h, d, low ? 2 : 3, r)), m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  const cyl = (rt: number, rb: number, h: number, m: THREE.Material, seg = 48) => {
    const mesh = new THREE.Mesh(track(new THREE.CylinderGeometry(rt, rb, h, seg)), m);
    mesh.castShadow = true;
    return mesh;
  };

  const machine = new THREE.Group();
  scene.add(machine);

  // ---------- Base, table, rails ----------
  const base = box(6.4, 0.7, 4.0, mat.body, 0.08);
  base.position.y = 0.35;
  machine.add(base);

  const baseStripe = box(6.42, 0.07, 0.02, mat.accent, 0.01);
  baseStripe.position.set(0, 0.5, 2.01);
  machine.add(baseStripe);

  const table = box(5.2, 0.3, 3.0, mat.darkSteel, 0.03);
  table.position.y = TABLE_TOP - 0.15;
  machine.add(table);

  for (const z of [-1.1, -0.37, 0.37, 1.1]) {
    const slot = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 0.012, 0.13)), mat.black);
    slot.position.set(0, TABLE_TOP + 0.002, z);
    machine.add(slot);
  }
  for (const x of [-2.85, 2.85]) {
    const rail = box(0.2, 0.12, 4.0, mat.steel, 0.02);
    rail.position.set(x, 0.76, 0);
    machine.add(rail);
  }

  // ---------- Workpiece with an engravable top (canvas texture) ----------
  const engraveCanvas = document.createElement('canvas');
  engraveCanvas.width = 1024;
  engraveCanvas.height = Math.round((1024 * BLOCK.d) / BLOCK.w);
  const ectx = engraveCanvas.getContext('2d')!;
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = engraveCanvas.width;
  baseCanvas.height = engraveCanvas.height;
  {
    // Brushed aluminium
    const b = baseCanvas.getContext('2d')!;
    b.fillStyle = '#cfd5dc';
    b.fillRect(0, 0, baseCanvas.width, baseCanvas.height);
    for (let i = 0; i < 2600; i++) {
      const y = Math.random() * baseCanvas.height;
      b.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '90,100,115'},${Math.random() * 0.12})`;
      b.lineWidth = Math.random() * 1.6;
      b.beginPath();
      const x = Math.random() * baseCanvas.width;
      b.moveTo(x, y);
      b.lineTo(x + 80 + Math.random() * 300, y);
      b.stroke();
    }
  }
  const resetEngraving = () => ectx.drawImage(baseCanvas, 0, 0);
  resetEngraving();
  const engraveTex = track(new THREE.CanvasTexture(engraveCanvas));
  engraveTex.colorSpace = THREE.SRGBColorSpace;
  engraveTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const topMat = track(new THREE.MeshStandardMaterial({ map: engraveTex, metalness: 0.8, roughness: 0.36 }));
  const block = new THREE.Mesh(track(new THREE.BoxGeometry(BLOCK.w, BLOCK.h, BLOCK.d)), [
    mat.alu, mat.alu, topMat, mat.alu, mat.alu, mat.alu,
  ]);
  block.position.y = TABLE_TOP + BLOCK.h / 2;
  block.castShadow = true;
  block.receiveShadow = true;
  machine.add(block);

  for (const x of [-1.5, 1.5]) {
    const clamp = box(0.32, 0.42, 0.9, mat.darkSteel, 0.03);
    clamp.position.set(x, TABLE_TOP + 0.21, 0);
    machine.add(clamp);
    const bolt = cyl(0.07, 0.07, 0.12, mat.accent, 16);
    bolt.position.set(x, TABLE_TOP + 0.47, 0);
    machine.add(bolt);
  }

  const px = (x: number) => ((x + BLOCK.w / 2) / BLOCK.w) * engraveCanvas.width;
  const pz = (z: number) => ((z + BLOCK.d / 2) / BLOCK.d) * engraveCanvas.height;
  const engrave = (a: THREE.Vector3, b: THREE.Vector3) => {
    ectx.lineCap = 'round';
    ectx.lineJoin = 'round';
    ectx.strokeStyle = '#4c5562';
    ectx.lineWidth = 30;
    ectx.beginPath();
    ectx.moveTo(px(a.x), pz(a.z));
    ectx.lineTo(px(b.x), pz(b.z));
    ectx.stroke();
    // Bright machined bottom of the groove
    ectx.strokeStyle = '#9aa5b2';
    ectx.lineWidth = 12;
    ectx.beginPath();
    ectx.moveTo(px(a.x) + 2, pz(a.z) + 2);
    ectx.lineTo(px(b.x) + 2, pz(b.z) + 2);
    ectx.stroke();
    engraveTex.needsUpdate = true;
  };

  // ---------- Gantry, carriage, spindle ----------
  const gantry = new THREE.Group();
  machine.add(gantry);
  for (const x of [-2.85, 2.85]) {
    const upright = box(0.46, 2.9, 0.62, mat.body, 0.06);
    upright.position.set(x, 0.82 + 1.45, 0);
    gantry.add(upright);
  }
  const beam = box(6.2, 0.56, 0.62, mat.body, 0.06);
  beam.position.set(0, 3.42, 0);
  gantry.add(beam);
  const beamRail = box(5.6, 0.08, 0.06, mat.steel, 0.01);
  beamRail.position.set(0, 3.56, 0.33);
  gantry.add(beamRail);
  const beamStripe = box(5.6, 0.06, 0.03, mat.accent, 0.01);
  beamStripe.position.set(0, 3.24, 0.32);
  gantry.add(beamStripe);

  // "CNC SERVICE" lettering on the beam
  const drawLabel = (ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, 1024, 128);
    ctx.font = '700 84px "Space Grotesk Variable", "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff8a1f';
    ctx.fillText('CNC', 10, 68);
    const w = ctx.measureText('CNC ').width;
    ctx.fillStyle = '#e8eef7';
    ctx.fillText('SERVICE', 10 + w, 68);
  };
  const labelTex = track(canvasTexture(1024, 128, drawLabel));
  // Redraw once the brand font is available
  document.fonts?.ready.then(() => {
    drawLabel((labelTex.image as HTMLCanvasElement).getContext('2d')!);
    labelTex.needsUpdate = true;
  });
  const label = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.0, 0.25)),
    track(new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, toneMapped: false })),
  );
  label.position.set(-1.75, 3.43, 0.315);
  gantry.add(label);

  const carriage = new THREE.Group();
  gantry.add(carriage);
  const carriageBody = box(0.95, 1.05, 0.36, mat.bodyLight, 0.05);
  carriageBody.position.set(0, 3.35, 0.5);
  carriage.add(carriageBody);

  const spindle = new THREE.Group();
  spindle.position.z = 0.5;
  carriage.add(spindle);
  const housing = box(0.62, 1.3, 0.62, mat.black, 0.07);
  housing.position.y = 1.97;
  spindle.add(housing);
  const ring = cyl(0.34, 0.34, 0.1, mat.accent);
  ring.position.y = 1.27;
  spindle.add(ring);
  const nose = cyl(0.27, 0.22, 0.35, mat.steel);
  nose.position.y = 1.045;
  spindle.add(nose);

  const rotor = new THREE.Group(); // parts that spin
  spindle.add(rotor);
  const holder = cyl(0.16, 0.09, 0.32, mat.steel, 32);
  holder.position.y = 0.71;
  rotor.add(holder);
  const nut = cyl(0.11, 0.11, 0.08, mat.darkSteel, 6);
  nut.position.y = 0.53;
  rotor.add(nut);
  const tool = new THREE.Mesh(track(flutedTool(0.05, 0.5)), mat.tool);
  tool.position.y = 0.25;
  tool.castShadow = true;
  rotor.add(tool);

  // ---------- Light tower (andon) ----------
  const tower = new THREE.Group();
  tower.position.set(2.95, 0.7, 1.75);
  machine.add(tower);
  const pole = cyl(0.04, 0.04, 0.9, mat.steel, 12);
  pole.position.y = 0.45;
  tower.add(pole);
  const lamp = (color: number, y: number) => {
    const m = track(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.05, transparent: true, opacity: 0.9, roughness: 0.3 }));
    const c = cyl(0.11, 0.11, 0.16, m, 24);
    c.position.y = y;
    tower.add(c);
    return m;
  };
  const lampGreen = lamp(0x22c55e, 0.98);
  const lampOrange = lamp(0xff8a1f, 1.15);
  const lampRed = lamp(0xef4444, 1.32);
  lampRed.emissiveIntensity = 0.02;
  const towerCap = cyl(0.12, 0.12, 0.05, mat.black, 24);
  towerCap.position.y = 1.43;
  tower.add(towerCap);

  // ---------- Sparks ----------
  const glowTex = track(glowTexture());
  const MAX = low ? 160 : 420;
  const sparkPos = new Float32Array(MAX * 3).fill(-100);
  const sparkCol = new Float32Array(MAX * 3);
  const sparkVel = new Float32Array(MAX * 3);
  const sparkLife = new Float32Array(MAX);
  const sparkMax = new Float32Array(MAX);
  const sparkGeo = track(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = track(
    new THREE.PointsMaterial({
      size: 0.075, map: glowTex, vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true,
    }),
  );
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  scene.add(sparks);
  let nextSpark = 0;
  const emit = (at: THREE.Vector3, count: number) => {
    for (let n = 0; n < count; n++) {
      const i = nextSpark;
      nextSpark = (nextSpark + 1) % MAX;
      sparkPos.set([at.x, at.y + 0.02, at.z], i * 3);
      const a = Math.random() * Math.PI * 2;
      const s = 0.8 + Math.random() * 2.2;
      sparkVel.set([Math.cos(a) * s, 1.2 + Math.random() * 2.6, Math.sin(a) * s], i * 3);
      sparkMax[i] = sparkLife[i] = 0.45 + Math.random() * 0.7;
    }
  };
  const updateSparks = (dt: number) => {
    for (let i = 0; i < MAX; i++) {
      if (sparkLife[i] <= 0) continue;
      sparkLife[i] -= dt;
      const k = i * 3;
      sparkVel[k + 1] -= 7 * dt;
      sparkPos[k] += sparkVel[k] * dt;
      sparkPos[k + 1] += sparkVel[k + 1] * dt;
      sparkPos[k + 2] += sparkVel[k + 2] * dt;
      // bounce on the block / table
      const onBlock = Math.abs(sparkPos[k]) < BLOCK.w / 2 && Math.abs(sparkPos[k + 2]) < BLOCK.d / 2;
      const floor = onBlock ? BLOCK_TOP : TABLE_TOP;
      if (sparkPos[k + 1] < floor && sparkVel[k + 1] < 0) {
        sparkPos[k + 1] = floor;
        sparkVel[k + 1] *= -0.3;
        sparkVel[k] *= 0.6;
        sparkVel[k + 2] *= 0.6;
      }
      const t = Math.max(0, sparkLife[i] / sparkMax[i]);
      sparkCol[k] = t;
      sparkCol[k + 1] = t * (0.25 + 0.5 * t);
      sparkCol[k + 2] = t * t * 0.25;
      if (sparkLife[i] <= 0) sparkPos[k + 1] = -100;
    }
    sparkGeo.attributes['position'].needsUpdate = true;
    sparkGeo.attributes['color'].needsUpdate = true;
  };

  const tipGlow = new THREE.Sprite(
    track(new THREE.SpriteMaterial({ map: glowTex, color: 0xffa040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })),
  );
  tipGlow.scale.setScalar(0.55);
  scene.add(tipGlow);
  const tipLight = new THREE.PointLight(0xff8a1f, 0, 3.2, 1.6);
  scene.add(tipLight);

  // ---------- Lights, floor ----------
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x10131a, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(5, 10, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(low ? 512 : 1024, low ? 512 : 1024);
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.bias = -0.0005;
  key.shadow.radius = 4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x38bdf8, 1.6);
  rim.position.set(-7, 4, -6);
  scene.add(rim);

  const shadowFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(30, 30)), track(new THREE.ShadowMaterial({ opacity: 0.35 })));
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  const halo = new THREE.Mesh(
    track(new THREE.CircleGeometry(6, 64)),
    track(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending })),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.005;
  scene.add(halo);

  const grid = new THREE.GridHelper(24, 48, 0x38bdf8, 0x38bdf8);
  const gridMat = grid.material as THREE.Material;
  gridMat.transparent = true;
  gridMat.opacity = 0.08;
  gridMat.depthWrite = false;
  track(grid.geometry);
  track(gridMat);
  scene.add(grid);

  // ---------- Program (tool path animation) ----------
  const path = buildToolpath();
  let seg = 0;
  let segT = 0;
  let phase: 'run' | 'hold' | 'fade' = 'run';
  let phaseTime = 0;
  const tip = HOME.clone();
  const prevTip = HOME.clone();
  let cutting = false;
  let spin = 0;

  const placeTool = (p: THREE.Vector3) => {
    gantry.position.z = p.z;
    carriage.position.x = p.x;
    spindle.position.y = p.y;
  };
  placeTool(tip);

  const step = (dt: number) => {
    phaseTime += dt;
    cutting = false;
    if (phase === 'run') {
      let remaining = dt;
      while (remaining > 0 && seg < path.length - 1) {
        const a = path[seg].p;
        const b = path[seg + 1].p;
        const len = a.distanceTo(b) || 1e-6;
        const speed = path[seg + 1].cut ? SPEED.cut : a.y !== b.y && a.x === b.x && a.z === b.z ? SPEED.plunge : SPEED.rapid;
        const segDuration = len / speed;
        const used = Math.min(remaining, (1 - segT) * segDuration);
        segT += used / segDuration;
        remaining -= used;
        prevTip.copy(tip);
        tip.lerpVectors(a, b, Math.min(1, segT));
        if (path[seg + 1].cut) {
          cutting = true;
          engrave(prevTip, tip);
        }
        if (segT >= 1) {
          seg++;
          segT = 0;
        }
      }
      if (seg >= path.length - 1) {
        phase = 'hold';
        phaseTime = 0;
      }
    } else if (phase === 'hold' && phaseTime > 2.4) {
      phase = 'fade';
      phaseTime = 0;
    } else if (phase === 'fade') {
      ectx.globalAlpha = Math.min(1, dt * 3);
      ectx.drawImage(baseCanvas, 0, 0);
      ectx.globalAlpha = 1;
      engraveTex.needsUpdate = true;
      if (phaseTime > 1.2) {
        resetEngraving();
        phase = 'run';
        seg = 0;
        segT = 0;
      }
    }
    placeTool(tip);

    const running = phase === 'run';
    spin += dt * (running ? 42 : 6);
    rotor.rotation.y = spin;

    // Sparks, glow and light at the cutting point
    const contact = new THREE.Vector3(tip.x, BLOCK_TOP, tip.z);
    if (cutting) emit(contact, low ? (Math.random() < 0.5 ? 2 : 1) : Math.random() < 0.5 ? 3 : 2);
    updateSparks(dt);
    const flicker = cutting ? 0.75 + Math.random() * 0.5 : 0;
    tipGlow.position.copy(contact);
    (tipGlow.material as THREE.SpriteMaterial).opacity = THREE.MathUtils.lerp((tipGlow.material as THREE.SpriteMaterial).opacity, flicker, 0.4);
    tipLight.position.set(tip.x, BLOCK_TOP + 0.15, tip.z);
    tipLight.intensity = THREE.MathUtils.lerp(tipLight.intensity, cutting ? 5 * flicker : 0, 0.4);

    // Light tower: green while machining, blinking orange otherwise
    lampGreen.emissiveIntensity = running ? 2.2 : 0.05;
    lampOrange.emissiveIntensity = !running && Math.sin(performance.now() / 180) > 0 ? 2 : 0.05;
  };

  /** Reduced motion: show the finished engraving, no animation. */
  const finishInstantly = () => {
    for (let i = 0; i < path.length - 1; i++) if (path[i + 1].cut) engrave(path[i].p, path[i + 1].p);
    placeTool(HOME);
    lampGreen.emissiveIntensity = 2.2;
  };

  // ---------- Camera: drag to rotate + gentle automatic sway ----------
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(target);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.6;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = 1.38;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  controls.enabled = !coarse; // on phones, keep one-finger scrolling for the page
  controls.update();

  const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
  const baseTheta = spherical.theta;
  let lastInteraction = -10;
  let pointerX = 0;
  controls.addEventListener('start', () => (lastInteraction = Infinity));
  controls.addEventListener('end', () => (lastInteraction = performance.now() / 1000));
  controls.addEventListener('change', () => options.reducedMotion && render());
  // The canvas position is read once, not on every mouse move (a layout read during scrolling costs a frame)
  let rect: DOMRect | null = null;
  const onPointer = (e: PointerEvent) => {
    rect ??= canvas.getBoundingClientRect();
    if (rect.width) pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  const sway = (time: number) => {
    if (time - lastInteraction < 2.5) return;
    const offset = camera.position.clone().sub(controls.target);
    spherical.setFromVector3(offset);
    const goal = baseTheta + Math.sin(time * 0.18) * 0.32 + pointerX * 0.12;
    spherical.theta += (goal - spherical.theta) * 0.02;
    offset.setFromSpherical(spherical);
    camera.position.copy(controls.target).add(offset);
  };

  // ---------- Size, visibility, loop ----------
  const resize = () => {
    rect = null;
    const { clientWidth: w, clientHeight: h } = canvas.parentElement ?? canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 44 : 31;
    camera.updateProjectionMatrix();
    if (options.reducedMotion) render();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement ?? canvas);

  const render = () => {
    if (frameCount++ % shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  };
  let last = performance.now();
  let ready = false;
  // About 60 fps at most (30 on "low"): a 120/144 Hz screen would otherwise draw the scene twice as often for nothing.
  // The margin keeps every frame on 60-90 Hz screens (a strict 16.7 ms would skip every other one at 72 Hz)
  let targetMs = 1000 / (low ? 30 : 60);
  let minFrameMs = targetMs * 0.75;

  // While the page scrolls, the scene holds still (the last image stays on screen):
  // the computer gives all its power to the scroll, and the machine moves on as soon as the scroll stops
  let scrolling = false;
  let scrollTimer: ReturnType<typeof setTimeout> | undefined;
  const onScroll = () => {
    scrolling = true;
    rect = null;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => (scrolling = false), 160);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  // Automatic quality: if this computer cannot keep the pace, draw fewer pixels and fewer shadows
  let level = low ? 1 : 0;
  let slowSum = 0;
  let slowCount = 0;
  const adapt = (interval: number) => {
    if (level >= 2 || interval > 200) return; // a pause (tab switch, scroll) is not slowness
    slowSum += interval;
    if (++slowCount < 60) return;
    const average = slowSum / slowCount;
    slowSum = slowCount = 0;
    if (average < targetMs * 1.4) return; // below ~43 fps (or ~21 on "low") for a whole second: lighten
    level++;
    pixelRatio = level === 1 ? Math.min(pixelRatio, 1) : 0.75;
    shadowEvery = level === 1 ? 3 : 4;
    if (level === 2) minFrameMs = (targetMs = 1000 / 30) * 0.75;
    renderer.setPixelRatio(pixelRatio);
    resize();
  };

  const frame = () => {
    const now = performance.now();
    if (scrolling) {
      last = now; // no jump when the scene starts again
      return;
    }
    if (now - last < minFrameMs) return;
    if (ready) adapt(now - last);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    sway(now / 1000);
    controls.update();
    render();
    if (!ready) {
      ready = true;
      options.onReady?.();
    }
  };

  let visible = true;
  let compiled = false; // the loop waits for the shaders, compiled in the background
  const updateLoop = () => {
    const run = compiled && visible && !document.hidden && !options.reducedMotion;
    if (run) last = performance.now();
    renderer.setAnimationLoop(run ? frame : null);
  };
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateLoop();
  });
  io.observe(canvas);
  document.addEventListener('visibilitychange', updateLoop);

  const applyTheme = (theme: SceneTheme) => {
    const dark = theme === 'dark';
    renderer.toneMappingExposure = dark ? 1.05 : 1.15;
    (shadowFloor.material as THREE.ShadowMaterial).opacity = dark ? 0.4 : 0.18;
    halo.visible = dark;
    gridMat.opacity = dark ? 0.08 : 0.12;
    (grid.material as THREE.LineBasicMaterial).color.set(dark ? 0x38bdf8 : 0x64748b);
    if (options.reducedMotion) render();
  };

  let disposed = false;
  if (options.reducedMotion) addEnvironment(); // a single still frame: everything at once
  resize();
  applyTheme(options.theme);
  if (options.reducedMotion) {
    finishInstantly();
    render();
    options.onReady?.();
  } else {
    // The heavy GPU steps run in separate tasks, so the page never freezes for long:
    // environment, then shaders compiled in the background, then the first frame
    const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve));
    nextTask()
      .then(() => !disposed && addEnvironment())
      .then(nextTask)
      .then(() => (disposed ? undefined : renderer.compileAsync(scene, camera)))
      .catch(() => undefined)
      .then(() => {
        compiled = true;
        if (!disposed) updateLoop();
      });
  }

  return {
    setTheme: applyTheme,
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', updateLoop);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
      clearTimeout(scrollTimer);
      controls.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite) {
          o.geometry?.dispose();
        }
      });
      for (const d of disposables) d.dispose();
      renderer.dispose();
    },
  };
}
