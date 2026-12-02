import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildShinobi3DRig } from './shinobi3dAnatomy';
import { applyShinobi3DAnimation } from './shinobi3dAnimator';
import type { Shinobi3DRigInstance, Shinobi3DVisualSpec } from './shinobi3dTypes';
import type { RigAnimState } from '../components/sprites/shinobiRigEngine';

export interface Shinobi3DViewportHandle {
  id: number;
  targetCanvas: HTMLCanvasElement;
  widthPx: number;
  heightPx: number;
  portraitOnly: boolean;
  facing: 'right' | 'left';
  animState: RigAnimState;
  isStatic: boolean;
  worldOffsetX: number;
  replayKey: number;
  spec: Shinobi3DVisualSpec;
  specKey: string;
  stateEnteredAt: number;
  rig: Shinobi3DRigInstance | null;
  dirtyStatic: boolean;
  targetPointerGazeX: number;
  targetPointerGazeY: number;
  pointerActive: boolean;
  smoothPointerGazeX: number;
  smoothPointerGazeY: number;
  smoothPointerWeight: number;
  lastFrameMs: number;
  lastLightAzimuth: number;
}

const TARGET_FPS = 30;
const FRAME_STEP_MS = 1000 / TARGET_FPS;
const MAX_STATIC_CACHE = 96;
const _tmpRimColor = new THREE.Color();
const _tmpKeyLightDir = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Mesa|Microsoft Basic/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Single Shared Offscreen WebGLRenderer Stage for ALL 3D Anime Humanoid Characters.
 * Prevents WebGL context exhaustion when 10-20+ characters appear simultaneously
 * (Battle, Encyclopedia, Shop, Recruit, Rumah Studio Compare Mode).
 */
class Shinobi3DRendererPool {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private fullCamera: THREE.PerspectiveCamera | null = null;
  private portraitCamera: THREE.PerspectiveCamera | null = null;
  private toonGradient: THREE.DataTexture | null = null;
  private pmremRT: THREE.WebGLRenderTarget | null = null;
  private keyLight: THREE.DirectionalLight | null = null;
  private rimLight: THREE.DirectionalLight | null = null;

  private isSoftwareGl = false;
  private maxAnisotropy = 4;
  private webglUnavailable = false;
  private contextLost = false;
  private rafId: number | null = null;
  private timerId: number | null = null;
  private loopActive = false;
  private lastTickMs = 0;
  private nextHandleId = 1;
  private handles = new Map<number, Shinobi3DViewportHandle>();
  private staticCache = new Map<string, HTMLCanvasElement>();

  private ensureInitialized(): boolean {
    if (this.webglUnavailable || this.contextLost) return false;
    if (this.renderer && this.scene && this.fullCamera && this.portraitCamera) return true;

    try {
      this.isSoftwareGl = detectSoftwareWebGL();

      const offscreen = document.createElement('canvas');
      offscreen.width = 512;
      offscreen.height = 512;

      const renderer = new THREE.WebGLRenderer({
        canvas: offscreen,
        alpha: true,
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });

      this.maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.09;

      offscreen.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
        this.contextLost = true;
      });
      offscreen.addEventListener('webglcontextrestored', () => {
        this.contextLost = false;
        this.handles.forEach((h) => {
          h.dirtyStatic = true;
        });
      });

      // Refined 5-step silky HoYoverse anime cel-shading gradient (crisp shadow cut + luminous skin midtone)
      const rampData = new Uint8Array([
        122, 122, 122, 255,
        182, 182, 182, 255,
        232, 232, 232, 255,
        250, 250, 250, 255,
        255, 255, 255, 255,
      ]);
      const toonGradient = new THREE.DataTexture(rampData, 5, 1, THREE.RGBAFormat);
      toonGradient.minFilter = THREE.NearestFilter;
      toonGradient.magFilter = THREE.NearestFilter;
      toonGradient.generateMipmaps = false;
      toonGradient.needsUpdate = true;

      const scene = new THREE.Scene();

      // RoomEnvironment for crisp metallic highlights on blades, headband plates, gold clasps & samurai armor
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      this.pmremRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = this.pmremRT.texture;
      scene.environmentIntensity = 0.78;
      roomEnv.dispose();
      pmrem.dispose();

