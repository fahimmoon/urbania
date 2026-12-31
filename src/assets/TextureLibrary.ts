import * as THREE from 'three';
import { URBANIA_THEME } from '../theme/UrbaniaTheme';

function hexToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

/**
 * Singleton procedural CanvasTexture cache.
 * Ensures road, sidewalk, crosswalk, and terrain textures are generated once
 * and shared across all chunks and buildings.
 */
export class TextureLibrary {
  private static instance: TextureLibrary | null = null;
  private readonly cache = new Map<string, THREE.CanvasTexture>();

  private constructor() {}

  static getInstance(): TextureLibrary {
    if (!TextureLibrary.instance) {
      TextureLibrary.instance = new TextureLibrary();
    }
    return TextureLibrary.instance;
  }

  init(): void {
    // Textures are generated lazily on demand and cached.
  }

  getTexture(key: string): THREE.CanvasTexture | undefined {
    return this.cache.get(key);
  }

  registerTexture(key: string, texture: THREE.CanvasTexture): THREE.CanvasTexture {
    this.cache.set(key, texture);
    return texture;
  }

  /**
   * Warm matte charcoal-slate asphalt (#4a5058) with subtle grain,
   * crisp double amber-gold centerline (#e0b44c) or dashed turning zone,
   * and soft-white outer shoulder lines (#f0ece1).
   */
  getRoadAsphaltTexture(dashedCenter = false): THREE.CanvasTexture {
    const key = dashedCenter ? 'road_asphalt_dashed_v1' : 'road_asphalt_solid_v1';
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const w = 256;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.fillStyle = hexToCss(URBANIA_THEME.roads.asphalt);
      ctx.fillRect(0, 0, w, h);

      // Fine painterly asphalt grain.
      let seed = 4242;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 900; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const a = 0.03 + rand() * 0.04;
        ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${a})` : `rgba(24,26,30,${a})`;
        ctx.fillRect(x, y, 2, 2);
      }

      // Soft-white outer shoulder lines.
      ctx.fillStyle = hexToCss(URBANIA_THEME.roads.laneMarking);
      ctx.fillRect(8, 0, 5, h);
      ctx.fillRect(w - 13, 0, 5, h);

      // Double amber-gold centerline (solid or dashed turning break).
      ctx.fillStyle = hexToCss(URBANIA_THEME.roads.centerline);
      if (dashedCenter) {
        for (let y = 12; y < h; y += 64) {
          ctx.fillRect(w / 2 - 7, y, 4, 34);
          ctx.fillRect(w / 2 + 3, y, 4, 34);
        }
      } else {
        ctx.fillRect(w / 2 - 7, 0, 4, h);
        ctx.fillRect(w / 2 + 3, 0, 4, h);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return this.registerTexture(key, tex);
  }

  /**
   * Clean matte slate asphalt (#4a5058) for One-Way Street (`road_one_way_01`):
   * crisp white outer edge lines (#f4f1ea) and white dashed center lane divider
   * (2.0m dash / 2.0m gap when tiled at 4.0m V-repeat), with ZERO yellow lines.
   */
  getOneWayAsphaltTexture(): THREE.CanvasTexture {
    const key = 'road_asphalt_oneway_v1';
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const w = 256;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.fillStyle = hexToCss(URBANIA_THEME.roads.asphalt);
      ctx.fillRect(0, 0, w, h);

      let seed = 7331;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 900; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const a = 0.03 + rand() * 0.04;
        ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${a})` : `rgba(24,26,30,${a})`;
        ctx.fillRect(x, y, 2, 2);
      }

      // Crisp white outer edge lines (#f4f1ea)
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(6, 0, 5, h);
      ctx.fillRect(w - 11, 0, 5, h);

      // Crisp white dashed center lane divider (128px dash / 128px gap = 2.0m / 2.0m at 4.0m repeat)
      ctx.fillRect(w / 2 - 2.5, 0, 5, 128);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return this.registerTexture(key, tex);
  }

  /**
   * Warm-slate asphalt (#4f555d) for Small Internal Executive Road (`road_internal_campus`):
   * clean paved surface with thin white outer curb lines (#f4f1ea) and ZERO yellow centerlines.
   */
  getInternalCampusAsphaltTexture(): THREE.CanvasTexture {
    const key = 'road_asphalt_internal_v1';
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const w = 256;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.fillStyle = '#4f555d';
      ctx.fillRect(0, 0, w, h);

      let seed = 9187;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 850; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const a = 0.025 + rand() * 0.035;
        ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${a})` : `rgba(24,26,30,${a})`;
        ctx.fillRect(x, y, 2, 2);
      }

      // Solid thin white outer curb lines (~0.10m wide)
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(5, 0, 4, h);
      ctx.fillRect(w - 9, 0, 4, h);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return this.registerTexture(key, tex);
  }

  /**
   * Warm cream-stone paved sidewalk tiles (#ddd6c8) with subtle dark sepia-charcoal
   * (#2c2824) tile seam lines.
   */
  getSidewalkTexture(): THREE.CanvasTexture {
    const key = 'road_sidewalk_v1';
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.fillStyle = hexToCss(URBANIA_THEME.roads.sidewalk);
      ctx.fillRect(0, 0, size, size);

      // Subtle warm stone variation per tile.
      const tile = 64;
      for (let gx = 0; gx < 4; gx++) {
        for (let gy = 0; gy < 4; gy++) {
          const shade = ((gx + gy) % 2 === 0) ? 'rgba(255,250,240,0.14)' : 'rgba(120,108,92,0.06)';
          ctx.fillStyle = shade;
          ctx.fillRect(gx * tile, gy * tile, tile, tile);
        }
      }

      // Dark sepia-charcoal tile seams.
      ctx.strokeStyle = 'rgba(44, 40, 36, 0.24)';
      ctx.lineWidth = 2;
      for (let p = 0; p <= size; p += tile) {
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return this.registerTexture(key, tex);
  }

  /**
   * Crisp soft-white zebra crosswalk + stop bar (#f0ece1) on transparent background.
   */
  getCrosswalkTexture(): THREE.CanvasTexture {
    const key = 'road_crosswalk_v1';
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const w = 256;
    const h = 128;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = hexToCss(URBANIA_THEME.roads.laneMarking);

      // Zebra stripes across carriageway width.
      const stripeCount = 6;
      const marginX = 16;
      const usableW = w - marginX * 2;
      const step = usableW / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        ctx.fillRect(marginX + i * step + 4, 18, step - 12, 74);
      }

      // Stop bar on the approach side.
      ctx.fillRect(w / 2 + 4, 108, w / 2 - 20, 10);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return this.registerTexture(key, tex);
  }

  /**
   * Seamless 512x512 tileable procedural meadow CanvasTexture using periodic
   * multi-scale value noise, soft organic watercolor grass patches, and tiny
   * wildflower speckles so zero repeating grid seams appear at any altitude.
   */
  getSeamlessMeadowTexture(): THREE.CanvasTexture {
    const key = 'urbania_seamless_meadow_v2';
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      const imgData = ctx.createImageData(size, size);
      const data = imgData.data;

      // Periodic 2D value noise helper (exact wrap at period P).
      const hash2 = (ix: number, iy: number, period: number, seed: number): number => {
        const wx = ((ix % period) + period) % period;
        const wy = ((iy % period) + period) % period;
        let h = (wx * 374761393 + wy * 668265263 + seed * 1442695041) | 0;
        h = ((h ^ (h >> 13)) * 1274126177) | 0;
        return ((h ^ (h >> 16)) >>> 0) / 4294967295;
      };

      const periodicNoise = (u: number, v: number, period: number, seed: number): number => {
        const fx = u * period;
        const fy = v * period;
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const tx = fx - x0;
        const ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx);
        const sy = ty * ty * (3 - 2 * ty);

        const n00 = hash2(x0, y0, period, seed);
        const n10 = hash2(x0 + 1, y0, period, seed);
        const n01 = hash2(x0, y0 + 1, period, seed);
        const n11 = hash2(x0 + 1, y0 + 1, period, seed);

        const nx0 = n00 + (n10 - n00) * sx;
        const nx1 = n01 + (n11 - n01) * sx;
        return nx0 + (nx1 - nx0) * sy;
      };

      // Palette RGBs: #729958 (114,153,88), #7ea664 (126,166,100), #8cb370 (140,179,112)
      for (let y = 0; y < size; y++) {
        const v = y / size;
        for (let x = 0; x < size; x++) {
          const u = x / size;

          const low = periodicNoise(u, v, 4, 11);
          const mid = periodicNoise(u, v, 12, 37);
          const high = periodicNoise(u, v, 32, 73);
          const fine = periodicNoise(u, v, 96, 131);

          const n = low * 0.45 + mid * 0.3 + high * 0.17 + fine * 0.08;

          let r: number;
          let g: number;
          let b: number;
          if (n < 0.5) {
            const t = n * 2;
            r = 114 + (126 - 114) * t;
            g = 153 + (166 - 153) * t;
            b = 88 + (100 - 88) * t;
          } else {
            const t = (n - 0.5) * 2;
            r = 126 + (140 - 126) * t;
            g = 166 + (179 - 166) * t;
            b = 100 + (112 - 100) * t;
          }

          const idx = (y * size + x) * 4;
          data[idx] = Math.round(r);
          data[idx + 1] = Math.round(g);
          data[idx + 2] = Math.round(b);
          data[idx + 3] = 255;
        }
      }
      ctx.putImageData(imgData, 0, 0);

      // Torus-wrapped subtle cream/yellow wildflower speckles.
      let seed = 8891;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 160; i++) {
        const cx = rand() * size;
        const cy = rand() * size;
        const radius = 1.0 + rand() * 1.3;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(235, 211, 120, 0.55)' : 'rgba(244, 237, 210, 0.5)';
        for (const ox of [-size, 0, size]) {
          for (const oy of [-size, 0, size]) {
            const px = cx + ox;
            const py = cy + oy;
            if (px >= -4 && px <= size + 4 && py >= -4 && py <= size + 4) {
              ctx.beginPath();
              ctx.arc(px, py, radius, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 14);
    tex.anisotropy = 4;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return this.registerTexture(key, tex);
  }

  /**
   * Stacked natural stone courses (#a8a298) for building plinths and garden walls.
   */
  getStackedStoneTexture(): THREE.CanvasTexture {
    const key = 'building_stacked_stone_v1';
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#a8a298';
      ctx.fillRect(0, 0, size, size);

      const rows = 8;
      const rowH = size / rows;
      let seed = 313;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let r = 0; r < rows; r++) {
        const y = r * rowH;
        let x = (r % 2) * -28;
        while (x < size) {
          const w = 44 + Math.floor(rand() * 34);
          const shade = Math.floor((rand() - 0.5) * 18);
          ctx.fillStyle = `rgb(${168 + shade}, ${162 + shade}, ${152 + shade})`;
          ctx.fillRect(x + 1, y + 1, w - 2, rowH - 2);
          ctx.strokeStyle = 'rgba(44, 40, 36, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 0.5, y + 0.5, w - 1, rowH - 1);
          x += w;
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return this.registerTexture(key, tex);
  }

  /**
   * Vertical honey cedar plank cladding (#b87c4c) with subtle plank seams.
   */
  getHoneyCedarPlankTexture(): THREE.CanvasTexture {
    const key = 'building_honey_cedar_v1';
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#b87c4c';
      ctx.fillRect(0, 0, size, size);

      const cols = 12;
      const colW = size / cols;
      let seed = 719;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let c = 0; c < cols; c++) {
        const shade = Math.floor((rand() - 0.5) * 14);
        ctx.fillStyle = `rgb(${184 + shade}, ${124 + Math.round(shade * 0.7)}, ${76 + Math.round(shade * 0.5)})`;
        ctx.fillRect(c * colW + 1, 0, colW - 2, size);
        ctx.fillStyle = 'rgba(44, 40, 36, 0.22)';
        ctx.fillRect(c * colW, 0, 1.5, size);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return this.registerTexture(key, tex);
  }

  /**
   * Interlocking light-stone driveway pavers (#c9c2b6).
   */
  getDrivewayPaverTexture(): THREE.CanvasTexture {
    const key = 'building_driveway_paver_v1';
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#c9c2b6';
      ctx.fillRect(0, 0, size, size);

      const step = 32;
      for (let y = 0; y < size; y += step) {
        const offset = ((y / step) % 2) * (step * 0.5);
        for (let x = -step; x < size + step; x += step) {
          const tint = ((x + y) / step) % 2 === 0 ? 'rgba(255,250,242,0.12)' : 'rgba(90,82,72,0.06)';
          ctx.fillStyle = tint;
          ctx.fillRect(x + offset + 1, y + 1, step - 2, step - 2);
          ctx.strokeStyle = 'rgba(44, 40, 36, 0.2)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + offset + 0.5, y + 0.5, step - 1, step - 1);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 4);
    tex.anisotropy = 4;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return this.registerTexture(key, tex);
  }

  /**
   * Deep indigo-slate rooftop solar panel (#2a3f5f) with crisp silver cell grid.
   */
  getSolarPanelTexture(): THREE.CanvasTexture {
    const key = 'building_solar_panel_v1';
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#2a3f5f';
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = 'rgba(218, 228, 238, 0.72)';
      ctx.lineWidth = 2;
      const cols = 6;
      const rows = 4;
      for (let c = 1; c < cols; c++) {
        ctx.beginPath();
        ctx.moveTo((c * size) / cols, 0);
        ctx.lineTo((c * size) / cols, size);
        ctx.stroke();
      }
      for (let r = 1; r < rows; r++) {
        ctx.beginPath();
        ctx.moveTo(0, (r * size) / rows);
        ctx.lineTo(size, (r * size) / rows);
        ctx.stroke();
      }

      ctx.strokeStyle = '#d4dce3';
      ctx.lineWidth = 8;
      ctx.strokeRect(0, 0, size, size);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return this.registerTexture(key, tex);
  }

  /**
   * Reflective modern architectural mirror glass (256x256):
   * sky-reflective slate-blue upper half (#315875 -> #5b89a8), crisp 35° aqua-white
   * mirror streaks (#e4f6ff), and subtle warm-lit interior depth (#26323d / #f5cb86).
   */
  getArchitecturalGlassTexture(): THREE.CanvasTexture {
    const key = 'building_arch_glass_v2';
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#315875');
      grad.addColorStop(0.52, '#5b89a8');
      grad.addColorStop(0.72, '#26323d');
      grad.addColorStop(1, '#323f4a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Soft warm interior living glow in lower third
      const warmGrad = ctx.createRadialGradient(size * 0.5, size * 0.85, 8, size * 0.5, size * 0.85, size * 0.52);
      warmGrad.addColorStop(0, 'rgba(245, 203, 134, 0.34)');
      warmGrad.addColorStop(1, 'rgba(245, 203, 134, 0)');
      ctx.fillStyle = warmGrad;
      ctx.fillRect(0, size * 0.55, size, size * 0.45);

      // Faint horizontal blind/curtain hint in upper-middle
      ctx.fillStyle = 'rgba(20, 28, 36, 0.14)';
      for (let y = 18; y < size * 0.45; y += 14) {
        ctx.fillRect(0, y, size, 3);
      }

      // Two crisp 35° diagonal bright aqua-white sky-reflection mirror streaks
      ctx.save();
      ctx.fillStyle = 'rgba(228, 246, 255, 0.38)';
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(74, 0);
      ctx.lineTo(0, 106);
      ctx.lineTo(0, 32);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(228, 246, 255, 0.18)';
      ctx.beginPath();
      ctx.moveTo(118, 0);
      ctx.lineTo(148, 0);
      ctx.lineTo(0, 212);
      ctx.lineTo(0, 170);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return this.registerTexture(key, tex);
  }

  dispose(): void {
    for (const tex of this.cache.values()) {
      tex.dispose();
    }
    this.cache.clear();
  }
}
