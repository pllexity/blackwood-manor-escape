import * as THREE from 'three';
import { createProceduralTextures } from './TextureFactory.js';
import { SpatialGrid } from '../engine/SpatialGrid.js';

/**
 * Engine-Optimized 5-Wing Blackwood Manor Estate:
 *  - THREE.InstancedMesh batching for pickets, trees, gazebo columns, lamp posts, beams & books
 *  - O(1) 2D Spatial Hash Grids for colliders and interactables (scales to 100x worlds)
 *  - Pure GPU GLSL ShaderMaterial particles (zero CPU updates / zero buffer uploads)
 *  - Physically-based normal/roughness maps + clearcoat MeshPhysicalMaterial + PMREM reflections
 *  - Static matrix freezing (matrixAutoUpdate = false) & zone-based dynamic PointLight culling
 */
export class MansionWorld {
  constructor(scene) {
    this.scene = scene;
    this.textures = createProceduralTextures();

    this.colliderGrid = new SpatialGrid(4.0);
    this.interactableGrid = new SpatialGrid(5.0);
    this.colliders = [];
    this.interactables = [];
    this.glintRings = [];
    this.instancedBatches = 0;
    this.culledLightCount = 0;

    this._dummy = new THREE.Object3D();

    this.animatedRefs = {
      terraceDoorsOpen: false,
      terraceDoorAngle: 0,
      exitGateOpen: false,
      exitGateAngle: 0,
      safeDoorOpen: false,
      safeDoorAngle: 0,
      bookshelfOpen: false,
      bookshelfSlide: 0,
      pianoSolved: false,
      fountainPowered: false,
      moonDialOpen: false,
      lanternOnDesk: true,
    };

    this._buildMaterials();
    this._buildManorShell();
    this._buildGrandFoyer();
    this._buildWestMusicRoom();
    this._buildEastDiningHall();
    this._buildTerraceDoors();
    this._buildCourtyard();
    this._buildCourtyardLandmarks();
    this._buildExitGate();
    this._buildGPUShaderParticles();
    this._buildInteractMarker();
  }

  _buildMaterials() {
    this.mat = {
      woodDark: new THREE.MeshStandardMaterial({ color: 0x372115, roughness: 0.64, metalness: 0.08 }),
      woodWarm: new THREE.MeshStandardMaterial({ color: 0x623b22, roughness: 0.5, metalness: 0.08 }),
      // Clearcoated glossy piano mahogany (photorealistic specular highlights via PMREM!)
      pianoGloss: new THREE.MeshPhysicalMaterial({
        color: 0x32120f,
        roughness: 0.16,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      }),
      mahogany: new THREE.MeshStandardMaterial({ color: 0x4b1d18, roughness: 0.36, metalness: 0.14 }),
      velvet: new THREE.MeshStandardMaterial({ color: 0x6e1e20, roughness: 0.94, metalness: 0.02 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xd8b262, roughness: 0.24, metalness: 0.9 }),
      copper: new THREE.MeshStandardMaterial({ color: 0xbd6e3e, roughness: 0.32, metalness: 0.84 }),
      iron: new THREE.MeshStandardMaterial({ color: 0x252a32, roughness: 0.42, metalness: 0.85 }),
      stone: new THREE.MeshStandardMaterial({
        map: this.textures.stoneWall,
        normalMap: this.textures.stoneNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.86,
      }),
      stonePlain: new THREE.MeshStandardMaterial({ color: 0x69727e, roughness: 0.8 }),
      marble: new THREE.MeshPhysicalMaterial({
        color: 0xdad4c7,
        roughness: 0.26,
        metalness: 0.04,
        clearcoat: 0.35,
        clearcoatRoughness: 0.2,
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: 0x9ec8e8,
        roughness: 0.06,
        metalness: 0.05,
        reflectivity: 0.95,
        transparent: true,
        opacity: 0.34,
      }),
      foliage: new THREE.MeshStandardMaterial({ color: 0x1e3c2a, roughness: 0.88 }),
      water: new THREE.MeshPhysicalMaterial({
        color: 0x21506a,
        emissive: 0x0a1e2b,
        roughness: 0.08,
        metalness: 0.15,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.82,
      }),
      wallpaper: new THREE.MeshStandardMaterial({
        map: this.textures.wallpaper,
        normalMap: this.textures.wallpaperNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.8,
      }),
      parquet: new THREE.MeshStandardMaterial({
        map: this.textures.parquet,
        normalMap: this.textures.parquetNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: this.textures.parquetRoughness,
        roughness: 0.56,
        metalness: 0.06,
      }),
      cobble: new THREE.MeshStandardMaterial({
        map: this.textures.cobblestone,
        normalMap: this.textures.cobblestoneNormal,
        normalScale: new THREE.Vector2(1.0, 1.0),
        roughnessMap: this.textures.cobblestoneRoughness,
        roughness: 0.78,
        metalness: 0.1,
      }),
    };
  }

  addBoxCollider(minX, maxX, minZ, maxZ, id = null) {
    const c = { id, type: 'box', minX, maxX, minZ, maxZ, active: true };
    this.colliders.push(c);
    this.colliderGrid.insert(c, minX, maxX, minZ, maxZ);
    return c;
  }

  addCircleCollider(x, z, r, id = null) {
    const c = { id, type: 'circle', x, z, r, active: true };
    this.colliders.push(c);
    this.colliderGrid.insert(c, x - r, x + r, z - r, z + r);
    return c;
  }

