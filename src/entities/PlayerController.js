import * as THREE from 'three';

export class PlayerController {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    this.position = new THREE.Vector3(-0.4, 0, -4.4);
    this.radius = 0.42;
    this.facingYaw = Math.PI; // Facing into Grand Foyer
    this.walkCycle = 0;
    this.stepTimer = 0;

    // Third-person orbit camera state
    this.camYaw = 0.16;
    this.camPitch = 0.34;
    this.camDistance = 4.4;
    this.targetCamDistance = 4.9;
    this.camCurrentPos = new THREE.Vector3(0.3, 3.2, -1.0);
    this.camLookTarget = new THREE.Vector3(-0.4, 1.4, -4.4);

    this.hasLantern = false;
    this.lanternOn = false;
    this.isOutdoor = false;
    this.currentRoom = 'Grand Foyer';
    this.currentRoomId = 'foyer';

    this._buildCharacterModel();
  }

  _buildCharacterModel() {
    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    const coatMat = new THREE.MeshStandardMaterial({ color: 0x2d3845, roughness: 0.74 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.62 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xdcb593, roughness: 0.64 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x1a1918, roughness: 0.82 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4ad5e, roughness: 0.3, metalness: 0.85 });

    // Layered Investigator Coat + Shoulder Capelet
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.35, 0.98, 14), coatMat);
    coat.position.y = 0.96;
    coat.castShadow = true;
    this.group.add(coat);

    const capelet = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.33, 0.28, 14), coatMat);
    capelet.position.y = 1.32;
    capelet.castShadow = true;
    this.group.add(capelet);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.09, 14), leatherMat);
    belt.position.y = 0.92;
    this.group.add(belt);

    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.06, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x8a2c27, roughness: 0.85 })
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.46;
    this.group.add(scarf);

    // VISIBLE 3D EXPLORER'S LEATHER BACKPACK on the character's back!
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 1.12, -0.28);
    const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.18), leatherMat);
    packBody.castShadow = true;
    const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.2), new THREE.MeshStandardMaterial({ color: 0x563218, roughness: 0.65 }));
    packFlap.position.y = 0.16;
    const buckleL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.04), brassMat);
    buckleL.position.set(-0.1, 0.08, -0.1);
    const buckleR = buckleL.clone();
    buckleR.position.x = 0.1;
    packGroup.add(packBody, packFlap, buckleL, buckleR);
    this.group.add(packGroup);

    // Head + Classic Detective Fedora
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), skinMat);
    head.position.y = 1.68;
    head.castShadow = true;
    this.group.add(head);

    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 16), hatMat);
    hatBrim.position.y = 1.83;
    hatBrim.castShadow = true;
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.21, 14), hatMat);
    hatCrown.position.y = 1.94;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.215, 0.05, 14), brassMat);
    hatBand.position.y = 1.86;
    this.group.add(hatBrim, hatCrown, hatBand);

    // Articulated Limbs
    const legGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.56, 8);
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e1814, roughness: 0.85 });
    this.leftLeg = new THREE.Mesh(legGeo, bootMat);
    this.leftLeg.position.set(-0.12, 0.28, 0);
    this.leftLeg.castShadow = true;
    this.rightLeg = new THREE.Mesh(legGeo, bootMat);
    this.rightLeg.position.set(0.12, 0.28, 0);
    this.rightLeg.castShadow = true;
    this.group.add(this.leftLeg, this.rightLeg);

    const armGeo = new THREE.CylinderGeometry(0.068, 0.06, 0.54, 8);
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.31, 1.36, 0);
    const leftArm = new THREE.Mesh(armGeo, coatMat);
    leftArm.position.y = -0.24;
    leftArm.castShadow = true;
    this.leftArmPivot.add(leftArm);
    this.group.add(this.leftArmPivot);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.31, 1.36, 0);
    const rightArm = new THREE.Mesh(armGeo, coatMat);
    rightArm.position.y = -0.24;
    rightArm.castShadow = true;
    this.rightArmPivot.add(rightArm);

    // Held Brass Lantern
    this.heldLantern = new THREE.Group();
    this.heldLantern.position.set(0, -0.56, 0.16);
    this.heldLantern.visible = false;
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.06, 8), brassMat);
    this.heldLanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.078, 0.19, 8),
      new THREE.MeshBasicMaterial({ color: 0x554834 })
    );
    this.heldLanternGlass.position.y = 0.13;
    const lTop = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 8), brassMat);
    lTop.position.y = 0.26;
    this.heldLantern.add(lBase, this.heldLanternGlass, lTop);
    this.rightArmPivot.add(this.heldLantern);

    this.group.add(this.rightArmPivot);

    // Dynamic Lantern PointLight
    this.lanternLight = new THREE.PointLight(0xffce7c, 0, 14, 1.5);
    this.lanternLight.position.set(0.35, 1.4, 0.48);
    this.group.add(this.lanternLight);

    this.scene.add(this.group);
  }

  setHasLantern(has) {
    this.hasLantern = has;
    this.heldLantern.visible = has;
  }

  setLanternOn(on) {
    this.lanternOn = this.hasLantern && on;
    this.heldLanternGlass.material.color.setHex(this.lanternOn ? 0xffe49c : 0x554834);
    this.lanternLight.intensity = this.lanternOn ? 18 : 0;
  }

  reset() {
    this.position.set(-0.4, 0, -4.4);
    this.facingYaw = Math.PI;
    this.camYaw = 0.16;
    this.camPitch = 0.34;
    this.camDistance = 4.4;
    this.targetCamDistance = 4.9;
    this.camCurrentPos.set(0.3, 3.2, -1.0);
    this.camLookTarget.set(-0.4, 1.4, -4.4);
    this.hasLantern = false;
    this.lanternOn = false;
    this.heldLantern.visible = false;
    this.lanternLight.intensity = 0;
    this.group.position.copy(this.position);
  }

  _updateRoomDetection() {
    const { x, z } = this.position;
    this.isOutdoor = z > 0.25;
    if (!this.isOutdoor) {
      if (x < -9.0) {
        this.currentRoom = 'West Music & Library Wing';
        this.currentRoomId = 'music';
      } else if (x > 9.0) {
        this.currentRoom = 'East Dining & Observatory Hall';
        this.currentRoomId = 'dining';
      } else {
        this.currentRoom = 'Grand Foyer & Study';
        this.currentRoomId = 'foyer';
      }
    } else {
      if (x > 8.5 && z > 4.5 && z < 13.0) {
        this.currentRoom = 'East Gazebo Pavilion';
        this.currentRoomId = 'gazebo';
      } else if (x < -8.5 && z > 6.5) {
        this.currentRoom = 'West Moon-Dial Sanctuary';
        this.currentRoomId = 'sanctuary';
      } else {
        this.currentRoom = 'Moonlit Courtyard';
        this.currentRoomId = 'courtyard';
      }
    }
  }

  update(dt, elapsed, input, colliderGrid, allowMovement, onFootstep, terraceDoorsOpen = false) {
    this.camYaw += input.camYaw;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + input.camPitch, 0.14, 0.88);
    if (input.zoomDelta) {
      this.targetCamDistance = THREE.MathUtils.clamp(this.targetCamDistance + input.zoomDelta, 3.0, 7.6);
    }

    let isMoving = false;
    if (allowMovement) {
      const moveMag = Math.hypot(input.moveX, input.moveY);
      if (moveMag > 0.04) {
        isMoving = true;
        const speed = (input.sprint ? 6.6 : 4.35) * Math.min(1, moveMag);

        const forwardX = -Math.sin(this.camYaw);
        const forwardZ = -Math.cos(this.camYaw);
        const rightX = Math.cos(this.camYaw);
        const rightZ = -Math.sin(this.camYaw);

        const dirX = rightX * input.moveX + forwardX * -input.moveY;
        const dirZ = rightZ * input.moveX + forwardZ * -input.moveY;
        const norm = Math.hypot(dirX, dirZ) || 1;

        this.position.x += (dirX / norm) * speed * dt;
        this.position.z += (dirZ / norm) * speed * dt;
        this._resolveCollisions(colliderGrid);

        const desiredYaw = Math.atan2(dirX, dirZ);
        let diff = desiredYaw - this.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingYaw += diff * Math.min(1, dt * 11);

        const stepRate = input.sprint ? 11.8 : 8.4;
        this.walkCycle += dt * stepRate;
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          this.stepTimer = input.sprint ? 0.28 : 0.42;
          if (onFootstep) onFootstep(this.isOutdoor);
        }
      }
    }

    if (isMoving) {
      const swing = Math.sin(this.walkCycle) * 0.56;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArmPivot.rotation.x = -swing * 0.7;
      this.rightArmPivot.rotation.x = this.lanternOn ? -0.78 + swing * 0.14 : swing * 0.7;
      this.group.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.05;
    } else {
      this.leftLeg.rotation.x *= 0.82;
      this.rightLeg.rotation.x *= 0.82;
      this.leftArmPivot.rotation.x *= 0.82;
      const targetRightArm = this.lanternOn ? -0.8 : 0;
      this.rightArmPivot.rotation.x += (targetRightArm - this.rightArmPivot.rotation.x) * Math.min(1, dt * 8);
      this.group.position.y = Math.sin(elapsed * 2.1) * 0.015;
    }

    if (this.lanternOn) {
      this.lanternLight.intensity = 18.5 + Math.sin(elapsed * 11.5) * 1.2;
    }

    this.group.position.x = this.position.x;
    this.group.position.z = this.position.z;
    this.group.rotation.y = this.facingYaw;

    this._updateRoomDetection();

    const desiredDist = input.zoomFocus
      ? 3.0
      : this.isOutdoor
        ? this.targetCamDistance
        : Math.min(this.targetCamDistance, 4.5);
    this.camDistance += (desiredDist - this.camDistance) * Math.min(1, dt * 6);

    const horizDist = this.camDistance * Math.cos(this.camPitch);
    const vertDist = this.camDistance * Math.sin(this.camPitch) + 1.5;

    let clampedX = this.position.x + Math.sin(this.camYaw) * horizDist;
    let clampedZ = this.position.z + Math.cos(this.camYaw) * horizDist;
    let idealCamY = this.position.y + vertDist;

    if (!this.isOutdoor) {
      clampedX = THREE.MathUtils.clamp(clampedX, -20.2, 20.2);
      const inDoorLane = terraceDoorsOpen && Math.abs(this.position.x) < 2.2;
      const maxIndoorZ = inDoorLane ? 2.6 : -0.65;
      clampedZ = THREE.MathUtils.clamp(clampedZ, -11.2, maxIndoorZ);
      idealCamY = Math.min(idealCamY, 4.8);
    } else {
      clampedX = THREE.MathUtils.clamp(clampedX, -20.5, 20.5);
      clampedZ = THREE.MathUtils.clamp(clampedZ, -2.5, 23.0);
    }

    const camSmooth = Math.min(1, dt * 10);
    this.camCurrentPos.x += (clampedX - this.camCurrentPos.x) * camSmooth;
    this.camCurrentPos.y += (idealCamY - this.camCurrentPos.y) * camSmooth;
    this.camCurrentPos.z += (clampedZ - this.camCurrentPos.z) * camSmooth;

    this.camLookTarget.x += (this.position.x - this.camLookTarget.x) * camSmooth;
    this.camLookTarget.y += (this.position.y + 1.4 - this.camLookTarget.y) * camSmooth;
    this.camLookTarget.z += (this.position.z - this.camLookTarget.z) * camSmooth;

    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camLookTarget);
  }

  _resolveCollisions(colliderGrid) {
    const r = this.radius;
    this.position.x = THREE.MathUtils.clamp(this.position.x, -20.4, 20.4);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -11.4, 20.5);

    // O(1) Spatial Hash Grid lookup: only checks colliders in neighboring 4m cells!
    const nearby = colliderGrid.queryRadius(this.position.x, this.position.z, r + 0.6);
    this.lastCheckedColliders = nearby.length;

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < nearby.length; i++) {
        const c = nearby[i];
        if (!c.active) continue;
        if (c.type === 'box') {
          const closestX = THREE.MathUtils.clamp(this.position.x, c.minX, c.maxX);
          const closestZ = THREE.MathUtils.clamp(this.position.z, c.minZ, c.maxZ);
          const dx = this.position.x - closestX;
          const dz = this.position.z - closestZ;
          const distSq = dx * dx + dz * dz;
          if (distSq < r * r) {
            const dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
              const push = r - dist;
              this.position.x += (dx / dist) * push;
              this.position.z += (dz / dist) * push;
            } else {
              const left = Math.abs(this.position.x - c.minX);
              const right = Math.abs(c.maxX - this.position.x);
              const top = Math.abs(this.position.z - c.minZ);
              const bottom = Math.abs(c.maxZ - this.position.z);
              const m = Math.min(left, right, top, bottom);
              if (m === left) this.position.x = c.minX - r;
              else if (m === right) this.position.x = c.maxX + r;
              else if (m === top) this.position.z = c.minZ - r;
              else this.position.z = c.maxZ + r;
            }
          }
        } else if (c.type === 'circle') {
          const dx = this.position.x - c.x;
          const dz = this.position.z - c.z;
          const minDist = r + c.r;
          const distSq = dx * dx + dz * dz;
          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq) || 0.001;
            const push = minDist - dist;
            this.position.x += (dx / dist) * push;
            this.position.z += (dz / dist) * push;
          }
        }
      }
    }
  }
}
