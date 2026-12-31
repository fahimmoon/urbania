import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createProceduralTextures } from './textures';
import { createMarineOneMaterials } from './materials';
import { buildMarineOne } from './buildMarineOne';
import { buildSouthLawn } from './buildSouthLawn';
import { buildPresidentialMotorcade } from './buildMotorcade';
import { buildSkyDome } from './buildSkyDome';
import {
  CAMERA_PRESETS,
  type CameraPreset,
  type LightingPreset,
} from '../types/marineOne';

export interface MarineOneViewportProps {
  lightingPreset: LightingPreset;
  cameraRequest: {
    id: CameraPreset;
    position: [number, number, number];
    target: [number, number, number];
    nonce: number;
  } | null;
  onUserOrbit: () => void;
}

interface AtmosphereProfile {
  skyColor: THREE.Color;
  zenithColor: THREE.Color;
  horizonColor: THREE.Color;
  sunColor: THREE.Color;
  cloudTint: THREE.Color;
  cloudOpacity: number;
  starIntensity: number;
  fogDensity: number;
  keyColor: THREE.Color;
  keyIntensity: number;
  keyPosition: THREE.Vector3;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  exposure: number;
  padLightIntensity: number;
  cabinGlowIntensity: number;
  whiteHouseGlowIntensity: number;
  lanternGlowIntensity: number;
  navIntensity: number;
  headlightIntensity: number;
  taillightIntensity: number;
  poolOpacity: number;
  strobeScale: number;
}

const ATMOSPHERE_PROFILES: Record<LightingPreset, AtmosphereProfile> = {
  daylight: {
    skyColor: new THREE.Color(0xc5d8e8),
    zenithColor: new THREE.Color(0x4a7bb5),
    horizonColor: new THREE.Color(0xcce0ee),
    sunColor: new THREE.Color(0xfff5dc),
    cloudTint: new THREE.Color(0xf8fafc),
    cloudOpacity: 0.42,
    starIntensity: 0.0,
    fogDensity: 0.0046,
    keyColor: new THREE.Color(0xfff4e0),
    keyIntensity: 2.38,
    keyPosition: new THREE.Vector3(18, 26, 16),
    hemiSky: new THREE.Color(0xbad6f0),
    hemiGround: new THREE.Color(0x3a4d34),
    hemiIntensity: 0.96,
    rimColor: new THREE.Color(0xdcebff),
    rimIntensity: 0.8,
    exposure: 1.08,
    padLightIntensity: 0.45,
    cabinGlowIntensity: 0.35,
    whiteHouseGlowIntensity: 0.14,
    lanternGlowIntensity: 0.25,
    navIntensity: 1.2,
    headlightIntensity: 1.75,
    taillightIntensity: 1.3,
    poolOpacity: 0.06,
    strobeScale: 1.8,
  },
  golden: {
    skyColor: new THREE.Color(0xd4966a),
    zenithColor: new THREE.Color(0x3f547a),
    horizonColor: new THREE.Color(0xe69f68),
    sunColor: new THREE.Color(0xffbe72),
    cloudTint: new THREE.Color(0xffd2a8),
    cloudOpacity: 0.5,
    starIntensity: 0.06,
    fogDensity: 0.0058,
    keyColor: new THREE.Color(0xffb86b),
    keyIntensity: 2.75,
    keyPosition: new THREE.Vector3(28, 9.5, 14),
    hemiSky: new THREE.Color(0xf2b584),
    hemiGround: new THREE.Color(0x2d3328),
    hemiIntensity: 0.8,
    rimColor: new THREE.Color(0x88b4e8),
    rimIntensity: 0.96,
    exposure: 1.12,
    padLightIntensity: 1.65,
    cabinGlowIntensity: 1.15,
    whiteHouseGlowIntensity: 1.2,
    lanternGlowIntensity: 1.85,
    navIntensity: 1.8,
    headlightIntensity: 2.45,
    taillightIntensity: 1.85,
    poolOpacity: 0.16,
    strobeScale: 2.5,
  },
  night: {
    skyColor: new THREE.Color(0x0b131c),
    zenithColor: new THREE.Color(0x050912),
    horizonColor: new THREE.Color(0x132032),
    sunColor: new THREE.Color(0xbcd6f6),
    cloudTint: new THREE.Color(0x233349),
    cloudOpacity: 0.24,
    starIntensity: 1.0,
    fogDensity: 0.0068,
    keyColor: new THREE.Color(0xbcd4f5),
    keyIntensity: 1.28,
    keyPosition: new THREE.Vector3(-16, 22, 12),
    hemiSky: new THREE.Color(0x2c4260),
    hemiGround: new THREE.Color(0x141d18),
    hemiIntensity: 0.7,
    rimColor: new THREE.Color(0xfff0d4),
    rimIntensity: 1.42,
    exposure: 1.16,
    padLightIntensity: 2.8,
    cabinGlowIntensity: 2.2,
    whiteHouseGlowIntensity: 2.2,
    lanternGlowIntensity: 3.1,
    navIntensity: 2.4,
    headlightIntensity: 3.35,
    taillightIntensity: 2.55,
    poolOpacity: 0.34,
    strobeScale: 3.2,
  },
};