  addInteractable({ id, label, x, y, z, radius = 2.45, room = 'foyer' }) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.42, 24),
      new THREE.MeshBasicMaterial({
        color: 0xe8c474,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.035, z);
    this.scene.add(ring);
    this.glintRings.push({ mesh: ring, id });

    const entry = {
      id,
      label,
      position: new THREE.Vector3(x, y, z),
      radius,
      room,
    };
    this.interactables.push(entry);
    this.interactableGrid.insert(entry, x - radius, x + radius, z - radius, z + radius);
  }

  /**
   * Creates a static mesh and freezes its transform matrix (zero CPU transform traversal per frame).
   */
  _makeStatic(geo, mat, x, y, z, cast = false, receive = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    this.scene.add(m);
    return m;
  }

  _makeDynamic(geo, mat, x, y, z, cast = true, receive = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    this.scene.add(m);
    return m;
  }

  /**
   * Batches N identical geometries into a single GPU InstancedMesh draw call.
   */
  _makeInstanced(geo, mat, transforms, { cast = false, receive = true } = {}) {
    const mesh = new THREE.InstancedMesh(geo, mat, transforms.length);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    transforms.forEach((t, idx) => {
      this._dummy.position.set(t.x, t.y, t.z);
      this._dummy.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0);
      this._dummy.scale.set(t.sx || 1, t.sy || 1, t.sz || 1);
      this._dummy.updateMatrix();
      mesh.setMatrixAt(idx, this._dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    this.scene.add(mesh);
    this.instancedBatches += 1;
    return mesh;
  }

  _addFramedPortrait(x, y, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.85, 0.1), this.mat.brass);
    const canvas = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 1.56),
      new THREE.MeshStandardMaterial({ map: this.textures.portrait, roughness: 0.6 })
    );
    canvas.position.z = 0.055;
    g.add(frame, canvas);
    g.matrixAutoUpdate = false;
    g.updateMatrix();
    this.scene.add(g);
  }

  _buildManorShell() {
    const floor = this._makeDynamic(new THREE.PlaneGeometry(42.4, 12.2), this.mat.parquet, 0, 0, -6.0, false, true);
    floor.rotation.x = -Math.PI / 2;
    floor.matrixAutoUpdate = false;
    floor.updateMatrix();

    const ceiling = this._makeDynamic(
      new THREE.PlaneGeometry(42.4, 12.2),
      new THREE.MeshStandardMaterial({ color: 0x221912, roughness: 0.9 }),
      0,
      5.6,
      -6.0,
      false,
      false
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.matrixAutoUpdate = false;
    ceiling.updateMatrix();

    // Instanced Ceiling Beams (7 -> 1 draw call)
    const beamTransforms = [];
    for (let x = -18; x <= 18; x += 6) {
      beamTransforms.push({ x, y: 5.42, z: -6.0 });
    }
    this._makeInstanced(new THREE.BoxGeometry(0.36, 0.32, 12.2), this.mat.woodDark, beamTransforms);

    // Outer Walls
    this._makeStatic(new THREE.BoxGeometry(42.6, 5.7, 0.5), this.mat.wallpaper, 0, 2.85, -12.0, false, true);
    this.addBoxCollider(-21.4, 21.4, -12.4, -11.65);

    this._makeStatic(new THREE.BoxGeometry(0.5, 5.7, 12.4), this.mat.wallpaper, -21.0, 2.85, -6.0, false, true);
    this.addBoxCollider(-21.4, -20.65, -12.2, 0.4);

    this._makeStatic(new THREE.BoxGeometry(0.5, 5.7, 12.4), this.mat.wallpaper, 21.0, 2.85, -6.0, false, true);
    this.addBoxCollider(20.65, 21.4, -12.2, 0.4);

    // West & East Interior Partition Walls with Archways
    [-9.0, 9.0].forEach((wx) => {
      this._makeStatic(new THREE.BoxGeometry(0.45, 5.6, 6.4), this.mat.wallpaper, wx, 2.8, -8.8, true, true);
      this.addBoxCollider(wx - 0.35, wx + 0.35, -12.2, -5.5);
      this._makeStatic(new THREE.BoxGeometry(0.45, 5.6, 2.2), this.mat.wallpaper, wx, 2.8, -1.0, true, true);
      this.addBoxCollider(wx - 0.35, wx + 0.35, -2.0, 0.35);
      this._makeStatic(new THREE.BoxGeometry(0.62, 1.85, 3.8), this.mat.woodDark, wx, 4.7, -3.7);
      this._makeStatic(new THREE.BoxGeometry(0.62, 4.0, 0.28), this.mat.woodWarm, wx, 2.0, -5.5);
      this._makeStatic(new THREE.BoxGeometry(0.62, 4.0, 0.28), this.mat.woodWarm, wx, 2.0, -1.95);
    });

    // South Facade Wall (z = 0)
    this._makeStatic(new THREE.BoxGeometry(19.0, 5.7, 0.55), this.mat.wallpaper, -11.5, 2.85, 0, true, true);
    this.addBoxCollider(-21.2, -2.0, -0.35, 0.35);
    this._makeStatic(new THREE.BoxGeometry(19.0, 5.7, 0.55), this.mat.wallpaper, 11.5, 2.85, 0, true, true);
    this.addBoxCollider(2.0, 21.2, -0.35, 0.35);
    this._makeStatic(new THREE.BoxGeometry(4.6, 1.9, 0.65), this.mat.wallpaper, 0, 4.7, 0, true, true);

    // Exterior Second Story, Slate Roof & Chimney
    this._makeStatic(new THREE.BoxGeometry(42.8, 3.4, 0.75), this.mat.stone, 0, 7.2, 0.12, true, true);
    const roof = this._makeDynamic(
      new THREE.CylinderGeometry(0.1, 10.5, 44, 4),
      new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.82 }),
      0,
      10.6,
      -5.5,
      false,
      false
    );
    roof.rotation.z = Math.PI / 2;
    roof.rotation.x = Math.PI / 4;
    roof.scale.set(0.45, 1, 0.8);
    roof.matrixAutoUpdate = false;
    roof.updateMatrix();

    this._makeStatic(new THREE.BoxGeometry(1.7, 6.0, 1.7), this.mat.stone, -6.2, 10.5, -11.4, true, false);

    // Instanced South Facade Windows + Volumetric Moonbeams
    const winPositions = [-15.0, -5.6, 5.6, 15.0];
    this._makeInstanced(
      new THREE.BoxGeometry(2.5, 2.8, 0.64),
      this.mat.woodDark,
      winPositions.map((wx) => ({ x: wx, y: 2.95, z: 0 }))
    );
    this._makeInstanced(
      new THREE.BoxGeometry(2.1, 2.4, 0.68),
      new THREE.MeshStandardMaterial({
        color: 0xe3b86d,
        emissive: 0x996426,
        emissiveIntensity: 0.52,
        transparent: true,
        opacity: 0.65,
      }),
      winPositions.map((wx) => ({ x: wx, y: 2.95, z: 0 }))
    );
    this._makeInstanced(
      new THREE.PlaneGeometry(2.0, 4.2),
      new THREE.MeshBasicMaterial({
        color: 0x8bb6e6,
        transparent: true,
        opacity: 0.055,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      winPositions.map((wx) => ({ x: wx, y: 1.35, z: -1.7, rx: -Math.PI / 3.2 }))
    );

    // Instanced Upper Attic Windows
    this._makeInstanced(
      new THREE.BoxGeometry(1.5, 1.8, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xc59a56, emissive: 0x5c3c14, emissiveIntensity: 0.6 }),
      [-15.0, -5.6, 0, 5.6, 15.0].map((wx) => ({ x: wx, y: 7.3, z: 0.18 }))
    );

    // Instanced Wall Sconces across all 3 wings (4 sconces -> 2 draw calls!)
    const sconceX = [-15.0, -4.4, 4.4, 15.0];
    this._makeInstanced(
      new THREE.BoxGeometry(0.16, 0.36, 0.14),
      this.mat.brass,
      sconceX.map((x) => ({ x, y: 3.05, z: -11.68 }))
    );
    this._makeInstanced(
      new THREE.ConeGeometry(0.055, 0.16, 8),
      new THREE.MeshBasicMaterial({ color: 0xffca66 }),
      sconceX.map((x) => ({ x, y: 3.3, z: -11.55 }))
    );
  }

  _buildGrandFoyer() {
    const rug = this._makeDynamic(
      new THREE.PlaneGeometry(8.0, 5.2),
      new THREE.MeshStandardMaterial({ map: this.textures.rug, roughness: 0.88 }),
      0,
      0.016,
      -5.8,
      false,
      true
    );
    rug.rotation.x = -Math.PI / 2;
    rug.matrixAutoUpdate = false;
    rug.updateMatrix();

    // 6-Candle Grand Chandelier (Environmental Clue #1: 6 candles — instanced candles!)
    this._makeStatic(new THREE.CylinderGeometry(0.055, 0.055, 1.6, 8), this.mat.iron, 0, 4.75, -5.8);
    this._makeStatic(new THREE.TorusGeometry(1.25, 0.075, 10, 28), this.mat.brass, 0, 3.92, -5.8);

    const candlePos = [];
    const flamePos = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const cx = Math.cos(a) * 1.25;
      const cz = -5.8 + Math.sin(a) * 1.25;
      candlePos.push({ x: cx, y: 4.16, z: cz });
      flamePos.push({ x: cx, y: 4.45, z: cz });
    }
    this._makeInstanced(new THREE.CylinderGeometry(0.068, 0.072, 0.38, 10), this.mat.marble, candlePos);
    this._makeInstanced(new THREE.ConeGeometry(0.08, 0.22, 8), new THREE.MeshBasicMaterial({ color: 0xffd269 }), flamePos);

    this.chandelierLight = new THREE.PointLight(0xffcb82, 34, 21, 1.45);
    this.chandelierLight.position.set(0, 3.65, -5.8);
    this.scene.add(this.chandelierLight);

    this._addFramedPortrait(5.4, 2.9, -11.7, 0);

    // 1. FIREPLACE + 3D 9:00 MANTEL CLOCK
    const fx = -6.0;
    const fz = -11.2;
    this._makeStatic(new THREE.BoxGeometry(3.4, 2.35, 1.2), this.mat.stone, fx, 1.18, fz, true, true);
    this._makeStatic(new THREE.BoxGeometry(3.8, 0.24, 1.45), this.mat.woodDark, fx, 2.45, fz + 0.05, true, true);
    this._makeStatic(new THREE.BoxGeometry(1.6, 1.2, 0.7), new THREE.MeshBasicMaterial({ color: 0x140a06 }), fx, 0.65, fz + 0.35);

    this.emberMesh = this._makeDynamic(new THREE.DodecahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: 0xff7b29 }), fx, 0.38, fz + 0.45, false, false);
    this.fireFlame2 = this._makeDynamic(new THREE.ConeGeometry(0.24, 0.65, 7), new THREE.MeshBasicMaterial({ color: 0xffc64b }), fx - 0.14, 0.62, fz + 0.45, false, false);
    this.fireLight = new THREE.PointLight(0xff7e30, 22, 13, 1.55);
    this.fireLight.position.set(fx, 1.1, fz + 1.15);
    this.scene.add(this.fireLight);

    // 3D Readable 9:00 Mantel Clock
    this._makeStatic(new THREE.BoxGeometry(0.86, 0.96, 0.42), this.mat.pianoGloss, fx, 3.04, fz + 0.15, true, true);
    this._makeStatic(
      new THREE.CircleGeometry(0.36, 28),
      new THREE.MeshStandardMaterial({ map: this.textures.clockFace, roughness: 0.3 }),
      fx,
      3.06,
      fz + 0.38
    );
    this._makeStatic(new THREE.BoxGeometry(0.9, 0.46, 0.08), this.mat.brass, fx + 1.15, 2.95, fz + 0.25);

    this.addBoxCollider(fx - 1.8, fx + 1.8, fz - 0.7, fz + 0.75);
    this.addInteractable({
      id: 'fireplace_plaque',
      label: 'Inspect Fireplace, Mantel Clock & Plaque',
      x: fx,
      y: 2.3,
      z: fz + 1.1,
      radius: 2.7,
      room: 'foyer',
    });

    // 2. GRAND BOOKSHELF (5 Standout Volumes)
    this.bookshelfGroup = new THREE.Group();
    this.bookshelfGroup.position.set(0.5, 0, -11.3);
    const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.9, 0.85), this.mat.woodDark);
    shelfFrame.position.y = 1.95;
    shelfFrame.castShadow = true;
    shelfFrame.receiveShadow = true;
    this.bookshelfGroup.add(shelfFrame);

    const bookColors = [0x356091, 0xa82e2a, 0x242428, 0xd1a23f, 0x2b7e55];
    bookColors.forEach((col, i) => {
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.58, 0.46), new THREE.MeshStandardMaterial({ color: col, roughness: 0.48 }));
      book.position.set(-1.1 + i * 0.55, 1.95, 0.3);
      this.bookshelfGroup.add(book);
    });
    // Batch upper decorative books into one InstancedMesh attached to bookshelfGroup!
    const decoGeo = new THREE.BoxGeometry(0.2, 0.46, 0.36);
    const decoBooks = new THREE.InstancedMesh(decoGeo, new THREE.MeshStandardMaterial({ color: 0x4b3426, roughness: 0.75 }), 12);
    for (let i = 0; i < 12; i++) {
      this._dummy.position.set(-1.65 + i * 0.3, 2.9, 0.24);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.scale.set(1, 0.9 + (i % 3) * 0.14, 1);
      this._dummy.updateMatrix();
      decoBooks.setMatrixAt(i, this._dummy.matrix);
    }
    decoBooks.instanceMatrix.needsUpdate = true;
    this.bookshelfGroup.add(decoBooks);
    this.instancedBatches += 1;
    this.scene.add(this.bookshelfGroup);

    this._makeStatic(new THREE.BoxGeometry(1.1, 0.8, 0.28), this.mat.brass, 0.5, 1.6, -11.75);
    this.addBoxCollider(-1.7, 2.7, -11.8, -10.75);
    this.addInteractable({
      id: 'grand_bookshelf',
      label: 'Examine Grand Bookshelf',
      x: 0.5,
      y: 2.1,
      z: -10.1,
      radius: 2.6,
      room: 'foyer',
    });

    // 3. MAHOGANY STUDY DESK & BRASS LANTERN
    const dx = 5.4;
    const dz = -8.6;
    this._makeStatic(new THREE.BoxGeometry(2.8, 0.15, 1.45), this.mat.mahogany, dx, 1.02, dz, true, true);
    this._makeInstanced(
      new THREE.BoxGeometry(0.14, 1.0, 0.14),
      this.mat.woodDark,
      [
        { x: dx - 1.25, y: 0.5, z: dz - 0.58 },
        { x: dx + 1.25, y: 0.5, z: dz - 0.58 },
        { x: dx - 1.25, y: 0.5, z: dz + 0.58 },
        { x: dx + 1.25, y: 0.5, z: dz + 0.58 },
      ]
    );
    this._makeStatic(new THREE.BoxGeometry(0.58, 0.09, 0.44), this.mat.velvet, dx - 0.55, 1.14, dz + 0.06);
    this._makeStatic(new THREE.BoxGeometry(0.45, 0.02, 0.34), this.mat.marble, dx + 0.1, 1.11, dz - 0.15);

    this.deskLanternGroup = new THREE.Group();
    this.deskLanternGroup.position.set(dx + 0.72, 1.24, dz + 0.08);
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.09, 10), this.mat.brass);
    const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.25, 10), new THREE.MeshBasicMaterial({ color: 0xffe290 }));
    lGlass.position.y = 0.17;
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.13, 10), this.mat.brass);
    lCap.position.y = 0.36;
    this.deskLanternGroup.add(lBase, lGlass, lCap);
    this.scene.add(this.deskLanternGroup);

    this.addBoxCollider(dx - 1.55, dx + 1.55, dz - 0.85, dz + 0.85);
    this.addInteractable({
      id: 'study_desk',
      label: 'Inspect Study Desk & Lantern',
      x: dx,
      y: 1.55,
      z: dz + 1.15,
      radius: 2.6,
      room: 'foyer',
    });

    // Velvet armchair
    this._makeStatic(new THREE.BoxGeometry(1.1, 0.48, 1.0), this.mat.velvet, -5.8, 0.36, -7.2, true, true);
    this._makeStatic(new THREE.BoxGeometry(1.1, 0.95, 0.22), this.mat.velvet, -5.8, 0.82, -7.6, true, true);
    this.addBoxCollider(-6.45, -5.15, -7.8, -6.6);
  }

  _buildWestMusicRoom() {
    const musicRug = this._makeDynamic(
      new THREE.PlaneGeometry(7.2, 6.0),
      new THREE.MeshStandardMaterial({ color: 0x1e3834, roughness: 0.9 }),
      -15.0,
      0.015,
      -6.2,
      false,
      true
    );
    musicRug.rotation.x = -Math.PI / 2;
    musicRug.matrixAutoUpdate = false;
    musicRug.updateMatrix();

    this.musicLight = new THREE.PointLight(0xffcf8f, 28, 18, 1.45);
    this.musicLight.position.set(-15.0, 3.9, -6.0);
    this.scene.add(this.musicLight);

    this._addFramedPortrait(-18.2, 2.9, -11.7, 0);
    this._addFramedPortrait(-11.8, 2.9, -11.7, 0);

    [-9.2, -3.2].forEach((bz) => {
      this._makeStatic(new THREE.BoxGeometry(0.8, 3.8, 3.2), this.mat.woodDark, -20.3, 1.9, bz, true, true);
      this.addBoxCollider(-20.9, -19.7, bz - 1.7, bz + 1.7);
    });

    // 4. CLEARCOATED GLOSSY GRAND PIANO
    const px = -15.4;
    const pz = -8.2;
    this._makeStatic(new THREE.BoxGeometry(3.0, 0.55, 2.1), this.mat.pianoGloss, px, 1.15, pz, true, true);
    const lid = this._makeDynamic(new THREE.BoxGeometry(2.9, 0.08, 1.9), this.mat.pianoGloss, px, 1.78, pz - 0.35, true, true);
    lid.rotation.x = 0.42;
    lid.matrixAutoUpdate = false;
    lid.updateMatrix();

    this._makeStatic(new THREE.BoxGeometry(2.5, 0.1, 0.42), this.mat.marble, px, 1.0, pz + 1.12);
    const blackKeys = [];
    for (let k = 0; k < 8; k++) blackKeys.push({ x: px - 1.05 + k * 0.3, y: 1.03, z: pz + 1.05 });
    this._makeInstanced(new THREE.BoxGeometry(0.11, 0.13, 0.25), this.mat.iron, blackKeys);

    this._makeInstanced(
      new THREE.CylinderGeometry(0.08, 0.06, 0.9, 8),
      this.mat.pianoGloss,
      [
        { x: px - 1.25, y: 0.45, z: pz - 0.85 },
        { x: px + 1.25, y: 0.45, z: pz - 0.85 },
        { x: px - 1.25, y: 0.45, z: pz + 0.85 },
        { x: px + 1.25, y: 0.45, z: pz + 0.85 },
      ]
    );
    this._makeStatic(new THREE.BoxGeometry(1.4, 0.14, 0.55), this.mat.woodWarm, px, 0.55, pz + 2.0, true, true);

    this.pianoLed = this._makeDynamic(new THREE.SphereGeometry(0.08, 10, 10), new THREE.MeshBasicMaterial({ color: 0xe6b85c }), px, 1.58, pz + 0.85, false, false);

    this.addBoxCollider(px - 1.7, px + 1.7, pz - 1.25, pz + 2.35);
    this.addInteractable({
      id: 'grand_piano',
      label: 'Play Grand Antique Piano',
      x: px,
      y: 1.75,
      z: pz + 2.75,
      radius: 2.7,
      room: 'music',
    });

    // Antique Gramophone Stand
    this._makeStatic(new THREE.CylinderGeometry(0.45, 0.52, 0.95, 12), this.mat.woodDark, -12.0, 0.48, -9.2, true, true);
    this._makeStatic(new THREE.ConeGeometry(0.36, 0.55, 12), this.mat.brass, -12.0, 1.28, -9.2);
    this.addCircleCollider(-12.0, -9.2, 0.65);
    this.addInteractable({
      id: 'gramophone_stand',
      label: 'Inspect Antique Gramophone',
      x: -12.0,
      y: 1.4,
      z: -8.3,
      radius: 2.3,
      room: 'music',
    });
  }

  _buildEastDiningHall() {
    this.diningLight = new THREE.PointLight(0xffcb80, 28, 19, 1.45);
    this.diningLight.position.set(15.0, 3.9, -6.0);
    this.scene.add(this.diningLight);
    this._addFramedPortrait(12.2, 2.9, -11.7, 0);

    // 5. CANDLELIT BANQUET TABLE & SHEET MUSIC
    const tx = 14.8;
    const tz = -5.8;
    this._makeStatic(new THREE.BoxGeometry(4.6, 0.16, 2.0), this.mat.woodWarm, tx, 0.96, tz, true, true);
    this._makeInstanced(
      new THREE.BoxGeometry(0.16, 0.94, 0.16),
      this.mat.woodDark,
      [
        { x: tx - 2.0, y: 0.47, z: tz - 0.78 },
        { x: tx + 2.0, y: 0.47, z: tz - 0.78 },
        { x: tx - 2.0, y: 0.47, z: tz + 0.78 },
        { x: tx + 2.0, y: 0.47, z: tz + 0.78 },
      ]
    );
    this._makeStatic(new THREE.BoxGeometry(4.2, 0.02, 0.65), this.mat.velvet, tx, 1.05, tz);
    [-1.1, 1.1].forEach((cx) => {
      this._makeStatic(new THREE.CylinderGeometry(0.06, 0.14, 0.45, 10), this.mat.brass, tx + cx, 1.26, tz);
      this._makeStatic(new THREE.ConeGeometry(0.05, 0.14, 8), new THREE.MeshBasicMaterial({ color: 0xffd069 }), tx + cx, 1.56, tz);
    });
    this._makeStatic(new THREE.BoxGeometry(0.62, 0.03, 0.45), this.mat.marble, tx, 1.07, tz + 0.4);

    this.addBoxCollider(tx - 2.45, tx + 2.45, tz - 1.15, tz + 1.15);
    this.addInteractable({
      id: 'banquet_music',
      label: 'Inspect Banquet Table & Scroll',
      x: tx,
      y: 1.5,
      z: tz + 1.5,
      radius: 2.7,
      room: 'dining',
    });

    // 6. CELESTIAL ORRERY
    const ox = 16.5;
    const oz = -10.0;
    this._makeStatic(new THREE.CylinderGeometry(0.8, 0.92, 1.08, 16), this.mat.woodDark, ox, 0.54, oz, true, true);
    this.orreryGroup = new THREE.Group();
    this.orreryGroup.position.set(ox, 1.56, oz);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 8, 28), this.mat.brass);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 8, 28), this.mat.brass);
    ring2.rotation.x = Math.PI / 2.3;
    const sunCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xf4cb72, emissive: 0x805a14 })
    );
    this.orreryGroup.add(ring1, ring2, sunCore);
    this.scene.add(this.orreryGroup);
    this.addCircleCollider(ox, oz, 1.0);
    this.addInteractable({
      id: 'orrery_pedestal',
      label: 'Study Celestial Orrery',
      x: ox,
      y: 2.0,
      z: oz + 1.15,
      radius: 2.45,
      room: 'dining',
    });

    // 7. ORNATE STEEL WALL SAFE
    const sx = 20.5;
    const sz = -6.0;
    this._makeStatic(new THREE.BoxGeometry(0.52, 1.5, 1.5), this.mat.iron, sx, 1.75, sz, true, true);
    this.safeDoorPivot = new THREE.Group();
    this.safeDoorPivot.position.set(sx - 0.28, 1.75, sz - 0.68);
    const safeDoor = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.3, 1.3), this.mat.iron);
    safeDoor.position.set(0, 0, 0.68);
    const safeWheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 18), this.mat.brass);
    safeWheel.rotation.y = Math.PI / 2;
    safeWheel.position.set(-0.1, 0, 0.68);
    this.safeLed = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), new THREE.MeshBasicMaterial({ color: 0xd94b43 }));
    this.safeLed.position.set(-0.1, 0.42, 1.04);
    this.safeDoorPivot.add(safeDoor, safeWheel, this.safeLed);
    this.scene.add(this.safeDoorPivot);
    this.addInteractable({
      id: 'wall_safe',
      label: 'Inspect Steel Wall Safe',
      x: sx - 0.95,
      y: 1.85,
      z: sz,
      radius: 2.5,
      room: 'dining',
    });
  }

  _buildTerraceDoors() {
    this.leftDoorPivot = new THREE.Group();
    this.leftDoorPivot.position.set(-1.95, 0, 0);
    const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(1.92, 3.6, 0.16), this.mat.woodDark);
    leftFrame.position.set(0.96, 1.8, 0);
    const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.75, 0.19), this.mat.glass);
    leftGlass.position.set(0.96, 1.92, 0);
    const leftHandle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), this.mat.brass);
    leftHandle.position.set(1.74, 1.56, 0.13);
    this.leftDoorPivot.add(leftFrame, leftGlass, leftHandle);
    this.scene.add(this.leftDoorPivot);

    this.rightDoorPivot = new THREE.Group();
    this.rightDoorPivot.position.set(1.95, 0, 0);
    const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(1.92, 3.6, 0.16), this.mat.woodDark);
    rightFrame.position.set(-0.96, 1.8, 0);
    const rightGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.75, 0.19), this.mat.glass);
    rightGlass.position.set(-0.96, 1.92, 0);
    const rightHandle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), this.mat.brass);
    rightHandle.position.set(-1.74, 1.56, 0.13);
    this.rightDoorPivot.add(rightFrame, rightGlass, rightHandle);
    this.scene.add(this.rightDoorPivot);

    this.terraceDoorCollider = this.addBoxCollider(-2.0, 2.0, -0.35, 0.35, 'terrace_doors');
    this.addInteractable({
      id: 'terrace_doors',
      label: 'Open Terrace Doors (Courtyard)',
      x: 0,
      y: 1.9,
      z: -0.35,
      radius: 2.8,
      room: 'foyer',
    });
  }

  _buildCourtyard() {
    const lawn = this._makeDynamic(
      new THREE.PlaneGeometry(58, 30),
      new THREE.MeshStandardMaterial({ map: this.textures.grass, roughness: 0.94 }),
      0,
      -0.02,
      14,
      false,
      true
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.matrixAutoUpdate = false;
    lawn.updateMatrix();

    // Stone Terrace + Instanced Balustrade Pillars
    this._makeStatic(new THREE.BoxGeometry(24, 0.14, 3.4), this.mat.cobble, 0, -0.02, 1.7, false, true);
    this._makeInstanced(
      new THREE.BoxGeometry(0.45, 0.95, 0.45),
      this.mat.stonePlain,
      [-11.5, -7.2, -3.1, 3.1, 7.2, 11.5].map((bx) => ({ x: bx, y: 0.48, z: 3.2 })),
      { cast: true }
    );
    this._makeStatic(new THREE.BoxGeometry(8.5, 0.14, 0.25), this.mat.stonePlain, -7.3, 0.95, 3.2);
    this._makeStatic(new THREE.BoxGeometry(8.5, 0.14, 0.25), this.mat.stonePlain, 7.3, 0.95, 3.2);
    this.addBoxCollider(-11.7, -2.9, 2.95, 3.45);
    this.addBoxCollider(2.9, 11.7, 2.95, 3.45);

    const mainPath = this._makeDynamic(new THREE.PlaneGeometry(4.8, 16.5), this.mat.cobble, 0, 0.012, 9.5, false, true);
    mainPath.rotation.x = -Math.PI / 2;
    mainPath.matrixAutoUpdate = false;
    mainPath.updateMatrix();

    const crossPath = this._makeDynamic(new THREE.PlaneGeometry(31, 3.4), this.mat.cobble, 0, 0.014, 8.6, false, true);
    crossPath.rotation.x = -Math.PI / 2;
    crossPath.matrixAutoUpdate = false;
    crossPath.updateMatrix();

    // Perimeter Stone Walls
    this._makeStatic(new THREE.BoxGeometry(0.65, 2.6, 17.5), this.mat.stone, -19.2, 1.3, 8.7, true, true);
    this.addBoxCollider(-19.8, -18.7, 0, 17.6);
    this._makeStatic(new THREE.BoxGeometry(0.65, 2.6, 17.5), this.mat.stone, 19.2, 1.3, 8.7, true, true);
    this.addBoxCollider(18.7, 19.8, 0, 17.6);

    // South Wrought-Iron Fence — ALL 34 iron pickets batched into ONE InstancedMesh draw call!
    const picketTransforms = [];
    [-11.0, 11.0].forEach((fx) => {
      this._makeStatic(new THREE.BoxGeometry(16.6, 0.95, 0.55), this.mat.stone, fx, 0.48, 17.1, true, true);
      this._makeStatic(new THREE.BoxGeometry(16.6, 0.12, 0.12), this.mat.iron, fx, 2.85, 17.1);
      for (let i = -8; i <= 8; i++) {
        picketTransforms.push({ x: fx + i * 0.95, y: 1.9, z: 17.1 });
      }
    });
    this._makeInstanced(new THREE.CylinderGeometry(0.045, 0.045, 2.3, 6), this.mat.iron, picketTransforms);
    this.addBoxCollider(-19.5, -2.6, 16.6, 17.6);
    this.addBoxCollider(2.6, 19.5, 16.6, 17.6);

    // ALL 12 Cypress Trees batched into TWO InstancedMesh draw calls (trunks + foliage)!
    const treeCoords = [
      [-17.2, 3.4], [-17.2, 14.5], [17.2, 3.4], [17.2, 14.5],
      [-23, 7], [-23, 14], [23, 7], [23, 14],
      [-9, 21], [9, 21], [-16, 22], [16, 22],
    ];
    this._makeInstanced(
      new THREE.CylinderGeometry(0.24, 0.34, 1.9, 7),
      this.mat.woodDark,
      treeCoords.map(([tx, tz]) => ({ x: tx, y: 0.95, z: tz })),
      { cast: true }
    );
    this._makeInstanced(
      new THREE.ConeGeometry(1.45, 5.2, 8),
      this.mat.foliage,
      treeCoords.map(([tx, tz], i) => {
        const sy = 0.88 + (i % 3) * 0.2;
        return { x: tx, y: 1.7 + 2.6 * sy, z: tz, sy };
      }),
      { cast: true }
    );
    treeCoords.forEach(([tx, tz]) => {
      if (Math.abs(tx) < 18.5 && tz < 16.5) this.addCircleCollider(tx, tz, 0.85);
    });

    // ALL 6 Courtyard Post Lanterns batched into TWO InstancedMesh draw calls!
    const posts = [
      [-3.4, 3.8], [3.4, 3.8],
      [-3.4, 15.2], [3.4, 15.2],
      [-10.5, 6.8], [10.5, 6.8],
    ];
    this._makeInstanced(
      new THREE.CylinderGeometry(0.08, 0.12, 2.9, 8),
      this.mat.iron,
      posts.map(([px, pz]) => ({ x: px, y: 1.45, z: pz })),
      { cast: true }
    );
    this.courtyardGlobeMat = new THREE.MeshStandardMaterial({
      color: 0xffd58f,
      emissive: 0xffa842,
      emissiveIntensity: 0.8,
    });
    this._makeInstanced(
      new THREE.SphereGeometry(0.22, 10, 10),
      this.courtyardGlobeMat,
      posts.map(([px, pz]) => ({ x: px, y: 3.05, z: pz }))
    );
    posts.forEach(([px, pz]) => this.addCircleCollider(px, pz, 0.28));

    this.terraceLight = new THREE.PointLight(0xffc378, 18, 16, 1.5);
    this.terraceLight.position.set(0, 3.4, 3.4);
    this.scene.add(this.terraceLight);

    this.gateLight = new THREE.PointLight(0x95c2f0, 14, 16, 1.5);
    this.gateLight.position.set(0, 3.8, 15.2);
    this.scene.add(this.gateLight);
  }

  _buildCourtyardLandmarks() {
    // 8. GARDEN GUARDIAN STATUE
    const stx = -6.6;
    const stz = 5.4;
    this._makeStatic(new THREE.BoxGeometry(1.6, 1.25, 1.6), this.mat.stonePlain, stx, 0.62, stz, true, true);
    this._makeStatic(new THREE.CylinderGeometry(0.34, 0.5, 1.65, 12), this.mat.marble, stx, 2.05, stz, true, true);
    this._makeStatic(new THREE.SphereGeometry(0.3, 14, 14), this.mat.marble, stx, 3.08, stz, true, true);
    [-0.45, 0.45].forEach((side) => {
      const wing = this._makeDynamic(new THREE.BoxGeometry(0.65, 1.15, 0.14), this.mat.marble, stx + side, 2.35, stz - 0.25, true, false);
      wing.rotation.z = side > 0 ? -0.35 : 0.35;
      wing.matrixAutoUpdate = false;
      wing.updateMatrix();
    });
    this._makeStatic(new THREE.BoxGeometry(0.95, 0.5, 0.08), this.mat.brass, stx, 0.78, stz + 0.82);
    this.addBoxCollider(stx - 0.9, stx + 0.9, stz - 0.9, stz + 0.9);
    this.addInteractable({
      id: 'garden_statue',
      label: 'Inspect Garden Statue Plaque',
      x: stx,
      y: 1.7,
      z: stz + 1.25,
      radius: 2.6,
      room: 'courtyard',
    });

    // 9. CENTRAL FOUNTAIN (XXIX Basin Floor + Visible Copper Cable to Gazebo)
    const ftx = 0;
    const ftz = 8.6;
    this._makeStatic(new THREE.CylinderGeometry(2.35, 2.55, 0.76, 24), this.mat.stonePlain, ftx, 0.38, ftz, true, true);
    this.fountainFloor = this._makeDynamic(
      new THREE.CircleGeometry(2.05, 24),
      new THREE.MeshStandardMaterial({
        map: this.textures.fountainTile,
        emissive: 0x05141c,
        emissiveMap: this.textures.fountainTile,
        emissiveIntensity: 0.08,
        roughness: 0.35,
      }),
      ftx,
      0.56,
      ftz,
      false,
      true
    );
    this.fountainFloor.rotation.x = -Math.PI / 2;
    this.fountainFloor.matrixAutoUpdate = false;
    this.fountainFloor.updateMatrix();

    this.fountainWater = this._makeStatic(new THREE.CylinderGeometry(2.05, 2.05, 0.12, 24), this.mat.water, ftx, 0.68, ftz);
    this._makeStatic(new THREE.CylinderGeometry(0.36, 0.52, 1.8, 14), this.mat.stonePlain, ftx, 1.25, ftz, true, true);
    this._makeStatic(new THREE.CylinderGeometry(1.0, 0.36, 0.32, 16), this.mat.stonePlain, ftx, 2.05, ftz, true, true);

    this.fountainLight = new THREE.PointLight(0x52e0c0, 0, 12, 1.5);
    this.fountainLight.position.set(ftx, 1.85, ftz);
    this.scene.add(this.fountainLight);

    const cable = this._makeDynamic(new THREE.CylinderGeometry(0.06, 0.06, 11.2, 8), this.mat.copper, 7.2, 0.06, ftz, false, true);
    cable.rotation.z = Math.PI / 2;
    cable.matrixAutoUpdate = false;
    cable.updateMatrix();

    this.addCircleCollider(ftx, ftz, 2.6);
    this.addInteractable({
      id: 'courtyard_fountain',
      label: 'Inspect Central Courtyard Fountain',
      x: ftx,
      y: 1.7,
      z: ftz,
      radius: 3.7,
      room: 'courtyard',
    });

    // 10. EAST 8-COLUMN GAZEBO (8 Columns Batched into 2 InstancedMesh Draw Calls!)
    const gx = 13.0;
    const gz = 8.6;
    this._makeStatic(new THREE.CylinderGeometry(3.3, 3.55, 0.32, 8), this.mat.stonePlain, gx, 0.16, gz, true, true);
    const colTransforms = [];
    const capTransforms = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = gx + Math.cos(a) * 2.85;
      const pz = gz + Math.sin(a) * 2.85;
      colTransforms.push({ x: px, y: 1.82, z: pz });
      capTransforms.push({ x: px, y: 3.45, z: pz });
      this.addCircleCollider(px, pz, 0.26);
    }
    this._makeInstanced(new THREE.CylinderGeometry(0.13, 0.15, 3.35, 10), this.mat.woodWarm, colTransforms, { cast: true });
    this._makeInstanced(new THREE.BoxGeometry(0.36, 0.18, 0.36), this.mat.brass, capTransforms);
    this._makeStatic(new THREE.ConeGeometry(3.9, 1.9, 8), this.mat.woodDark, gx, 4.4, gz, true, false);

    this.gazeboLamp = new THREE.PointLight(0xffcb82, 14, 11, 1.5);
    this.gazeboLamp.position.set(gx, 3.1, gz);
    this.scene.add(this.gazeboLamp);

    this._makeStatic(new THREE.BoxGeometry(0.85, 1.55, 0.6), this.mat.iron, gx + 1.0, 1.05, gz, true, true);
    this.breakerLed = this._makeDynamic(new THREE.SphereGeometry(0.09, 10, 10), new THREE.MeshBasicMaterial({ color: 0xd94b43 }), gx + 0.55, 1.56, gz, false, false);
    this.addBoxCollider(gx + 0.5, gx + 1.5, gz - 0.45, gz + 0.45);
    this.addInteractable({
      id: 'gazebo_breaker',
      label: 'Inspect Gazebo Conduit Breaker Box',
      x: gx - 0.1,
      y: 1.6,
      z: gz,
      radius: 2.8,
      room: 'gazebo',
    });

    // 11. WEST MOON-DIAL SANCTUARY
    const mx = -13.0;
    const mz = 10.6;
    const compassMesh = this._makeDynamic(
      new THREE.CircleGeometry(2.6, 32),
      new THREE.MeshBasicMaterial({ map: this.textures.compassRose, transparent: true }),
      mx,
      0.025,
      mz,
      false,
      false
    );
    compassMesh.rotation.x = -Math.PI / 2;
    compassMesh.matrixAutoUpdate = false;
    compassMesh.updateMatrix();

    this._makeStatic(new THREE.CylinderGeometry(0.75, 1.02, 1.2, 14), this.mat.stonePlain, mx, 0.6, mz, true, true);
    const dialRing = this._makeDynamic(new THREE.TorusGeometry(0.7, 0.08, 10, 28), this.mat.brass, mx, 1.28, mz, true, false);
    dialRing.rotation.x = Math.PI / 2;
    dialRing.matrixAutoUpdate = false;
    dialRing.updateMatrix();

    this.moonDialCore = this._makeDynamic(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: 0x99c6ee, emissive: 0x265282, emissiveIntensity: 0.85 }),
      mx,
      1.78,
      mz,
      false,
      false
    );
    this.dialGlow = new THREE.PointLight(0x7cb4e8, 12, 10, 1.5);
    this.dialGlow.position.set(mx, 2.2, mz);
    this.scene.add(this.dialGlow);

    this.addCircleCollider(mx, mz, 1.08);
    this.addInteractable({
      id: 'moon_dial',
      label: 'Examine 3-Ring Moon-Dial Pedestal',
      x: mx,
      y: 1.8,
      z: mz,
      radius: 2.75,
      room: 'sanctuary',
    });
  }

  _buildExitGate() {
    [-2.85, 2.85].forEach((px) => {
      this._makeStatic(new THREE.BoxGeometry(1.0, 4.1, 1.0), this.mat.stone, px, 2.05, 17.1, true, true);
      this._makeStatic(new THREE.BoxGeometry(1.22, 0.28, 1.22), this.mat.stonePlain, px, 4.15, 17.1, true, true);
    });
    this._makeStatic(new THREE.BoxGeometry(6.6, 0.34, 0.34), this.mat.iron, 0, 3.95, 17.1, true, false);

    this.gateCrestGems = [
      this._makeDynamic(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshStandardMaterial({ color: 0x2a2a2e }), -0.8, 3.95, 16.86, false, false),
      this._makeDynamic(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshStandardMaterial({ color: 0x2a2a2e }), 0.0, 3.95, 16.86, false, false),
      this._makeDynamic(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshStandardMaterial({ color: 0x2a2a2e }), 0.8, 3.95, 16.86, false, false),
    ];

    const buildGateLeaf = (sign) => {
      const pivot = new THREE.Group();
      pivot.position.set(sign * 2.35, 0, 17.1);
      const bottomBar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.15, 0.12), this.mat.iron);
      bottomBar.position.set(-sign * 1.15, 0.45, 0);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.15, 0.12), this.mat.iron);
      topBar.position.set(-sign * 1.15, 3.3, 0);
      pivot.add(bottomBar, topBar);
      for (let i = 0; i < 6; i++) {
        const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.15, 6), this.mat.iron);
        picket.position.set(-sign * (0.22 + i * 0.38), 1.9, 0);
        pivot.add(picket);
      }
      this.scene.add(pivot);
      return pivot;
    };

    this.leftGatePivot = buildGateLeaf(-1);
    this.rightGatePivot = buildGateLeaf(1);

    this._makeStatic(new THREE.BoxGeometry(0.42, 0.58, 0.2), this.mat.brass, 2.45, 1.58, 16.56);
    this.gateLed = this._makeDynamic(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: 0xd94b43 }), 2.45, 1.84, 16.45, false, false);

    this.escapeBeaconLight = new THREE.PointLight(0xffd788, 0, 22, 1.3);
    this.escapeBeaconLight.position.set(0, 3.2, 20.5);
    this.scene.add(this.escapeBeaconLight);

    this.exitGateCollider = this.addBoxCollider(-2.6, 2.6, 16.6, 17.6, 'exit_gate');
    this.addInteractable({
      id: 'exit_gate',
      label: 'Inspect Grand Estate Exit Gate',
      x: 0,
      y: 1.9,
      z: 15.8,
      radius: 3.2,
      room: 'courtyard',
    });
  }

  /**
   * Pure GPU Vertex Shader Particles (zero per-frame CPU loop, zero buffer re-uploads!)
   * Scales effortlessly to 100x worlds with tens of thousands of particles.
   */
  _buildGPUShaderParticles() {
    const count = 140;
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      if (i < 85) {
        pos[i * 3] = (Math.random() - 0.5) * 36;
        pos[i * 3 + 1] = 0.8 + Math.random() * 3.2;
        pos[i * 3 + 2] = 2.0 + Math.random() * 14.8;
      } else {
        pos[i * 3] = (Math.random() - 0.5) * 38;
        pos[i * 3 + 1] = 1.0 + Math.random() * 3.8;
        pos[i * 3 + 2] = -11.2 + Math.random() * 10.2;
      }
      seeds[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.particleShaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0xf2d98a) },
      },
      vertexShader: `
        attribute float aSeed;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 1.15 + aSeed) * 0.42;
          p.x += cos(uTime * 0.65 + aSeed * 1.7) * 0.25;
          vAlpha = 0.45 + 0.45 * sin(uTime * 2.2 + aSeed * 2.0);
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(24.0 / -mvPos.z, 2.0, 9.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(uColor, glow * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, this.particleShaderMat);
    points.matrixAutoUpdate = false;
    points.updateMatrix();
    this.scene.add(points);
  }

  _buildInteractMarker() {
    this.interactMarker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: 0xf2cf7e })
    );
    this.interactMarker.visible = false;
    this.scene.add(this.interactMarker);
  }

  setDeskLanternPickedUp(pickedUp) {
    this.animatedRefs.lanternOnDesk = !pickedUp;
    if (this.deskLanternGroup) this.deskLanternGroup.visible = !pickedUp;
  }

  setTerraceDoorsOpen(open) {
    this.animatedRefs.terraceDoorsOpen = open;
    if (this.terraceDoorCollider) this.terraceDoorCollider.active = !open;
    const doorInt = this.interactables.find((i) => i.id === 'terrace_doors');
    if (doorInt) doorInt.label = open ? 'Close Terrace Doors' : 'Open Terrace Doors (Courtyard)';
  }

  setBookshelfSolved() {
    this.animatedRefs.bookshelfOpen = true;
  }

  setPianoSolved() {
    this.animatedRefs.pianoSolved = true;
    this.pianoLed.material.color.setHex(0x52e09b);
  }

  setCourtyardPowered() {
    this.animatedRefs.fountainPowered = true;
    this.breakerLed.material.color.setHex(0x52e09b);
    this.fountainWater.material.emissive.setHex(0x1f7668);
    this.fountainFloor.material.emissive.setHex(0x46c9b0);
    this.fountainFloor.material.emissiveIntensity = 0.85;
    this.fountainLight.intensity = 24;
    this.terraceLight.intensity = 26;
    this.gateLight.intensity = 22;
    this.courtyardGlobeMat.emissiveIntensity = 1.75;
  }

  setSafeUnlocked() {
    this.animatedRefs.safeDoorOpen = true;
    this.safeLed.material.color.setHex(0x52e09b);
  }

  setMoonDialSolved() {
    this.animatedRefs.moonDialOpen = true;
    this.moonDialCore.material.color.setHex(0xf4d282);
    this.moonDialCore.material.emissive.setHex(0xa8781d);
  }

  updateGateCrests(hasRuby, hasEmerald, hasSapphire) {
    const configs = [
      { active: hasRuby, color: 0xe34b44, emissive: 0x991c18 },
      { active: hasEmerald, color: 0x45d18c, emissive: 0x167846 },
      { active: hasSapphire, color: 0x4e96e8, emissive: 0x194e94 },
    ];
    configs.forEach((cfg, idx) => {
      const gem = this.gateCrestGems[idx];
      if (!gem) return;
      gem.material.color.setHex(cfg.active ? cfg.color : 0x2a2a2e);
      gem.material.emissive.setHex(cfg.active ? cfg.emissive : 0x000000);
      gem.material.emissiveIntensity = cfg.active ? 1.4 : 0;
    });
  }

  setExitGateUnlocked() {
    this.animatedRefs.exitGateOpen = true;
    if (this.exitGateCollider) this.exitGateCollider.active = false;
    this.gateLed.material.color.setHex(0x52e09b);
    this.escapeBeaconLight.intensity = 38;
  }

  resetVisuals() {
    this.setDeskLanternPickedUp(false);
    this.setTerraceDoorsOpen(false);
    this.animatedRefs.bookshelfOpen = false;
    this.animatedRefs.safeDoorOpen = false;
    this.animatedRefs.pianoSolved = false;
    this.animatedRefs.fountainPowered = false;
    this.animatedRefs.moonDialOpen = false;
    this.animatedRefs.exitGateOpen = false;
    this.exitGateCollider.active = true;
    this.breakerLed.material.color.setHex(0xd94b43);
    this.safeLed.material.color.setHex(0xd94b43);
    this.gateLed.material.color.setHex(0xd94b43);
    this.pianoLed.material.color.setHex(0xe6b85c);
    this.fountainLight.intensity = 0;
    this.fountainWater.material.emissive.setHex(0x0a1e2b);
    this.fountainFloor.material.emissive.setHex(0x05141c);
    this.fountainFloor.material.emissiveIntensity = 0.08;
    this.terraceLight.intensity = 18;
    this.gateLight.intensity = 14;
    this.courtyardGlobeMat.emissiveIntensity = 0.8;
    this.escapeBeaconLight.intensity = 0;
    this.updateGateCrests(false, false, false);
  }

  /**
   * O(1) Spatial Hash proximity lookup for nearest interactable.
   */
  getNearestInteractable(playerPos) {
    const candidates = this.interactableGrid.queryRadius(playerPos.x, playerPos.z, 4.0);
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const item = candidates[i];
      const dist = Math.hypot(item.position.x - playerPos.x, item.position.z - playerPos.z);
      if (dist <= item.radius && dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    return best;
  }

  /**
   * Zone-Based Dynamic Light Culling: disables distant wing PointLights so forward
   * fragment shaders only evaluate lights actually illuminating the player's zone!
   */
  _updateLightCulling(playerPos) {
    const isOut = playerPos.z > 0.25;
    const x = playerPos.x;

    this.musicLight.visible = !isOut && x < -2.0;
    this.diningLight.visible = !isOut && x > 2.0;
    this.fireLight.visible = !isOut && x < 10.0;
    this.chandelierLight.visible = !isOut || playerPos.z < 5.5;

    this.gazeboLamp.visible = isOut && x > -2.0;
    this.dialGlow.visible = isOut && x < 2.0;
    this.gateLight.visible = isOut;
    this.fountainLight.visible = isOut && this.animatedRefs.fountainPowered;

    const lights = [
      this.musicLight,
      this.diningLight,
      this.fireLight,
      this.chandelierLight,
      this.gazeboLamp,
      this.dialGlow,
      this.gateLight,
      this.fountainLight,
    ];
    let culled = 0;
    for (let i = 0; i < lights.length; i++) {
      if (!lights[i].visible) culled += 1;
    }
    this.culledLightCount = culled;
  }

  update(dt, elapsed, nearestInteractable, playerPos = null) {
    if (playerPos) this._updateLightCulling(playerPos);

    // Single uniform update drives ALL GPU fireflies & dust motes (zero CPU loop!)
    this.particleShaderMat.uniforms.uTime.value = elapsed;

    if (this.fireLight.visible) {
      const flicker = Math.sin(elapsed * 9.5) * 0.9 + Math.cos(elapsed * 14.2) * 0.5;
      this.fireLight.intensity = 22 + flicker * 1.6;
      this.emberMesh.scale.setScalar(0.95 + Math.sin(elapsed * 7.5) * 0.07);
      this.fireFlame2.scale.y = 0.9 + Math.sin(elapsed * 13.0) * 0.16;
    }

    this.orreryGroup.rotation.y += dt * 0.6;
    this.moonDialCore.rotation.y += dt * 0.95;
    this.moonDialCore.position.y = 1.78 + Math.sin(elapsed * 2.4) * 0.07;

    const targetDoor = this.animatedRefs.terraceDoorsOpen ? Math.PI * 0.56 : 0;
    this.animatedRefs.terraceDoorAngle += (targetDoor - this.animatedRefs.terraceDoorAngle) * Math.min(1, dt * 6);
    this.leftDoorPivot.rotation.y = -this.animatedRefs.terraceDoorAngle;
    this.rightDoorPivot.rotation.y = this.animatedRefs.terraceDoorAngle;

    const targetShelf = this.animatedRefs.bookshelfOpen ? 1.15 : 0;
    this.animatedRefs.bookshelfSlide += (targetShelf - this.animatedRefs.bookshelfSlide) * Math.min(1, dt * 3.5);
    this.bookshelfGroup.position.x = 0.5 + this.animatedRefs.bookshelfSlide;

    const targetSafe = this.animatedRefs.safeDoorOpen ? -Math.PI * 0.58 : 0;
    this.animatedRefs.safeDoorAngle += (targetSafe - this.animatedRefs.safeDoorAngle) * Math.min(1, dt * 4.5);
    this.safeDoorPivot.rotation.y = this.animatedRefs.safeDoorAngle;

    const targetGate = this.animatedRefs.exitGateOpen ? Math.PI * 0.52 : 0;
    this.animatedRefs.exitGateAngle += (targetGate - this.animatedRefs.exitGateAngle) * Math.min(1, dt * 2.5);
    this.leftGatePivot.rotation.y = -this.animatedRefs.exitGateAngle;
    this.rightGatePivot.rotation.y = this.animatedRefs.exitGateAngle;

    if (this.animatedRefs.fountainPowered && this.fountainLight.visible) {
      this.fountainLight.intensity = 22 + Math.sin(elapsed * 4.2) * 3.0;
    }

    const pulse = 0.24 + Math.sin(elapsed * 2.8) * 0.1;
    const scalePulse = 0.95 + Math.sin(elapsed * 2.8) * 0.07;
    for (let i = 0; i < this.glintRings.length; i++) {
      const r = this.glintRings[i];
      r.mesh.material.opacity = nearestInteractable && nearestInteractable.id === r.id ? 0.72 : pulse;
      r.mesh.scale.setScalar(scalePulse);
    }

    if (nearestInteractable) {
      this.interactMarker.visible = true;
      this.interactMarker.position.set(
        nearestInteractable.position.x,
        nearestInteractable.position.y + 0.78 + Math.sin(elapsed * 4.2) * 0.1,
        nearestInteractable.position.z
      );
      this.interactMarker.rotation.y = elapsed * 2.3;
    } else {
      this.interactMarker.visible = false;
    }
  }
}
