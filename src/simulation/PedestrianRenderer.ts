import * as THREE from 'three';
import { ScratchMath } from '../core/ScratchMath';
import type { CityState, LifecycleModule } from '../core/types';

export const MAX_PEDESTRIAN_INSTANCES = 48;

/**
 * 2-draw-call InstancedMesh sidewalk pedestrian renderer stub.
 * Uses 1 body mesh + 1 head mesh and reuses ScratchMath.dummyObj (zero allocations).
 */
export class PedestrianRenderer implements LifecycleModule {
  readonly bodyMesh: THREE.InstancedMesh;
  readonly headMesh: THREE.InstancedMesh;

  private readonly state: CityState;

  constructor(parentScene: THREE.Scene, state: CityState) {
    this.state = state;

    const bodyGeo = new THREE.BoxGeometry(0.34, 0.95, 0.24);
    bodyGeo.translate(0, 0.475, 0);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x3b4d63,
      roughness: 0.78,
      metalness: 0.05,
    });
    this.bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, MAX_PEDESTRIAN_INSTANCES);
    this.bodyMesh.count = 0;
    this.bodyMesh.castShadow = false;
    this.bodyMesh.frustumCulled = false;
    this.bodyMesh.name = 'pedestrians-body';

    const headGeo = new THREE.SphereGeometry(0.16, 8, 6);
    headGeo.translate(0, 1.12, 0);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xd9b391,
      roughness: 0.8,
      metalness: 0.0,
    });
    this.headMesh = new THREE.InstancedMesh(headGeo, headMat, MAX_PEDESTRIAN_INSTANCES);
    this.headMesh.count = 0;
    this.headMesh.castShadow = false;
    this.headMesh.frustumCulled = false;
    this.headMesh.name = 'pedestrians-head';

    parentScene.add(this.bodyMesh, this.headMesh);
  }

  init(): void {
    // Ready to stream WALKING citizen transforms.
  }

  update(_dt: number): void {
    let activeCount = 0;

    for (const citizen of Object.values(this.state.citizens)) {
      if (citizen.state !== 'WALKING' || !citizen.pedestrianPosition) {
        continue;
      }
      if (activeCount >= MAX_PEDESTRIAN_INSTANCES) {
        break;
      }

      ScratchMath.dummyObj.position.set(
        citizen.pedestrianPosition.x,
        citizen.pedestrianPosition.y,
        citizen.pedestrianPosition.z,
      );
      ScratchMath.dummyObj.rotation.set(0, citizen.pedestrianHeading, 0);
      ScratchMath.dummyObj.scale.set(1, 1, 1);
      ScratchMath.dummyObj.updateMatrix();

      this.bodyMesh.setMatrixAt(activeCount, ScratchMath.dummyObj.matrix);
      this.headMesh.setMatrixAt(activeCount, ScratchMath.dummyObj.matrix);
      activeCount++;
    }

    this.bodyMesh.count = activeCount;
    this.headMesh.count = activeCount;
    if (activeCount > 0) {
      this.bodyMesh.instanceMatrix.needsUpdate = true;
      this.headMesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    this.bodyMesh.geometry.dispose();
    if (this.bodyMesh.material instanceof THREE.Material) {
      this.bodyMesh.material.dispose();
    }
    this.headMesh.geometry.dispose();
    if (this.headMesh.material instanceof THREE.Material) {
      this.headMesh.material.dispose();
    }
    this.bodyMesh.removeFromParent();
    this.headMesh.removeFromParent();
  }
}