// Reusable scratch vectors (zero per-frame GC allocation)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _currentSky = new THREE.Color();

export function MarineOneViewport(props: MarineOneViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef(props);
  stateRef.current = props;

  const transitionRef = useRef<{
    active: boolean;
    position: THREE.Vector3;
    target: THREE.Vector3;
    lastNonce: number;
  }>({
    active: false,
    position: new THREE.Vector3(...CAMERA_PRESETS[0].position),
    target: new THREE.Vector3(...CAMERA_PRESETS[0].target),
    lastNonce: -1,
  });

  useEffect(() => {
    if (props.cameraRequest && props.cameraRequest.nonce !== transitionRef.current.lastNonce) {
      transitionRef.current.active = true;
      transitionRef.current.position.set(...props.cameraRequest.position);
      transitionRef.current.target.set(...props.cameraRequest.target);
      transitionRef.current.lastNonce = props.cameraRequest.nonce;
    }
  }, [props.cameraRequest]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    // Detect software WebGL strictly from GPU renderer string
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    // 1. Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    // 2. Scene + Procedural Atmospheric Sky Dome + Horizon-Matched Fog + Studio PMREM
    const scene = new THREE.Scene();
    const initialAtmo = ATMOSPHERE_PROFILES[stateRef.current.lightingPreset];
    _currentSky.copy(initialAtmo.skyColor);
    scene.background = _currentSky.clone();
    const fog = new THREE.FogExp2(initialAtmo.skyColor.getHex(), initialAtmo.fogDensity);
    scene.fog = fog;

    const skyDome = buildSkyDome();
    skyDome.uniforms.uZenithColor.value.copy(initialAtmo.zenithColor);
    skyDome.uniforms.uHorizonColor.value.copy(initialAtmo.horizonColor);
    skyDome.uniforms.uGroundColor.value.copy(initialAtmo.hemiGround);
    skyDome.uniforms.uSunColor.value.copy(initialAtmo.sunColor);
    skyDome.uniforms.uSunDir.value.copy(initialAtmo.keyPosition).normalize();
    skyDome.uniforms.uCloudTint.value.copy(initialAtmo.cloudTint);
    skyDome.uniforms.uCloudOpacity.value = initialAtmo.cloudOpacity;
    skyDome.uniforms.uStarIntensity.value = initialAtmo.starIntensity;
    scene.add(skyDome.mesh);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRenderTarget.texture;
    pmremGenerator.dispose();

    // 3. Camera & Damped OrbitControls
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.15, 380);
    camera.position.set(...CAMERA_PRESETS[0].position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.6;
    controls.maxDistance = 54;
    controls.maxPolarAngle = Math.PI * 0.492;
    controls.minPolarAngle = 0.08;
    controls.enablePan = true;
    controls.update();

    const onControlStart = () => {
      transitionRef.current.active = false;
      stateRef.current.onUserOrbit();
    };
    controls.addEventListener('start', onControlStart);

    // 4. Balanced 3-Point + Hemisphere Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      initialAtmo.hemiSky.getHex(),
      initialAtmo.hemiGround.getHex(),
      initialAtmo.hemiIntensity
    );
    hemiLight.position.set(0, 40, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      initialAtmo.keyColor.getHex(),
      initialAtmo.keyIntensity
    );
    keyLight.position.copy(initialAtmo.keyPosition);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 96;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 32;
    keyLight.shadow.camera.top = 32;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      initialAtmo.rimColor.getHex(),
      initialAtmo.rimIntensity
    );
    rimLight.position.set(-18, 12, -18);
    scene.add(rimLight);

    let softboxLight: THREE.RectAreaLight | null = null;
    let motorcadeSoftbox: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      softboxLight = new THREE.RectAreaLight(0xffffff, 1.35, 22, 5);
      softboxLight.position.set(6, 14, 0);
      softboxLight.lookAt(6, 2, 0);
      scene.add(softboxLight);

      // Dedicated overhead automotive studio strip softbox for crisp clearcoat highlights across cars & escort bikes
      motorcadeSoftbox = new THREE.RectAreaLight(0xfffaf2, 1.85, 5.2, 34);
      motorcadeSoftbox.position.set(14.85, 8.2, 3.2);
      motorcadeSoftbox.lookAt(14.85, 0.8, 3.2);
      scene.add(motorcadeSoftbox);
    }

    // 5. Procedural Textures, PBR Materials, Marine One, Presidential Motorcade & South Lawn
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAnisotropy);
    const materials = createMarineOneMaterials(textures, isSoftwareGl);
    const marineOne = buildMarineOne(materials);
    const southLawn = buildSouthLawn(textures, materials);
    const motorcade = buildPresidentialMotorcade(materials, textures);

    scene.add(southLawn.group);
    scene.add(marineOne.root);
    scene.add(motorcade.group);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    renderer.domElement.style.cursor = 'grab';

    // 6. WebGL Context Loss & Resize Resilience
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // 7. Smooth Render Loop (with Software-WebGL afterDraw Pacing)
    let frameId = 0;
    let isDisposed = false;
    let prevTime = performance.now();

    const afterDraw = (cb: () => void) => {
      if (isDisposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (isDisposed) return;

      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.08);
      prevTime = now;
      const elapsedSec = now * 0.001;

      const st = stateRef.current;

      // Atmosphere, Procedural Sky Dome & Studio Lighting Crossfade
      const targetAtmo = ATMOSPHERE_PROFILES[st.lightingPreset];
      const lerpAlpha = 1 - Math.exp(-3.4 * dt);

      _currentSky.lerp(targetAtmo.skyColor, lerpAlpha);
      (scene.background as THREE.Color).copy(_currentSky);
      fog.color.copy(_currentSky);
      fog.density = THREE.MathUtils.lerp(fog.density, targetAtmo.fogDensity, lerpAlpha);

      skyDome.uniforms.uZenithColor.value.lerp(targetAtmo.zenithColor, lerpAlpha);
      skyDome.uniforms.uHorizonColor.value.lerp(targetAtmo.horizonColor, lerpAlpha);
      skyDome.uniforms.uGroundColor.value.lerp(targetAtmo.hemiGround, lerpAlpha);
      skyDome.uniforms.uSunColor.value.lerp(targetAtmo.sunColor, lerpAlpha);
      skyDome.uniforms.uCloudTint.value.lerp(targetAtmo.cloudTint, lerpAlpha);
      skyDome.uniforms.uCloudOpacity.value = THREE.MathUtils.lerp(
        skyDome.uniforms.uCloudOpacity.value,
        targetAtmo.cloudOpacity,
        lerpAlpha
      );
      skyDome.uniforms.uStarIntensity.value = THREE.MathUtils.lerp(
        skyDome.uniforms.uStarIntensity.value,
        targetAtmo.starIntensity,
        lerpAlpha
      );
      skyDome.uniforms.uTime.value = elapsedSec;

      keyLight.color.lerp(targetAtmo.keyColor, lerpAlpha);
      keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, targetAtmo.keyIntensity, lerpAlpha);
      keyLight.position.lerp(targetAtmo.keyPosition, lerpAlpha);
      skyDome.uniforms.uSunDir.value.copy(keyLight.position).normalize();

      hemiLight.color.lerp(targetAtmo.hemiSky, lerpAlpha);
      hemiLight.groundColor.lerp(targetAtmo.hemiGround, lerpAlpha);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, targetAtmo.hemiIntensity, lerpAlpha);

      rimLight.color.lerp(targetAtmo.rimColor, lerpAlpha);
      rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, targetAtmo.rimIntensity, lerpAlpha);

      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        renderer.toneMappingExposure,
        targetAtmo.exposure,
        lerpAlpha
      );
      southLawn.padLightMaterial.emissiveIntensity = THREE.MathUtils.lerp(
        southLawn.padLightMaterial.emissiveIntensity,
        targetAtmo.padLightIntensity,
        lerpAlpha
      );
      materials.cabinGlow.emissiveIntensity = THREE.MathUtils.lerp(
        materials.cabinGlow.emissiveIntensity,
        targetAtmo.cabinGlowIntensity,
        lerpAlpha
      );
      materials.whiteHouseGlow.emissiveIntensity = THREE.MathUtils.lerp(
        materials.whiteHouseGlow.emissiveIntensity,
        targetAtmo.whiteHouseGlowIntensity,
        lerpAlpha
      );
      materials.lanternGlow.emissiveIntensity = THREE.MathUtils.lerp(
        materials.lanternGlow.emissiveIntensity,
        targetAtmo.lanternGlowIntensity,
        lerpAlpha
      );
      materials.navRed.emissiveIntensity = THREE.MathUtils.lerp(
        materials.navRed.emissiveIntensity,
        targetAtmo.navIntensity,
        lerpAlpha
      );
      materials.navGreen.emissiveIntensity = THREE.MathUtils.lerp(
        materials.navGreen.emissiveIntensity,
        targetAtmo.navIntensity,
        lerpAlpha
      );
      materials.navWhite.emissiveIntensity = THREE.MathUtils.lerp(
        materials.navWhite.emissiveIntensity,
        targetAtmo.navIntensity * 0.9,
        lerpAlpha
      );
      materials.beaconRed.emissiveIntensity = THREE.MathUtils.lerp(
        materials.beaconRed.emissiveIntensity,
        targetAtmo.navIntensity * 0.85,
        lerpAlpha
      );
      materials.landingLens.emissiveIntensity = THREE.MathUtils.lerp(
        materials.landingLens.emissiveIntensity,
        targetAtmo.navIntensity * 1.1,
        lerpAlpha
      );

      // Dynamic Presidential Motorcade LED lighting + asphalt pools + Secret Service double-pulse strobe cadence
      materials.headlightLED.emissiveIntensity = THREE.MathUtils.lerp(
        materials.headlightLED.emissiveIntensity,
        targetAtmo.headlightIntensity,
        lerpAlpha
      );
      materials.taillightLED.emissiveIntensity = THREE.MathUtils.lerp(
        materials.taillightLED.emissiveIntensity,
        targetAtmo.taillightIntensity,
        lerpAlpha
      );
      materials.amberTurnLED.emissiveIntensity = THREE.MathUtils.lerp(
        materials.amberTurnLED.emissiveIntensity,
        targetAtmo.taillightIntensity * 0.92,
        lerpAlpha
      );
      materials.headlightPoolMat.opacity = THREE.MathUtils.lerp(
        materials.headlightPoolMat.opacity,
        targetAtmo.poolOpacity,
        lerpAlpha
      );
      materials.taillightPoolMat.opacity = THREE.MathUtils.lerp(
        materials.taillightPoolMat.opacity,
        targetAtmo.poolOpacity * 0.82,
        lerpAlpha
      );

      // Dignified alternating double-pulse red/blue Secret Service LED strobe cadence (~1.4 Hz cycle)
      const strobePhase = (now * 0.0014) % 1.0;
      const redPulse =
        (strobePhase < 0.12 || (strobePhase > 0.2 && strobePhase < 0.34)) ? 1.0 : 0.24;
      const bluePulse =
        ((strobePhase > 0.5 && strobePhase < 0.62) || (strobePhase > 0.7 && strobePhase < 0.84))
          ? 1.0
          : 0.24;
      materials.strobeRed.emissiveIntensity = targetAtmo.strobeScale * redPulse;
      materials.strobeBlue.emissiveIntensity = targetAtmo.strobeScale * 1.08 * bluePulse;

      // Subtle natural South Lawn breeze motion on White House rooftop flag & Beast hood banners
      southLawn.whiteHouseFlag.rotation.y =
        Math.sin(elapsedSec * 1.65) * 0.065 + Math.sin(elapsedSec * 3.1) * 0.02;
      for (let fi = 0; fi < motorcade.fenderFlags.length; fi++) {
        motorcade.fenderFlags[fi].rotation.y =
          Math.sin(elapsedSec * 2.15 + fi * 0.9) * 0.048 +
          Math.sin(elapsedSec * 3.8 + fi * 1.4) * 0.016;
      }

      // Smooth Camera Preset Transitions
      if (transitionRef.current.active) {
        _camTargetPos.copy(transitionRef.current.position);
        _camTargetLook.copy(transitionRef.current.target);

        const camK = 1 - Math.exp(-5.0 * dt);
        camera.position.lerp(_camTargetPos, camK);
        controls.target.lerp(_camTargetLook, camK);

        if (
          camera.position.distanceToSquared(_camTargetPos) < 0.004 &&
          controls.target.distanceToSquared(_camTargetLook) < 0.004
        ) {
          transitionRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      controls.dispose();
      skyDome.dispose();
      marineOne.dispose();
      motorcade.dispose();
      southLawn.dispose();
      materials.dispose();
      textures.dispose();
      envRenderTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0c1412] text-slate-200 z-20">
          <div className="text-center px-6 py-4 rounded-xl bg-[#131e1a] border border-white/10">
            <p className="font-display text-lg font-semibold">3D Graphics Context Suspended</p>
            <p className="text-sm text-slate-400 mt-1">
              Restoring WebGL viewport for Marine One...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
