import * as THREE from 'three';
import { createProceduralTextures } from './TextureFactory.js';

export class MansionWorld {
  constructor(scene) {
    this.scene = scene;
    this.textures = createProceduralTextures();
    this.colliders = []; // { id, type: 'box'|'circle', minX, maxX, minZ, maxZ, x, z, r, active }
    this.interactables = [];
    this.animatedRefs = {
      terraceDoorsOpen: false,
      terraceDoorAngle: 0,
      exitGateOpen: false,
      exitGateAngle: 0,
      safeDoorOpen: false,
      safeDoorAngle: 0,
      bookshelfOpen: false,
      bookshelfSlide: 0,
      fountainPowered: false,
      moonDialOpen: false,
      lanternOnDesk: true,
    };

    this._buildMaterials();
    this._buildManorInterior();
    this._buildTerraceDoors();
    this._buildCourtyard();
    this._buildCourtyardProps();
    this._buildExitGate();
    this._buildFireflies();
    this._buildInteractMarker();
  }

  _buildMaterials() {
    this.mat = {
      woodDark: new THREE.MeshStandardMaterial({ color: 0x3b2517, roughness: 0.72, metalness: 0.08 }),
      woodWarm: new THREE.MeshStandardMaterial({ color: 0x5c3923, roughness: 0.62, metalness: 0.06 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xc9a358, roughness: 0.34, metalness: 0.82 }),
      iron: new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.55, metalness: 0.75 }),
      stone: new THREE.MeshStandardMaterial({ map: this.textures.stoneWall, roughness: 0.86, metalness: 0.05 }),
      stonePlain: new THREE.MeshStandardMaterial({ color: 0x5d646e, roughness: 0.85, metalness: 0.05 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x9ac0dc,
        roughness: 0.12,
        metalness: 0.1,
        transparent: true,
        opacity: 0.32,
      }),
      foliage: new THREE.MeshStandardMaterial({ color: 0x1e3627, roughness: 0.9, metalness: 0.0 }),
      water: new THREE.MeshStandardMaterial({
        color: 0x254860,
        emissive: 0x091a26,
        roughness: 0.18,
        metalness: 0.3,
        transparent: true,
        opacity: 0.82,
      }),
    };
  }

  addBoxCollider(minX, maxX, minZ, maxZ, id = null) {
    const c = { id, type: 'box', minX, maxX, minZ, maxZ, active: true };
    this.colliders.push(c);
    return c;
  }

  addCircleCollider(x, z, r, id = null) {
    const c = { id, type: 'circle', x, z, r, active: true };
    this.colliders.push(c);
    return c;
  }

  addInteractable({ id, label, x, y, z, radius = 2.35, zone = 'indoor' }) {
    this.interactables.push({
      id,
      label,
      position: new THREE.Vector3(x, y, z),
      radius,
      zone,
    });
  }

  _makeMesh(geo, mat, x, y, z, cast = true, receive = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    this.scene.add(m);
    return m;
  }

  _buildManorInterior() {
    // Parquet Floor (x: -9.5..9.5, z: -11.5..0.5)
    const floor = this._makeMesh(
      new THREE.PlaneGeometry(19, 12),
      new THREE.MeshStandardMaterial({ map: this.textures.parquet, roughness: 0.65 }),
      0,
      0,
      -5.5,
      false,
      true
    );
    floor.rotation.x = -Math.PI / 2;

    // Ornate Study Rug
    const rug = this._makeMesh(
      new THREE.PlaneGeometry(7.2, 4.8),
      new THREE.MeshStandardMaterial({ map: this.textures.rug, roughness: 0.9 }),
      0,
      0.015,
      -5.4,
      false,
      true
    );
    rug.rotation.x = -Math.PI / 2;

    // Ceiling
    const ceiling = this._makeMesh(
      new THREE.PlaneGeometry(19, 12),
      new THREE.MeshStandardMaterial({ color: 0x201812, roughness: 0.9 }),
      0,
      5.4,
      -5.5,
      false,
      false
    );
    ceiling.rotation.x = Math.PI / 2;

    // Exposed Ceiling Beams
    for (let z = -9.5; z <= -1.5; z += 4) {
      this._makeMesh(new THREE.BoxGeometry(19, 0.35, 0.4), this.mat.woodDark, 0, 5.2, z, false, false);
    }

    const wallMat = new THREE.MeshStandardMaterial({ map: this.textures.wallpaper, roughness: 0.85 });

    // North Back Wall (z = -11.2)
    this._makeMesh(new THREE.BoxGeometry(19.2, 5.5, 0.5), wallMat, 0, 2.75, -11.2, false, true);
    this.addBoxCollider(-9.8, 9.8, -11.6, -10.8);

    // West Wall (x = -9.4)
    this._makeMesh(new THREE.BoxGeometry(0.5, 5.5, 12), wallMat, -9.4, 2.75, -5.5, false, true);
    this.addBoxCollider(-9.8, -9.0, -11.5, 0.5);

    // East Wall (x = 9.4)
    this._makeMesh(new THREE.BoxGeometry(0.5, 5.5, 12), wallMat, 9.4, 2.75, -5.5, false, true);
    this.addBoxCollider(9.0, 9.8, -11.5, 0.5);

    // South Manor Facade Wall with wide doorway gap at x: -2.0..2.0 and gothic windows
    // Left facade segment (x: -9.5..-2.0)
    this._makeMesh(new THREE.BoxGeometry(7.5, 5.5, 0.55), wallMat, -5.75, 2.75, 0, true, true);
    this.addBoxCollider(-9.6, -2.0, -0.35, 0.35);
    // Right facade segment (x: 2.0..9.5)
    this._makeMesh(new THREE.BoxGeometry(7.5, 5.5, 0.55), wallMat, 5.75, 2.75, 0, true, true);
    this.addBoxCollider(2.0, 9.6, -0.35, 0.35);
    // Header lintel above terrace doorway
    this._makeMesh(new THREE.BoxGeometry(4.4, 1.8, 0.65), wallMat, 0, 4.6, 0, true, true);

    // Exterior stone cladding on south manor face + upper gable
    this._makeMesh(new THREE.BoxGeometry(19.8, 2.6, 0.7), this.mat.stone, 0, 6.7, 0.1, true, true);
    // Illuminated gothic window frames on south facade
    [-5.8, 5.8].forEach((wx) => {
      this._makeMesh(new THREE.BoxGeometry(2.2, 2.5, 0.62), this.mat.woodDark, wx, 2.8, 0, false, false);
      const paneMat = new THREE.MeshStandardMaterial({
        color: 0xd9a85f,
        emissive: 0x875421,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.68,
      });
      this._makeMesh(new THREE.BoxGeometry(1.85, 2.15, 0.66), paneMat, wx, 2.8, 0, false, false);
    });

    // Hanging Chandelier & Warm Indoor Light
    this._makeMesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8), this.mat.iron, 0, 4.5, -5.4, false, false);
    this._makeMesh(new THREE.TorusGeometry(0.95, 0.06, 8, 20), this.mat.brass, 0, 3.85, -5.4, false, false);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const cx = Math.cos(a) * 0.95;
      const cz = -5.4 + Math.sin(a) * 0.95;
      this._makeMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.25, 8), new THREE.MeshBasicMaterial({ color: 0xfff0d0 }), cx, 4.02, cz, false, false);
    }
    this.chandelierLight = new THREE.PointLight(0xffcb82, 24, 17, 1.6);
    this.chandelierLight.position.set(0, 3.6, -5.4);
    this.scene.add(this.chandelierLight);

    // ---------- 1. FIREPLACE HEARTH (West Wall) ----------
    this._makeMesh(new THREE.BoxGeometry(1.1, 2.4, 3.2), this.mat.stone, -8.65, 1.2, -5.5, true, true);
    this._makeMesh(new THREE.BoxGeometry(1.35, 0.22, 3.5), this.mat.woodDark, -8.55, 2.48, -5.5, true, true);
    // Firebox cavity + glowing embers
    this._makeMesh(new THREE.BoxGeometry(0.6, 1.15, 1.5), new THREE.MeshBasicMaterial({ color: 0x160c07 }), -8.22, 0.62, -5.5, false, false);
    this.emberMesh = this._makeMesh(
      new THREE.DodecahedronGeometry(0.38, 0),
      new THREE.MeshBasicMaterial({ color: 0xff7b29 }),
      -8.2,
      0.34,
      -5.5,
      false,
      false
    );
    this.fireLight = new THREE.PointLight(0xff7d30, 14, 9, 1.7);
    this.fireLight.position.set(-7.6, 0.95, -5.5);
    this.scene.add(this.fireLight);
    // Brass Plaque above fireplace
    this._makeMesh(new THREE.BoxGeometry(0.1, 0.55, 1.1), this.mat.brass, -8.1, 3.05, -5.5, false, false);
    this.addBoxCollider(-9.3, -7.9, -7.2, -3.8);
    this.addInteractable({
      id: 'fireplace_plaque',
      label: 'Inspect Fireplace Plaque',
      x: -7.5,
      y: 2.1,
      z: -5.5,
      radius: 2.4,
      zone: 'indoor',
    });

    // ---------- 2. MAHOGANY STUDY DESK (Northwest) ----------
    this._makeMesh(new THREE.BoxGeometry(2.8, 0.14, 1.4), this.mat.woodWarm, -5.4, 1.02, -8.8, true, true);
    [-6.6, -4.2].forEach((lx) => {
      [-9.35, -8.25].forEach((lz) => {
        this._makeMesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), this.mat.woodDark, lx, 0.5, lz, true, true);
      });
    });
    // Curator's Journal book on desk
    this._makeMesh(new THREE.BoxGeometry(0.55, 0.08, 0.42), new THREE.MeshStandardMaterial({ color: 0x702620, roughness: 0.8 }), -5.9, 1.13, -8.7, true, true);
    // Pickupable Brass Lantern on desk
    this.deskLanternGroup = new THREE.Group();
    this.deskLanternGroup.position.set(-4.65, 1.24, -8.75);
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 10), this.mat.brass);
    const lGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.24, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd785 })
    );
    lGlass.position.y = 0.16;
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 10), this.mat.brass);
    lCap.position.y = 0.34;
    this.deskLanternGroup.add(lBase, lGlass, lCap);
    this.scene.add(this.deskLanternGroup);

    this.addBoxCollider(-6.9, -3.9, -9.6, -8.0);
    this.addInteractable({
      id: 'study_desk',
      label: 'Inspect Study Desk & Lantern',
      x: -5.4,
      y: 1.5,
      z: -7.7,
      radius: 2.6,
      zone: 'indoor',
    });

    // ---------- 3. GRAND BOOKSHELF (North Wall) ----------
    this.bookshelfGroup = new THREE.Group();
    this.bookshelfGroup.position.set(0.3, 0, -10.45);
    const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.6, 0.75), this.mat.woodDark);
    shelfFrame.position.y = 1.8;
    shelfFrame.castShadow = true;
    shelfFrame.receiveShadow = true;
    this.bookshelfGroup.add(shelfFrame);
    // 4 prominent puzzle books
    const bookColors = [0x9f3330, 0x2f7d57, 0x356091, 0xc9a358];
    bookColors.forEach((col, i) => {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.52, 0.42),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
      );
      book.position.set(-0.9 + i * 0.6, 1.9, 0.26);
      this.bookshelfGroup.add(book);
    });
    // Decorative upper books
    for (let i = 0; i < 10; i++) {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.42 + (i % 3) * 0.05, 0.35),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x4b3527 : 0x2e353f, roughness: 0.8 })
      );
      b.position.set(-1.35 + i * 0.3, 2.75, 0.22);
      this.bookshelfGroup.add(b);
    }
    this.scene.add(this.bookshelfGroup);

    // Hidden brass compartment behind shelf (revealed when solved)
    this._makeMesh(new THREE.BoxGeometry(1.1, 0.8, 0.3), this.mat.brass, 0.3, 1.5, -10.85, false, false);

    this.addBoxCollider(-1.7, 2.3, -10.9, -9.9);
    this.addInteractable({
      id: 'grand_bookshelf',
      label: 'Examine Grand Bookshelf',
      x: 0.3,
      y: 2.0,
      z: -9.4,
      radius: 2.5,
      zone: 'indoor',
    });

    // ---------- 4. ASTRONOMER'S ORRERY TABLE (Northeast) ----------
    this._makeMesh(new THREE.CylinderGeometry(0.75, 0.85, 1.05, 16), this.mat.woodDark, 6.2, 0.52, -8.5, true, true);
    this.orreryGroup = new THREE.Group();
    this.orreryGroup.position.set(6.2, 1.48, -8.5);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 8, 24), this.mat.brass);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 24), this.mat.brass);
    ring2.rotation.x = Math.PI / 2.4;
    const sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), new THREE.MeshStandardMaterial({ color: 0xe6bf6e, emissive: 0x6b4d12 }));
    this.orreryGroup.add(ring1, ring2, sunCore);
    this.scene.add(this.orreryGroup);
    this.addCircleCollider(6.2, -8.5, 0.95);
    this.addInteractable({
      id: 'orrery_pedestal',
      label: 'Read Celestial Orrery',
      x: 6.2,
      y: 1.9,
      z: -7.5,
      radius: 2.3,
      zone: 'indoor',
    });

    // ---------- 5. ORNATE WALL SAFE (East Study Wall) ----------
    this._makeMesh(new THREE.BoxGeometry(0.45, 1.35, 1.35), this.mat.iron, 8.95, 1.7, -4.2, true, true);
    this.safeDoorPivot = new THREE.Group();
    this.safeDoorPivot.position.set(8.7, 1.7, -4.82);
    const safeDoor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.16, 1.16), this.mat.iron);
    safeDoor.position.set(0, 0, 0.62);
    const safeWheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 16), this.mat.brass);
    safeWheel.rotation.y = Math.PI / 2;
    safeWheel.position.set(-0.1, 0, 0.62);
    this.safeLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xd94b43 })
    );
    this.safeLed.position.set(-0.09, 0.36, 0.92);
    this.safeDoorPivot.add(safeDoor, safeWheel, this.safeLed);
    this.scene.add(this.safeDoorPivot);
    this.addInteractable({
      id: 'wall_safe',
      label: 'Inspect Wall Safe',
      x: 8.1,
      y: 1.8,
      z: -4.2,
      radius: 2.3,
      zone: 'indoor',
    });

    // ---------- Center Reading Table (low prop for depth) ----------
    this._makeMesh(new THREE.BoxGeometry(1.8, 0.1, 1.0), this.mat.woodWarm, 0, 0.72, -5.4, true, true);
    [-0.78, 0.78].forEach((x) => {
      [-5.8, -5.0].forEach((z) => {
        this._makeMesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), this.mat.woodDark, x, 0.35, z, true, true);
      });
    });
    this.addBoxCollider(-1.05, 1.05, -6.0, -4.8);
  }

  _buildTerraceDoors() {
    // Double French glass doors connecting indoor manor (z < 0) and outdoor terrace (z > 0)
    this.leftDoorPivot = new THREE.Group();
    this.leftDoorPivot.position.set(-1.95, 0, 0);
    const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(1.92, 3.55, 0.16), this.mat.woodDark);
    leftFrame.position.set(0.96, 1.78, 0);
    const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.7, 0.19), this.mat.glass);
    leftGlass.position.set(0.96, 1.9, 0);
    const leftHandle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), this.mat.brass);
    leftHandle.position.set(1.75, 1.55, 0.12);
    this.leftDoorPivot.add(leftFrame, leftGlass, leftHandle);
    this.scene.add(this.leftDoorPivot);

    this.rightDoorPivot = new THREE.Group();
    this.rightDoorPivot.position.set(1.95, 0, 0);
    const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(1.92, 3.55, 0.16), this.mat.woodDark);
    rightFrame.position.set(-0.96, 1.78, 0);
    const rightGlass = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.7, 0.19), this.mat.glass);
    rightGlass.position.set(-0.96, 1.9, 0);
    const rightHandle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), this.mat.brass);
    rightHandle.position.set(-1.75, 1.55, 0.12);
    this.rightDoorPivot.add(rightFrame, rightGlass, rightHandle);
    this.scene.add(this.rightDoorPivot);

    this.terraceDoorCollider = this.addBoxCollider(-2.0, 2.0, -0.35, 0.35, 'terrace_doors');

    this.addInteractable({
      id: 'terrace_doors',
      label: 'Open Terrace Doors (Courtyard)',
      x: 0,
      y: 1.9,
      z: -0.3,
      radius: 2.8,
      zone: 'both',
    });
  }

  _buildCourtyard() {
    // Expansive moonlit grass lawn (z: 0..24, x: -20..20)
    const lawn = this._makeMesh(
      new THREE.PlaneGeometry(40, 26),
      new THREE.MeshStandardMaterial({ map: this.textures.grass, roughness: 0.95 }),
      0,
      -0.02,
      13,
      false,
      true
    );
    lawn.rotation.x = -Math.PI / 2;

    // Cobblestone terrace & main walkways
    const cobbleMat = new THREE.MeshStandardMaterial({ map: this.textures.cobblestone, roughness: 0.82 });
    const terrace = this._makeMesh(new THREE.BoxGeometry(14, 0.12, 3.2), cobbleMat, 0, -0.02, 1.6, false, true);
    terrace.receiveShadow = true;

    // Main central cobblestone path from terrace to exit gate
    const mainPath = this._makeMesh(new THREE.PlaneGeometry(4.4, 15.5), cobbleMat, 0, 0.01, 9.2, false, true);
    mainPath.rotation.x = -Math.PI / 2;

    // Cross cobblestone paths to west moon-dial and east gazebo
    const crossPath = this._makeMesh(new THREE.PlaneGeometry(21, 3.2), cobbleMat, 0, 0.012, 7.6, false, true);
    crossPath.rotation.x = -Math.PI / 2;

    // Stone Perimeter Walls + Wrought-Iron Fence
    // West boundary (x = -13.5)
    this._makeMesh(new THREE.BoxGeometry(0.6, 2.4, 16.5), this.mat.stone, -13.5, 1.2, 8.2, true, true);
    this.addBoxCollider(-14.0, -13.0, 0, 16.6);
    // East boundary (x = 13.5)
    this._makeMesh(new THREE.BoxGeometry(0.6, 2.4, 16.5), this.mat.stone, 13.5, 1.2, 8.2, true, true);
    this.addBoxCollider(13.0, 14.0, 0, 16.6);
    // North courtyard wing walls joining manor corners
    this._makeMesh(new THREE.BoxGeometry(4.4, 2.4, 0.6), this.mat.stone, -11.5, 1.2, 0.1, true, true);
    this.addBoxCollider(-13.8, -9.2, -0.35, 0.55);
    this._makeMesh(new THREE.BoxGeometry(4.4, 2.4, 0.6), this.mat.stone, 11.5, 1.2, 0.1, true, true);
    this.addBoxCollider(9.2, 13.8, -0.35, 0.55);

    // South perimeter fence sections flanking Exit Gate (gap at x: -2.5..2.5)
    [-8.2, 8.2].forEach((fx) => {
      this._makeMesh(new THREE.BoxGeometry(10.8, 0.9, 0.55), this.mat.stone, fx, 0.45, 16.1, true, true);
      for (let i = -5; i <= 5; i++) {
        this._makeMesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), this.mat.iron, fx + i * 0.95, 1.85, 16.1, false, false);
      }
      this._makeMesh(new THREE.BoxGeometry(10.8, 0.1, 0.1), this.mat.iron, fx, 2.75, 16.1, false, false);
    });
    this.addBoxCollider(-13.8, -2.5, 15.6, 16.6);
    this.addBoxCollider(2.5, 13.8, 15.6, 16.6);

    // Sculpted Cypress Trees & Gothic Pines outside and along courtyard edges
    const treeCoords = [
      [-11.8, 3.2], [-11.6, 13.6], [11.8, 3.2], [11.6, 13.6],
      [-16.5, 6.0], [-16.0, 12.0], [16.5, 6.0], [16.0, 12.0],
      [-7.5, 19.5], [7.5, 19.5], [-13.5, 20.5], [13.5, 20.5],
    ];
    treeCoords.forEach(([tx, tz], i) => {
      const trunk = this._makeMesh(new THREE.CylinderGeometry(0.22, 0.32, 1.8, 7), this.mat.woodDark, tx, 0.9, tz, true, false);
      const h = 4.2 + (i % 3) * 0.9;
      this._makeMesh(new THREE.ConeGeometry(1.35, h, 8), this.mat.foliage, tx, 1.6 + h / 2, tz, true, false);
      if (Math.abs(tx) < 13 && tz < 15.5) {
        this.addCircleCollider(tx, tz, 0.85);
      }
      void trunk;
    });

    // Courtyard Post Lanterns (boosted when Gazebo power is restored!)
    this.courtyardLampLights = [];
    this.courtyardLampGlobes = [];
    const postCoords = [
      [-3.4, 2.6], [3.4, 2.6],
      [-3.2, 14.4], [3.2, 14.4],
    ];
    postCoords.forEach(([px, pz]) => {
      this._makeMesh(new THREE.CylinderGeometry(0.08, 0.12, 2.8, 8), this.mat.iron, px, 1.4, pz, true, false);
      const globeMat = new THREE.MeshStandardMaterial({
        color: 0xffd289,
        emissive: 0xffa63d,
        emissiveIntensity: 0.7,
      });
      const globe = this._makeMesh(new THREE.SphereGeometry(0.2, 10, 10), globeMat, px, 2.95, pz, false, false);
      this.courtyardLampGlobes.push(globe);
      this.addCircleCollider(px, pz, 0.28);
    });

    // Two economical courtyard point lights near terrace & gate
    const terraceLight = new THREE.PointLight(0xffbe73, 14, 14, 1.6);
    terraceLight.position.set(0, 3.2, 2.8);
    this.scene.add(terraceLight);
    this.courtyardLampLights.push(terraceLight);

    const gateLight = new THREE.PointLight(0x8db8e6, 10, 14, 1.6);
    gateLight.position.set(0, 3.6, 14.6);
    this.scene.add(gateLight);
    this.courtyardLampLights.push(gateLight);
  }

  _buildCourtyardProps() {
    // ---------- 6. GARDEN STATUE & PLAQUE (Northwest Courtyard) ----------
    this._makeMesh(new THREE.BoxGeometry(1.4, 1.2, 1.4), this.mat.stonePlain, -5.8, 0.6, 4.6, true, true);
    // Stylized gothic angel/owl monolith figure
    this._makeMesh(new THREE.CylinderGeometry(0.32, 0.44, 1.4, 10), this.mat.stonePlain, -5.8, 1.9, 4.6, true, true);
    this._makeMesh(new THREE.SphereGeometry(0.28, 12, 12), this.mat.stonePlain, -5.8, 2.82, 4.6, true, true);
    // Luminous brass plaque face
    this.statuePlaque = this._makeMesh(
      new THREE.BoxGeometry(0.85, 0.45, 0.08),
      this.mat.brass,
      -5.8,
      0.72,
      5.32,
      false,
      false
    );
    this.addBoxCollider(-6.6, -5.0, 3.8, 5.4);
    this.addInteractable({
      id: 'garden_statue',
      label: 'Inspect Garden Statue Plaque',
      x: -5.8,
      y: 1.5,
      z: 5.7,
      radius: 2.5,
      zone: 'outdoor',
    });

    // ---------- 7. CENTRAL COURTYARD FOUNTAIN ----------
    const rim = this._makeMesh(new THREE.CylinderGeometry(2.15, 2.35, 0.72, 20), this.mat.stonePlain, 0, 0.36, 7.6, true, true);
    void rim;
    this.fountainWater = this._makeMesh(
      new THREE.CylinderGeometry(1.9, 1.9, 0.14, 20),
      this.mat.water,
      0,
      0.66,
      7.6,
      false,
      true
    );
    this._makeMesh(new THREE.CylinderGeometry(0.38, 0.52, 1.7, 12), this.mat.stonePlain, 0, 1.15, 7.6, true, true);
    this._makeMesh(new THREE.CylinderGeometry(0.95, 0.35, 0.3, 14), this.mat.stonePlain, 0, 1.95, 7.6, true, true);
    this.fountainLight = new THREE.PointLight(0x52d6b6, 0, 10, 1.6);
    this.fountainLight.position.set(0, 1.6, 7.6);
    this.scene.add(this.fountainLight);

    this.addCircleCollider(0, 7.6, 2.4);
    this.addInteractable({
      id: 'courtyard_fountain',
      label: 'Inspect Courtyard Fountain',
      x: 0,
      y: 1.6,
      z: 7.6,
      radius: 3.6,
      zone: 'outdoor',
    });

    // ---------- 8. EAST GAZEBO PAVILION & BREAKER BOX ----------
    const gx = 8.6;
    const gz = 7.6;
    this._makeMesh(new THREE.CylinderGeometry(2.7, 2.9, 0.28, 8), this.mat.stonePlain, gx, 0.14, gz, true, true);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = gx + Math.cos(a) * 2.25;
      const pz = gz + Math.sin(a) * 2.25;
      this._makeMesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 8), this.mat.woodWarm, px, 1.7, pz, true, true);
      this.addCircleCollider(px, pz, 0.25);
    }
    this._makeMesh(new THREE.ConeGeometry(3.2, 1.7, 8), this.mat.woodDark, gx, 4.0, gz, true, false);
    // Breaker Box on pedestal inside gazebo
    this._makeMesh(new THREE.BoxGeometry(0.75, 1.45, 0.55), this.mat.iron, gx + 0.8, 0.95, gz, true, true);
    this.breakerLed = this._makeMesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xd94b43 }),
      gx + 0.4,
      1.42,
      gz,
      false,
      false
    );
    this.addBoxCollider(gx + 0.35, gx + 1.3, gz - 0.4, gz + 0.4);
    this.addInteractable({
      id: 'gazebo_breaker',
      label: 'Inspect Gazebo Breaker Box',
      x: gx - 0.1,
      y: 1.5,
      z: gz,
      radius: 2.7,
      zone: 'outdoor',
    });

    // ---------- 9. WEST MOON-DIAL PEDESTAL ----------
    const mx = -8.5;
    const mz = 10.6;
    this._makeMesh(new THREE.CylinderGeometry(0.65, 0.9, 1.15, 12), this.mat.stonePlain, mx, 0.58, mz, true, true);
    this.moonDialRing = this._makeMesh(new THREE.TorusGeometry(0.62, 0.08, 8, 24), this.mat.brass, mx, 1.24, mz, true, false);
    this.moonDialRing.rotation.x = Math.PI / 2;
    this.moonDialCore = this._makeMesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({ color: 0x99c2e8, emissive: 0x264b73, emissiveIntensity: 0.7 }),
      mx,
      1.68,
      mz,
      false,
      false
    );
    this.addCircleCollider(mx, mz, 1.0);
    this.addInteractable({
      id: 'moon_dial',
      label: 'Examine Moon-Dial Pedestal',
      x: mx,
      y: 1.7,
      z: mz,
      radius: 2.6,
      zone: 'outdoor',
    });
  }

  _buildExitGate() {
    // Tall stone gate piers
    [-2.75, 2.75].forEach((px) => {
      this._makeMesh(new THREE.BoxGeometry(0.95, 3.8, 0.95), this.mat.stone, px, 1.9, 16.1, true, true);
      this._makeMesh(new THREE.BoxGeometry(1.15, 0.25, 1.15), this.mat.stonePlain, px, 3.85, 16.1, true, true);
    });
    // Overhead wrought-iron arch sign
    this._makeMesh(new THREE.BoxGeometry(6.2, 0.28, 0.3), this.mat.iron, 0, 3.7, 16.1, true, false);

    // Hinged Double Iron Gates
    const buildGateLeaf = (sign) => {
      const pivot = new THREE.Group();
      pivot.position.set(sign * 2.25, 0, 16.1);
      const barFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.12), this.mat.iron);
      barFrame.position.set(-sign * 1.1, 0.45, 0);
      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.12), this.mat.iron);
      topFrame.position.set(-sign * 1.1, 3.1, 0);
      pivot.add(barFrame, topFrame);
      for (let i = 0; i < 6; i++) {
        const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.95, 6), this.mat.iron);
        picket.position.set(-sign * (0.22 + i * 0.36), 1.8, 0);
        pivot.add(picket);
      }
      this.scene.add(pivot);
      return pivot;
    };

    this.leftGatePivot = buildGateLeaf(-1);
    this.rightGatePivot = buildGateLeaf(1);

    // Brass keypad panel on right gate pillar
    this._makeMesh(new THREE.BoxGeometry(0.38, 0.55, 0.18), this.mat.brass, 2.35, 1.55, 15.58, false, false);
    this.gateLed = this._makeMesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xd94b43 }),
      2.35,
      1.78,
      15.48,
      false,
      false
    );

    // Golden escape beacon beyond gate (illuminates on victory)
    this.escapeBeaconLight = new THREE.PointLight(0xffd482, 0, 18, 1.4);
    this.escapeBeaconLight.position.set(0, 3.0, 19.5);
    this.scene.add(this.escapeBeaconLight);

    this.exitGateCollider = this.addBoxCollider(-2.5, 2.5, 15.7, 16.5, 'exit_gate');
    this.addInteractable({
      id: 'exit_gate',
      label: 'Inspect Estate Exit Gate',
      x: 0,
      y: 1.8,
      z: 14.9,
      radius: 3.1,
      zone: 'outdoor',
    });
  }

  _buildFireflies() {
    const count = 48;
    const pos = new Float32Array(count * 3);
    this.fireflySeeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 24;
      pos[i * 3 + 1] = 0.7 + Math.random() * 2.8;
      pos[i * 3 + 2] = 2.0 + Math.random() * 13.5;
      this.fireflySeeds[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xe6cf7c,
      size: 0.16,
      transparent: true,
      opacity: 0.8,
    });
    this.fireflies = new THREE.Points(geo, mat);
    this.scene.add(this.fireflies);
  }

  _buildInteractMarker() {
    const geo = new THREE.OctahedronGeometry(0.18, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xe8c474, wireframe: false });
    this.interactMarker = new THREE.Mesh(geo, mat);
    this.interactMarker.visible = false;
    this.scene.add(this.interactMarker);
  }

  setDeskLanternPickedUp(pickedUp) {
    this.animatedRefs.lanternOnDesk = !pickedUp;
    if (this.deskLanternGroup) {
      this.deskLanternGroup.visible = !pickedUp;
    }
  }

  setTerraceDoorsOpen(open) {
    this.animatedRefs.terraceDoorsOpen = open;
    if (this.terraceDoorCollider) {
      this.terraceDoorCollider.active = !open;
    }
    const doorInt = this.interactables.find((i) => i.id === 'terrace_doors');
    if (doorInt) {
      doorInt.label = open ? 'Close Terrace Doors' : 'Open Terrace Doors (Courtyard)';
    }
  }

  setBookshelfSolved() {
    this.animatedRefs.bookshelfOpen = true;
  }

  setCourtyardPowered() {
    this.animatedRefs.fountainPowered = true;
    this.breakerLed.material.color.setHex(0x52d699);
    this.fountainWater.material.emissive.setHex(0x1f6e62);
    this.fountainLight.intensity = 18;
    this.courtyardLampLights.forEach((l) => {
      l.intensity = 22;
    });
    this.courtyardLampGlobes.forEach((g) => {
      g.material.emissiveIntensity = 1.6;
    });
  }

  setSafeUnlocked() {
    this.animatedRefs.safeDoorOpen = true;
    this.safeLed.material.color.setHex(0x52d699);
  }

  setMoonDialSolved() {
    this.animatedRefs.moonDialOpen = true;
    this.moonDialCore.material.color.setHex(0xf2cf7e);
    this.moonDialCore.material.emissive.setHex(0x9a6f1d);
  }

  setExitGateUnlocked() {
    this.animatedRefs.exitGateOpen = true;
    if (this.exitGateCollider) {
      this.exitGateCollider.active = false;
    }
    this.gateLed.material.color.setHex(0x52d699);
    this.escapeBeaconLight.intensity = 34;
  }

  getNearestInteractable(playerPos) {
    let best = null;
    let bestDist = Infinity;
    for (const item of this.interactables) {
      const dx = item.position.x - playerPos.x;
      const dz = item.position.z - playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= item.radius && dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    return best;
  }

  update(dt, elapsed, nearestInteractable) {
    // Flicker fireplace & chandelier subtly
    const flicker = Math.sin(elapsed * 9.5) * 0.8 + Math.cos(elapsed * 14.2) * 0.5;
    this.fireLight.intensity = 14 + flicker * 1.4;
    this.emberMesh.scale.setScalar(0.96 + Math.sin(elapsed * 7.0) * 0.06);

    // Rotate Orrery & Moon-Dial
    this.orreryGroup.rotation.y += dt * 0.55;
    this.moonDialCore.rotation.y += dt * 0.9;
    this.moonDialCore.position.y = 1.68 + Math.sin(elapsed * 2.2) * 0.07;

    // Animate Terrace Doors
    const targetDoor = this.animatedRefs.terraceDoorsOpen ? Math.PI * 0.56 : 0;
    this.animatedRefs.terraceDoorAngle += (targetDoor - this.animatedRefs.terraceDoorAngle) * Math.min(1, dt * 6);
    this.leftDoorPivot.rotation.y = -this.animatedRefs.terraceDoorAngle;
    this.rightDoorPivot.rotation.y = this.animatedRefs.terraceDoorAngle;

    // Animate Bookshelf secret slide
    const targetShelf = this.animatedRefs.bookshelfOpen ? 1.05 : 0;
    this.animatedRefs.bookshelfSlide += (targetShelf - this.animatedRefs.bookshelfSlide) * Math.min(1, dt * 3.5);
    this.bookshelfGroup.position.x = 0.3 + this.animatedRefs.bookshelfSlide;

    // Animate Wall Safe door
    const targetSafe = this.animatedRefs.safeDoorOpen ? -Math.PI * 0.58 : 0;
    this.animatedRefs.safeDoorAngle += (targetSafe - this.animatedRefs.safeDoorAngle) * Math.min(1, dt * 4.5);
    this.safeDoorPivot.rotation.y = this.animatedRefs.safeDoorAngle;

    // Animate Estate Exit Gate
    const targetGate = this.animatedRefs.exitGateOpen ? Math.PI * 0.52 : 0;
    this.animatedRefs.exitGateAngle += (targetGate - this.animatedRefs.exitGateAngle) * Math.min(1, dt * 2.5);
    this.leftGatePivot.rotation.y = -this.animatedRefs.exitGateAngle;
    this.rightGatePivot.rotation.y = this.animatedRefs.exitGateAngle;

    // Animate Fountain shimmer
    if (this.animatedRefs.fountainPowered) {
      this.fountainLight.intensity = 17 + Math.sin(elapsed * 4.0) * 2.5;
    }

    // Drift fireflies gently
    const posAttr = this.fireflies.geometry.attributes.position;
    for (let i = 0; i < this.fireflySeeds.length; i++) {
      const seed = this.fireflySeeds[i];
      posAttr.setY(i, 1.0 + Math.sin(elapsed * 1.1 + seed) * 0.45 + (i % 3) * 0.5);
    }
    posAttr.needsUpdate = true;

    // Hovering brass marker over active interactable
    if (nearestInteractable) {
      this.interactMarker.visible = true;
      this.interactMarker.position.set(
        nearestInteractable.position.x,
        nearestInteractable.position.y + 0.75 + Math.sin(elapsed * 4.0) * 0.1,
        nearestInteractable.position.z
      );
      this.interactMarker.rotation.y = elapsed * 2.2;
    } else {
      this.interactMarker.visible = false;
    }
  }
}
