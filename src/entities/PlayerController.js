import * as THREE from 'three';

export class PlayerController {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    this.position = new THREE.Vector3(-1.4, 0, -4.6);
    this.radius = 0.42;
    this.facingYaw = Math.PI * 0.85; // Facing into the study toward desk & bookshelf
    this.walkCycle = 0;
    this.stepTimer = 0;

    // Third-person orbit camera state
    this.camYaw = 0.22;
    this.camPitch = 0.34;
    this.camDistance = 4.3;
    this.targetCamDistance = 4.8;
    this.camCurrentPos = new THREE.Vector3(-0.6, 3.2, -1.2);
    this.camLookTarget = new THREE.Vector3(-1.4, 1.38, -4.6);

    this.hasLantern = false;
    this.lanternOn = false;
    this.isOutdoor = false;

    this._buildCharacterModel();
  }

  _buildCharacterModel() {
    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    const coatMat = new THREE.MeshStandardMaterial({ color: 0x2b333d, roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x704d30, roughness: 0.65 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9b392, roughness: 0.65 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.85 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a358, roughness: 0.35, metalness: 0.8 });

    // Torso / Investigator trench coat
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.96, 12), coatMat);
    coat.position.y = 0.96;
    coat.castShadow = true;
    this.group.add(coat);

    // Belt & scarf collar
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.09, 12), trimMat);
    belt.position.y = 0.92;
    this.group.add(belt);

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.06, 8, 16), new THREE.MeshStandardMaterial({ color: 0x7c2a26, roughness: 0.85 }));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.44;
    this.group.add(scarf);

    // Head + Fedora Hat
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), skinMat);
    head.position.y = 1.66;
    head.castShadow = true;
    this.group.add(head);

    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 16), hatMat);
    hatBrim.position.y = 1.81;
    hatBrim.castShadow = true;
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.2, 14), hatMat);
    hatCrown.position.y = 1.92;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.215, 0.045, 14), brassMat);
    hatBand.position.y = 1.84;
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

    const armGeo = new THREE.CylinderGeometry(0.065, 0.06, 0.54, 8);
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.3, 1.36, 0);
    const leftArm = new THREE.Mesh(armGeo, coatMat);
    leftArm.position.y = -0.24;
    leftArm.castShadow = true;
    this.leftArmPivot.add(leftArm);
    this.group.add(this.leftArmPivot);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.3, 1.36, 0);
    const rightArm = new THREE.Mesh(armGeo, coatMat);
    rightArm.position.y = -0.24;
    rightArm.castShadow = true;
    this.rightArmPivot.add(rightArm);

    // Held Brass Lantern (shown once picked up from desk)
    this.heldLantern = new THREE.Group();
    this.heldLantern.position.set(0, -0.56, 0.14);
    this.heldLantern.visible = false;
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.06, 8), brassMat);
    this.heldLanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.18, 8),
      new THREE.MeshBasicMaterial({ color: 0x554834 })
    );
    this.heldLanternGlass.position.y = 0.12;
    const lTop = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 8), brassMat);
    lTop.position.y = 0.25;
    this.heldLantern.add(lBase, this.heldLanternGlass, lTop);
    this.rightArmPivot.add(this.heldLantern);

    this.group.add(this.rightArmPivot);

    // Dynamic Lantern PointLight attached to player
    this.lanternLight = new THREE.PointLight(0xffcb78, 0, 12.5, 1.55);
    this.lanternLight.position.set(0.35, 1.35, 0.45);
    this.group.add(this.lanternLight);

    this.scene.add(this.group);
  }

  setHasLantern(has) {
    this.hasLantern = has;
    this.heldLantern.visible = has;
  }

  setLanternOn(on) {
    this.lanternOn = this.hasLantern && on;
    this.heldLanternGlass.material.color.setHex(this.lanternOn ? 0xffe094 : 0x554834);
    this.lanternLight.intensity = this.lanternOn ? 16 : 0;
  }

  reset() {
    this.position.set(-1.4, 0, -4.6);
    this.facingYaw = Math.PI * 0.85;
    this.camYaw = 0.22;
    this.camPitch = 0.34;
    this.camDistance = 4.3;
    this.targetCamDistance = 4.8;
    this.camCurrentPos.set(-0.6, 3.2, -1.2);
    this.camLookTarget.set(-1.4, 1.38, -4.6);
    this.hasLantern = false;
    this.lanternOn = false;
    this.heldLantern.visible = false;
    this.lanternLight.intensity = 0;
    this.group.position.copy(this.position);
  }

  update(dt, elapsed, input, colliders, allowMovement, onFootstep, terraceDoorsOpen = false) {
    // Orbit camera controls remain responsive
    this.camYaw += input.camYaw;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + input.camPitch, 0.14, 0.88);
    if (input.zoomDelta) {
      this.targetCamDistance = THREE.MathUtils.clamp(this.targetCamDistance + input.zoomDelta, 3.2, 7.6);
    }

    let isMoving = false;

    if (allowMovement) {
      const moveMag = Math.hypot(input.moveX, input.moveY);
      if (moveMag > 0.04) {
        isMoving = true;
        const speed = (input.sprint ? 6.2 : 4.0) * Math.min(1, moveMag);

        // Camera-relative planar forward & right directions
        const forwardX = -Math.sin(this.camYaw);
        const forwardZ = -Math.cos(this.camYaw);
        const rightX = Math.cos(this.camYaw);
        const rightZ = -Math.sin(this.camYaw);

        // input.moveY is negative for forward (W / Stick Up)
        const dirX = rightX * input.moveX + forwardX * -input.moveY;
        const dirZ = rightZ * input.moveX + forwardZ * -input.moveY;
        const norm = Math.hypot(dirX, dirZ) || 1;
        const vx = (dirX / norm) * speed;
        const vz = (dirZ / norm) * speed;

        this.position.x += vx * dt;
        this.position.z += vz * dt;
        this._resolveCollisions(colliders);

        // Smoothly rotate character toward movement direction
        const desiredYaw = Math.atan2(dirX, dirZ);
        let diff = desiredYaw - this.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingYaw += diff * Math.min(1, dt * 11);

        // Walk cycle + footsteps
        const stepRate = input.sprint ? 11.5 : 8.2;
        this.walkCycle += dt * stepRate;
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          this.stepTimer = input.sprint ? 0.3 : 0.44;
          if (onFootstep) onFootstep(this.isOutdoor);
        }
      }
    }

    // Animate limbs
    if (isMoving) {
      const swing = Math.sin(this.walkCycle) * 0.55;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArmPivot.rotation.x = -swing * 0.7;
      this.rightArmPivot.rotation.x = this.lanternOn ? -0.75 + swing * 0.14 : swing * 0.7;
      this.group.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.05;
    } else {
      this.leftLeg.rotation.x *= 0.82;
      this.rightLeg.rotation.x *= 0.82;
      this.leftArmPivot.rotation.x *= 0.82;
      const targetRightArm = this.lanternOn ? -0.78 : 0;
      this.rightArmPivot.rotation.x += (targetRightArm - this.rightArmPivot.rotation.x) * Math.min(1, dt * 8);
      this.group.position.y = Math.sin(elapsed * 2.1) * 0.015;
    }

    // Lantern subtle warm flicker
    if (this.lanternOn) {
      this.lanternLight.intensity = 16.5 + Math.sin(elapsed * 11) * 1.1;
    }

    this.group.position.x = this.position.x;
    this.group.position.z = this.position.z;
    this.group.rotation.y = this.facingYaw;

    // Seamless Indoor / Outdoor detection
    this.isOutdoor = this.position.z > 0.25;

    // Third-person camera orbit + gentle indoor pull-in so walls never obscure character
    const desiredDist = input.zoomFocus
      ? 3.1
      : this.isOutdoor
        ? this.targetCamDistance
        : Math.min(this.targetCamDistance, 4.4);
    this.camDistance += (desiredDist - this.camDistance) * Math.min(1, dt * 6);

    const horizDist = this.camDistance * Math.cos(this.camPitch);
    const vertDist = this.camDistance * Math.sin(this.camPitch) + 1.5;

    const idealCamX = this.position.x + Math.sin(this.camYaw) * horizDist;
    const idealCamZ = this.position.z + Math.cos(this.camYaw) * horizDist;
    let idealCamY = this.position.y + vertDist;

    // Keep camera inside manor walls when indoors so closed doors/facade never block view
    let clampedX = idealCamX;
    let clampedZ = idealCamZ;
    if (!this.isOutdoor) {
      clampedX = THREE.MathUtils.clamp(clampedX, -8.5, 8.5);
      const maxIndoorZ = terraceDoorsOpen && Math.abs(this.position.x) < 2.2 ? 2.8 : -0.65;
      clampedZ = THREE.MathUtils.clamp(clampedZ, -10.3, maxIndoorZ);
      idealCamY = Math.min(idealCamY, 4.55);
    } else {
      clampedX = THREE.MathUtils.clamp(clampedX, -15.5, 15.5);
      clampedZ = THREE.MathUtils.clamp(clampedZ, -2.5, 22.5);
    }

    const camSmooth = Math.min(1, dt * 10);
    this.camCurrentPos.x += (clampedX - this.camCurrentPos.x) * camSmooth;
    this.camCurrentPos.y += (idealCamY - this.camCurrentPos.y) * camSmooth;
    this.camCurrentPos.z += (clampedZ - this.camCurrentPos.z) * camSmooth;

    const targetLookX = this.position.x;
    const targetLookY = this.position.y + 1.38;
    const targetLookZ = this.position.z;
    this.camLookTarget.x += (targetLookX - this.camLookTarget.x) * camSmooth;
    this.camLookTarget.y += (targetLookY - this.camLookTarget.y) * camSmooth;
    this.camLookTarget.z += (targetLookZ - this.camLookTarget.z) * camSmooth;

    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camLookTarget);
  }

  _resolveCollisions(colliders) {
    const r = this.radius;
    // Outer world bounds safety clamp
    this.position.x = THREE.MathUtils.clamp(this.position.x, -13.1, 13.1);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -10.6, 20.0);

    for (let pass = 0; pass < 2; pass++) {
      for (const c of colliders) {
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
              // Inside box fallback: push along shallowest axis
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
