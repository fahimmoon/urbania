import { createMarineOneMaterials, type MarineOneMaterials } from '../../../models/materials';
import { getProceduralTextureSet, type ProceduralTextureSet } from '../../../models/textures';

let cachedMaterials: MarineOneMaterials | null = null;

export function getSharedVehicleTextures(): ProceduralTextureSet {
  return getProceduralTextureSet();
}

export function getSharedVehicleMaterials(): MarineOneMaterials {
  if (!cachedMaterials) {
    cachedMaterials = createMarineOneMaterials(getProceduralTextureSet(), false);
  }
  return cachedMaterials;
}
