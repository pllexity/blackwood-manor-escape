import * as THREE from 'three';

const QUALITY_PRESETS = {
  high: { maxDpr: 2, shadows: true, shadowSize: 2048 },
  balanced: { maxDpr: 1.5, shadows: true, shadowSize: 1024 },
  performance: { maxDpr: 1, shadows: false, shadowSize: 512 },
};

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.quality = 'high';

    this.scene = new THREE.Scene();
    this.indoorFogColor = new THREE.Color(0x1b140f);
    this.outdoorFogColor = new THREE.Color(0x0b1828);
    this.currentFogColor = this.indoorFogColor.clone();

    this.scene.background = this.currentFogColor.clone();
    this.scene.fog = new THREE.FogExp2(this.currentFogColor.getHex(), 0.015);

    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.15,
      150
    );
    this.camera.position.set(0.3, 3.2, -1.0);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Live telemetry metrics
    this.fps = 60;
    this._frameCount = 0;
    this._fpsAccum = 0;

    this._buildProceduralPMREMEnvironment();
    this._setupLightingAndSky();
    this.applyQuality('high');
    this.resize();

    window.addEventListener('resize', () => this.resize());
  }

  /**
   * Generates a physically-based IBL environment reflection map (PMREM) once on startup.
   * Gives brass, copper, polished mahogany, glass doors, and wet cobblestones lifelike specular reflections!
   */
  _buildProceduralPMREMEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x131b26);

    // Warm indoor amber light panels + cool moonlit sky dome panels
    const warmPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshBasicMaterial({ color: 0xffc675, side: THREE.DoubleSide })
    );
    warmPanel.position.set(0, 6, -8);
    warmPanel.lookAt(0, 0, 0);
    envScene.add(warmPanel);

    const moonPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshBasicMaterial({ color: 0x8bb6e8, side: THREE.DoubleSide })
    );
    moonPanel.position.set(-8, 10, 10);
    moonPanel.lookAt(0, 0, 0);
    envScene.add(moonPanel);

    const floorBounce = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({ color: 0x3b2618, side: THREE.DoubleSide })
    );
    floorBounce.position.set(0, -6, 0);
    floorBounce.rotation.x = -Math.PI / 2;
    envScene.add(floorBounce);

    const envRT = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = envRT.texture;
    this.scene.environmentIntensity = 0.68;
    pmrem.dispose();
  }

  _setupLightingAndSky() {
    this.hemiLight = new THREE.HemisphereLight(0x9ec0e6, 0x3b2a1d, 0.72);
    this.scene.add(this.hemiLight);

    this.moonLight = new THREE.DirectionalLight(0xaad0f5, 1.3);
    this.moonLight.position.set(-14, 25, 19);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.set(2048, 2048);
    this.moonLight.shadow.camera.near = 2;
    this.moonLight.shadow.camera.far = 72;
    const d = 25;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.moonLight.shadow.bias = -0.0004;
    this.scene.add(this.moonLight);

    // Moon + Halo
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4f7fc, fog: false })
    );
    moonMesh.position.set(-22, 34, 48);
    moonMesh.matrixAutoUpdate = false;
    moonMesh.updateMatrix();
    this.scene.add(moonMesh);

    const haloMesh = new THREE.Mesh(
      new THREE.SphereGeometry(4.6, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0x8fb8e6, transparent: true, opacity: 0.16, fog: false })
    );
    haloMesh.position.copy(moonMesh.position);
    haloMesh.matrixAutoUpdate = false;
    haloMesh.updateMatrix();
    this.scene.add(haloMesh);

    // Starfield dome
    const starCount = 320;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 74 + Math.random() * 14;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = 15 + r * Math.cos(phi) * 0.62;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xe6effb, size: 0.5, fog: false, transparent: true, opacity: 0.88 })
    );
    stars.matrixAutoUpdate = false;
    stars.updateMatrix();
    this.scene.add(stars);
  }

  applyQuality(presetName) {
    const preset = QUALITY_PRESETS[presetName] || QUALITY_PRESETS.high;
    this.quality = presetName in QUALITY_PRESETS ? presetName : 'high';
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.maxDpr));
    this.renderer.shadowMap.enabled = preset.shadows;
    this.moonLight.castShadow = preset.shadows;
    if (this.moonLight.shadow.mapSize.width !== preset.shadowSize) {
      this.moonLight.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
      if (this.moonLight.shadow.map) {
        this.moonLight.shadow.map.dispose();
        this.moonLight.shadow.map = null;
      }
    }
  }

  updateAtmosphere(isOutdoor, dt) {
    const targetColor = isOutdoor ? this.outdoorFogColor : this.indoorFogColor;
    const targetDensity = isOutdoor ? 0.017 : 0.011;
    const blend = Math.min(1, dt * 3.0);

    this.currentFogColor.lerp(targetColor, blend);
    this.scene.background.copy(this.currentFogColor);
    this.scene.fog.color.copy(this.currentFogColor);
    this.scene.fog.density += (targetDensity - this.scene.fog.density) * blend;

    this._frameCount += 1;
    this._fpsAccum += dt;
    if (this._fpsAccum >= 0.4) {
      this.fps = Math.round(this._frameCount / this._fpsAccum);
      this._frameCount = 0;
      this._fpsAccum = 0;
    }
  }

  getRenderStats() {
    return {
      fps: this.fps,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
    };
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
