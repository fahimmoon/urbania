import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltAlbedo: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  bikeSpeedoGauge: THREE.CanvasTexture;
  brakeRotor: THREE.CanvasTexture;
  burledWalnut: THREE.CanvasTexture;
  cadillacCrest: THREE.CanvasTexture;
  cockpitInstruments: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  govLicensePlate: THREE.CanvasTexture;
  grilleMesh: THREE.CanvasTexture;
  hullBump: THREE.CanvasTexture;
  hullRoughness: THREE.CanvasTexture;
  licensePlate: THREE.CanvasTexture;
  lightPool: THREE.CanvasTexture;
  liveryTextPort: THREE.CanvasTexture;
  liveryTextStarboard: THREE.CanvasTexture;
  mainRotorBlur: THREE.CanvasTexture;
  marinesText: THREE.CanvasTexture;
  policeBikeBadge: THREE.CanvasTexture;
  policeBikePlate: THREE.CanvasTexture;
  presidentialFlag: THREE.CanvasTexture;
  presidentialSeal: THREE.CanvasTexture;
  quiltedLeatherBump: THREE.CanvasTexture;
  serverRackFace: THREE.CanvasTexture;
  tacticalMdtUI: THREE.CanvasTexture;
  tailRotorBlur: THREE.CanvasTexture;
  tireTreadBump: THREE.CanvasTexture;
  usFlagPort: THREE.CanvasTexture;
  usFlagStarboard: THREE.CanvasTexture;
  whiteHouseStoneAlbedo: THREE.CanvasTexture;
  whiteHouseStoneBump: THREE.CanvasTexture;
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  opts?: { repeat?: boolean; srgb?: boolean },
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = opts?.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = opts?.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (opts?.srgb !== false) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

let cachedSet: ProceduralTextureSet | null = null;

export function getProceduralTextureSet(): ProceduralTextureSet {
  if (cachedSet) return cachedSet;

  const solidNoise = (base: string, dark: string, light: string, repeat = true) =>
    makeCanvasTex(
      128,
      128,
      (ctx, w, h) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        let s = 1337;
        const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
        for (let i = 0; i < 600; i++) {
          ctx.fillStyle = i % 2 === 0 ? light : dark;
          ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
        }
      },
      { repeat, srgb: false },
    );

  const labelTex = (bg: string, fg: string, text: string, w = 256, h = 64) =>
    makeCanvasTex(w, h, (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = fg;
      ctx.font = `bold ${Math.round(h * 0.48)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2);
    });

  const radialBlur = (color: string) =>
    makeCanvasTex(128, 128, (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.55, color);
      grad.addColorStop(0.92, color);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });

  const usFlag = () =>
    makeCanvasTex(128, 80, (ctx, w, h) => {
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b9382e';
      for (let i = 0; i < 7; i++) ctx.fillRect(0, i * 12, w, 6);
      ctx.fillStyle = '#1e3a6e';
      ctx.fillRect(0, 0, 52, 42);
    });

  const presFlag = () =>
    makeCanvasTex(128, 80, (ctx, w, h) => {
      ctx.fillStyle = '#1a2f56';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#e5bd4b';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#e5bd4b';
      ctx.fill();
    });

  cachedSet = {
    asphaltAlbedo: solidNoise('#4a5058', 'rgba(0,0,0,0.08)', 'rgba(255,255,255,0.05)'),
    asphaltBump: solidNoise('#808080', '#686868', '#989898'),
    bikeSpeedoGauge: labelTex('#151a22', '#7de2ff', '085 MPH', 128, 128),
    brakeRotor: makeCanvasTex(
      128,
      128,
      (ctx, w, h) => {
        ctx.fillStyle = '#6f7782';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#3a4048';
        ctx.lineWidth = 2;
        for (let r = 20; r < 58; r += 8) {
          ctx.beginPath();
          ctx.arc(64, 64, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      },
      { srgb: false },
    ),
    burledWalnut: solidNoise('#4a2a18', '#381e10', '#5e3822'),
    cadillacCrest: labelTex('#1a1e24', '#e5bd4b', 'USA', 64, 64),
    cockpitInstruments: labelTex('#11161d', '#58c4ff', 'HDG 270 • ALT 00', 256, 128),
    contactShadow: radialBlur('rgba(0,0,0,0.55)'),
    govLicensePlate: labelTex('#eef2f6', '#1e355e', 'USA 1', 128, 64),
    grilleMesh: makeCanvasTex(64, 64, (ctx) => {
      ctx.fillStyle = '#181c22';
      ctx.fillRect(0, 0, 64, 64);
      ctx.strokeStyle = '#38404a';
      ctx.lineWidth = 2;
      for (let i = -64; i < 128; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 64, 64);
        ctx.stroke();
      }
    }, { repeat: true }),
    hullBump: solidNoise('#808080', '#747474', '#8c8c8c'),
    hullRoughness: solidNoise('#505050', '#444444', '#5c5c5c'),
    licensePlate: labelTex('#f4f1ea', '#1b2c4e', '800-002', 128, 64),
    lightPool: radialBlur('rgba(255,246,214,0.35)'),
    liveryTextPort: labelTex('#0d3621', '#f2f4ef', 'UNITED STATES OF AMERICA', 512, 64),
    liveryTextStarboard: labelTex('#0d3621', '#f2f4ef', 'UNITED STATES OF AMERICA', 512, 64),
    mainRotorBlur: radialBlur('rgba(210,220,230,0.28)'),
    marinesText: labelTex('#0d3621', '#f2f4ef', 'MARINES', 256, 64),
    policeBikeBadge: labelTex('#1a2c4e', '#e5bd4b', 'USSS', 64, 64),
    policeBikePlate: labelTex('#f4f1ea', '#1a2c4e', 'MP-01', 128, 64),
    presidentialFlag: presFlag(),
    presidentialSeal: presFlag(),
    quiltedLeatherBump: solidNoise('#808080', '#707070', '#909090'),
    serverRackFace: labelTex('#151a20', '#46e07d', 'SYS OK', 128, 256),
    tacticalMdtUI: labelTex('#0f1b2b', '#5cb8ff', 'MOTORCADE ACTIVE', 256, 128),
    tailRotorBlur: radialBlur('rgba(210,220,230,0.28)'),
    tireTreadBump: makeCanvasTex(
      64,
      64,
      (ctx) => {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, 64, 64);
        ctx.fillStyle = '#555555';
        for (let y = 0; y < 64; y += 8) ctx.fillRect(0, y, 64, 4);
      },
      { repeat: true, srgb: false },
    ),
    usFlagPort: usFlag(),
    usFlagStarboard: usFlag(),
    whiteHouseStoneAlbedo: solidNoise('#eae4d8', '#ded7c9', '#f4f0e6'),
    whiteHouseStoneBump: solidNoise('#808080', '#727272', '#8e8e8e'),
  };

  return cachedSet;
}
