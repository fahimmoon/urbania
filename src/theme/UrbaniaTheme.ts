export type ThemeId = 'daylight_cozy' | 'golden_hour' | 'winter_snow';

export interface ThemePreset {
  readonly id: ThemeId;
  readonly label: string;
  readonly atmosphere: {
    readonly skyZenith: number;
    readonly horizonFog: number;
    readonly fogNear: number;
    readonly fogFar: number;
    readonly sunColor: number;
    readonly sunIntensity: number;
    readonly hemiSky: number;
    readonly hemiGround: number;
    readonly hemiIntensity: number;
    readonly toneMappingExposure: number;
    readonly shadowTintHex: string;
  };
  readonly terrain: {
    readonly meadowGrass: number;
    readonly meadowAccentA: string;
    readonly meadowAccentB: string;
    readonly water: number;
    readonly shoreline: number;
    readonly canopyPalette: readonly [number, number, number, number];
  };
  readonly trees: {
    readonly trunk: number;
    readonly canopyPalette: readonly [number, number, number, number];
    readonly pitEarth: number;
    readonly pitBorder: number;
    readonly lampPole: number;
    readonly lampGlow: number;
  };
  readonly buildings: {
    readonly travertine: number;
    readonly limestone: number;
    readonly honeyCedar: number;
    readonly walnutLouver: number;
    readonly terracottaRoof: number;
    readonly slateRoof: number;
    readonly steelMullion: number;
    readonly steelMetalness: number;
    readonly steelRoughness: number;
    readonly windowGlow: number;
    readonly windowGlowEmissive: number;
    readonly windowGlass: number;
    readonly windowGlassOpacity: number;
  };
  readonly roads: {
    readonly asphalt: number;
    readonly sidewalk: number;
    readonly laneMarking: number;
    readonly centerline: number;
  };
  readonly outlines: {
    readonly inkColor: number;
    readonly inkOpacity: number;
    readonly creaseAngleDeg: number;
  };
}

/**
 * Authoritative cozy illustrated + Modern Wood & Stone visual contract for Urbania.
 * All buildings, props, trees, roads, and scene lighting MUST source tokens here.
 */
export const URBANIA_THEME: ThemePreset = {
  id: 'daylight_cozy',
  label: 'Cozy Illustrated Daylight',
  atmosphere: {
    skyZenith: 0x8ec5f0,
    horizonFog: 0xd7e7f5,
    fogNear: 190,
    fogFar: 540,
    sunColor: 0xfff4dc,
    sunIntensity: 1.35,
    hemiSky: 0xc8e4ff,
    hemiGround: 0x7b8f68,
    hemiIntensity: 0.85,
    toneMappingExposure: 1.05,
    shadowTintHex: 'vec3(0.03, 0.05, 0.09)',
  },
  terrain: {
    meadowGrass: 0x8ab86b,
    meadowAccentA: '#7ea960',
    meadowAccentB: '#95c275',
    water: 0x65a8d4,
    shoreline: 0xeef7fc,
    canopyPalette: [0x6f9e52, 0x82ab5a, 0x5b8547, 0xc49a52],
  },
  trees: {
    trunk: 0x6b4c35,
    canopyPalette: [0x6f9e52, 0x82ab5a, 0x5b8547, 0xc49a52],
    pitEarth: 0x6e5b47,
    pitBorder: 0x9c9487,
    lampPole: 0x363e4a,
    lampGlow: 0xffe4a8,
  },
  buildings: {
    travertine: 0xe8decb,
    limestone: 0xa8a298,
    honeyCedar: 0xb87c4c,
    walnutLouver: 0x7a4e2d,
    terracottaRoof: 0xc46647,
    slateRoof: 0x4f5966,
    steelMullion: 0x363e4a,
    steelMetalness: 0.16,
    steelRoughness: 0.52,
    windowGlow: 0xf2e4c9,
    windowGlowEmissive: 0x332618,
    windowGlass: 0xcbe2f2,
    windowGlassOpacity: 0.34,
  },
  roads: {
    asphalt: 0x4a5058,
    sidewalk: 0xddd6c8,
    laneMarking: 0xf0ece1,
    centerline: 0xe0b44c,
  },
  outlines: {
    inkColor: 0x2c2824,
    inkOpacity: 0.62,
    creaseAngleDeg: 28,
  },
} as const;