      // 3-Point Genshin Anime Studio Lighting tuned for crisp side-profile silhouette, rim separation & luminous face
      const hemi = new THREE.HemisphereLight(0xeef6ff, 0x5b5272, 1.08);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff9f0, 2.18);
      keyLight.position.set(1.8, 3.6, 4.2);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.78);
      fillLight.position.set(-2.4, 2.1, 2.9);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xe0f2fe, 1.48);
      rimLight.position.set(-1.9, 2.7, -3.3);
      scene.add(rimLight);

      // Fixed Side-Profile Telephoto Camera tuned for Tall Anime 7.3H-7.4H silhouettes (1.76m - 1.88m)
      const fullCamera = new THREE.PerspectiveCamera(25, 0.88, 0.1, 20);
      fullCamera.position.set(0, 0.99, 5.18);
      fullCamera.lookAt(0, 0.96, 0);

      // Crisp 3/4 Face Closeup Camera (auto-targets exact head height per gender during render)
      const portraitCamera = new THREE.PerspectiveCamera(21, 1.0, 0.1, 20);
      portraitCamera.position.set(0, 1.72, 1.12);
      portraitCamera.lookAt(0, 1.7, 0);

      this.renderer = renderer;
      this.scene = scene;
      this.fullCamera = fullCamera;
      this.portraitCamera = portraitCamera;
      this.toonGradient = toonGradient;
      this.keyLight = keyLight;
      this.rimLight = rimLight;
      return true;
    } catch {
      this.webglUnavailable = true;
      return false;
    }
  }

  public isAvailable(): boolean {
    return this.ensureInitialized();
  }

  public register(
    init: Omit<
      Shinobi3DViewportHandle,
      | 'id'
      | 'rig'
      | 'stateEnteredAt'
      | 'dirtyStatic'
      | 'targetPointerGazeX'
      | 'targetPointerGazeY'
      | 'pointerActive'
      | 'smoothPointerGazeX'
      | 'smoothPointerGazeY'
      | 'smoothPointerWeight'
      | 'lastFrameMs'
      | 'lastLightAzimuth'
    >
  ): number {
    const id = this.nextHandleId++;
    const now = performance.now();
    const handle: Shinobi3DViewportHandle = {
      ...init,
      id,
      rig: null,
      stateEnteredAt: now,
      dirtyStatic: true,
      targetPointerGazeX: 0,
      targetPointerGazeY: 0,
      pointerActive: false,
      smoothPointerGazeX: 0,
      smoothPointerGazeY: 0,
      smoothPointerWeight: 0,
      lastFrameMs: now,
      lastLightAzimuth: 0.18,
    };
    this.handles.set(id, handle);

    if (handle.isStatic) {
      this.renderHandleNow(handle, now);
    } else {
      this.ensureLoopRunning();
    }
    return id;
  }

  public setPointerGaze(id: number, gx: number, gy: number, active: boolean): void {
    const h = this.handles.get(id);
    if (!h || h.isStatic) return;
    h.pointerActive = active;
    if (active) {
      h.targetPointerGazeX = THREE.MathUtils.clamp(gx, -1, 1);
      h.targetPointerGazeY = THREE.MathUtils.clamp(gy, -1, 1);
    }
  }

  public update(
    id: number,
    patch: Partial<
      Omit<
        Shinobi3DViewportHandle,
        | 'id'
        | 'rig'
        | 'stateEnteredAt'
        | 'dirtyStatic'
        | 'targetPointerGazeX'
        | 'targetPointerGazeY'
        | 'pointerActive'
        | 'smoothPointerGazeX'
        | 'smoothPointerGazeY'
        | 'smoothPointerWeight'
        | 'lastFrameMs'
        | 'lastLightAzimuth'
      >
    >
  ): void {
    const h = this.handles.get(id);
    if (!h) return;

    const animChanged =
      (patch.animState !== undefined && patch.animState !== h.animState) ||
      (patch.replayKey !== undefined && patch.replayKey !== h.replayKey);
    const specChanged = patch.specKey !== undefined && patch.specKey !== h.specKey;
    const lightChanged =
      patch.spec !== undefined &&
      (patch.spec.studioLightAngle ?? 'depan') !== (h.spec.studioLightAngle ?? 'depan');
    const visualChanged =
      specChanged ||
      lightChanged ||
      animChanged ||
      (patch.facing !== undefined && patch.facing !== h.facing) ||
      (patch.portraitOnly !== undefined && patch.portraitOnly !== h.portraitOnly) ||
      (patch.widthPx !== undefined && patch.widthPx !== h.widthPx) ||
      (patch.heightPx !== undefined && patch.heightPx !== h.heightPx);

    if (specChanged && h.rig) {
      h.rig.dispose();
      h.rig = null;
    }

    Object.assign(h, patch);

    if (animChanged) {
      h.stateEnteredAt = performance.now();
    }
    if (visualChanged) {
      h.dirtyStatic = true;
    }

    if (h.isStatic) {
      if (h.dirtyStatic) {
        this.renderHandleNow(h, performance.now());
      }
    } else {
      this.ensureLoopRunning();
    }
  }

  private stopLoop(): void {
    this.loopActive = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public unregister(id: number): void {
    const h = this.handles.get(id);
    if (!h) return;
    if (h.rig) {
      h.rig.dispose();
      h.rig = null;
    }
    this.handles.delete(id);
    if (this.handles.size === 0) {
      this.stopLoop();
    }
  }

  private scheduleAfterDraw(cb: () => void): void {
    if (!this.renderer) {
      this.timerId = window.setTimeout(cb, 80);
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.timerId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (!this.loopActive) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.timerId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.timerId = window.setTimeout(cb, 80);
      }
    };
    this.timerId = window.setTimeout(poll, 5);
  }

  private ensureLoopRunning(): void {
    if (this.loopActive) return;
    this.loopActive = true;
    this.lastTickMs = 0;

    const tick = (nowMs: number) => {
      if (!this.loopActive) return;

      let hasAnimated = false;
      this.handles.forEach((h) => {
        if (!h.isStatic) hasAnimated = true;
      });
      if (!hasAnimated) {
        this.stopLoop();
        return;
      }

      if (document.hidden) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }

      if (!this.isSoftwareGl && nowMs - this.lastTickMs < FRAME_STEP_MS) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }
      this.lastTickMs = nowMs;

      this.handles.forEach((h) => {
        if (!h.isStatic) {
          this.renderHandleNow(h, nowMs);
        }
      });

      if (this.isSoftwareGl) {
        this.scheduleAfterDraw(() => {
          if (this.loopActive) {
            tick(performance.now());
          }
        });
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private renderHandleNow(h: Shinobi3DViewportHandle, nowMs: number): void {
    if (!this.ensureInitialized()) return;
    if (!this.renderer || !this.scene || !this.fullCamera || !this.portraitCamera || !this.toonGradient) {
      return;
    }

    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const pixelW = Math.max(32, Math.round(h.widthPx * dpr));
    const pixelH = Math.max(32, Math.round(h.heightPx * dpr));

    // Check LRU static snapshot cache first for static thumbnails & cards
    const lightAngle = h.spec.studioLightAngle ?? 'depan';
    const staticKey = h.isStatic
      ? `${h.specKey}|${h.facing}|${h.animState}|${lightAngle}|${h.portraitOnly ? 'P' : 'F'}|${pixelW}x${pixelH}`
      : '';

    if (h.isStatic && staticKey) {
      const cached = this.staticCache.get(staticKey);
      if (cached) {
        this.blitToTarget(cached, h.targetCanvas, pixelW, pixelH);
        h.dirtyStatic = false;
        return;
      }
    }

    // Build 3D rig lazily for this handle with procedural cel-shaded modular material overlays
    if (!h.rig) {
      h.rig = buildShinobi3DRig(h.spec, this.toonGradient, h.specKey, this.maxAnisotropy);
    }

    // Resize shared offscreen WebGL canvas if needed
    const renderer = this.renderer;
    const glCanvas = renderer.domElement;
    if (glCanvas.width !== pixelW || glCanvas.height !== pixelH) {
      renderer.setSize(pixelW, pixelH, false);
    }

    const cam = h.portraitOnly ? this.portraitCamera : this.fullCamera;
    if (h.portraitOnly) {
      const headY = h.rig.isFemale ? 1.655 : 1.765;
      cam.position.set(0, headY + 0.02, 1.1);
      cam.lookAt(0, headY - 0.005, 0);
    } else {
      const midY = h.rig.isFemale ? 0.93 : 0.98;
      cam.position.set(0, midY + 0.04, h.rig.isFemale ? 4.95 : 5.22);
      cam.lookAt(0, midY, 0);
    }
    const aspect = pixelW / pixelH;
    if (Math.abs(cam.aspect - aspect) > 0.002) {
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
    }

    // Position Studio Key Light dynamically (Kiri / Depan / Kanan) for live Face SDF & Angel Ring inspection
    if (this.keyLight) {
      if (lightAngle === 'kiri') {
        this.keyLight.position.set(-3.4, 3.1, 3.2);
      } else if (lightAngle === 'kanan') {
        this.keyLight.position.set(3.4, 3.1, 3.2);
      } else {
        this.keyLight.position.set(1.6, 3.5, 4.3);
      }
      _tmpKeyLightDir.copy(this.keyLight.position).normalize();
    } else {
      _tmpKeyLightDir.set(0.28, 0.6, 0.75).normalize();
    }

    // Adjust subtle rim light tint per character element / modular aura (zero GC allocation)
    if (this.rimLight) {
      const rimHex =
        h.spec.modularVisuals?.auraPrimary ||
        h.spec.outfitAura ||
        h.spec.weaponAura ||
        '#E0F2FE';
      _tmpRimColor.set(rimHex);
      this.rimLight.color.copy(_tmpRimColor);
    }

    // Frame-rate independent exponential damping for smooth Genshin-style interactive pointer eye contact
    const dtSec = Math.min(0.1, Math.max(0.001, (nowMs - h.lastFrameMs) * 0.001));
    h.lastFrameMs = nowMs;
    const targetWeight = h.pointerActive && !h.isStatic ? 1 : 0;
    h.smoothPointerWeight = THREE.MathUtils.damp(h.smoothPointerWeight, targetWeight, 6.5, dtSec);
    if (h.pointerActive) {
      h.smoothPointerGazeX = THREE.MathUtils.damp(
        h.smoothPointerGazeX,
        h.targetPointerGazeX,
        12.5,
        dtSec
      );
      h.smoothPointerGazeY = THREE.MathUtils.damp(
        h.smoothPointerGazeY,
        h.targetPointerGazeY,
        12.5,
        dtSec
      );
    }

    // Solve 30 FPS 3D skeletal pose + living dynamic pupil movement & corneal eye shine
    const eyeState = applyShinobi3DAnimation(h.rig.bones, {
      animState: h.animState,
      timeSec: nowMs * 0.001,
      stateTimeSec: Math.max(0, (nowMs - h.stateEnteredAt) * 0.001),
      facing: h.facing,
      isFemale: h.rig.isFemale,
      weaponStyle: h.spec.weaponStyle,
      isStatic: h.isStatic,
      worldOffsetX: h.worldOffsetX,
      portraitOnly: h.portraitOnly,
      expression: h.spec.expression,
      lightAzimuth: h.lastLightAzimuth,
      pointerGazeX: h.smoothPointerGazeX,
      pointerGazeY: h.smoothPointerGazeY,
      pointerGazeWeight: h.smoothPointerWeight,
    });

    // Mount rig onto shared studio stage, solve live head-local Face SDF azimuth, update face eyes, render, and detach
    this.scene.add(h.rig.root);
    h.rig.root.updateMatrixWorld(true);
    h.lastLightAzimuth = h.rig.updateFaceLightAzimuth(_tmpKeyLightDir);
    h.rig.updateFaceAnimation(eyeState, h.spec.expression);
    renderer.render(this.scene, cam);
    this.scene.remove(h.rig.root);

    // Blit WebGL output cleanly onto this character's local 2D canvas
    this.blitToTarget(glCanvas, h.targetCanvas, pixelW, pixelH);

    // Store static thumbnail snapshot & dispose transient rig to keep GPU memory ultra-low
    if (h.isStatic && staticKey) {
      const snap = document.createElement('canvas');
      snap.width = pixelW;
      snap.height = pixelH;
      const sctx = snap.getContext('2d');
      if (sctx) {
        sctx.drawImage(glCanvas, 0, 0, pixelW, pixelH);
        if (this.staticCache.size >= MAX_STATIC_CACHE) {
          const oldest = this.staticCache.keys().next().value;
          if (oldest) this.staticCache.delete(oldest);
        }
        this.staticCache.set(staticKey, snap);
      }
      if (h.rig) {
        h.rig.dispose();
        h.rig = null;
      }
      h.dirtyStatic = false;
    }
  }

  private blitToTarget(
    src: HTMLCanvasElement,
    dest: HTMLCanvasElement,
    pixelW: number,
    pixelH: number
  ): void {
    if (dest.width !== pixelW || dest.height !== pixelH) {
      dest.width = pixelW;
      dest.height = pixelH;
    }
    const ctx = dest.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, pixelW, pixelH);
    ctx.drawImage(src, 0, 0, pixelW, pixelH);
  }
}

export const shinobi3dPool = new Shinobi3DRendererPool();
