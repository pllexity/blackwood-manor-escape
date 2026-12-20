import * as THREE from 'three';

const QUALITY_PRESETS = {
  high: { maxDpr: 2, shadows: true, shadowSize: 1024, antialias: true },
  balanced: { maxDpr: 1.5, shadows: true, shadowSize: 512, antialias: true },
  performance: { maxDpr: 1, shadows: false, shadowSize: 512, antialias: false },
};

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.quality = 'high';

    this.scene = new THREE.Scene();
    this.indoorFogColor = new THREE.Color(0x16110d);
    this.outdoorFogColor = new THREE.Color(0x0b1522);
    this.currentFogColor = this.indoorFogColor.clone();

    this.scene.background = this.currentFogColor.clone();
    this.scene.fog = new THREE.FogExp2(this.currentFogColor.getHex(), 0.024);

    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.15,
      140
    );
    this.camera.position.set(0, 4.2, -2);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this._setupLightingAndSky();
    this.applyQuality('high');
    this.resize();

    window.addEventListener('resize', () => this.resize());
  }

  _setupLightingAndSky() {
    this.hemiLight = new THREE.HemisphereLight(0x88a8cf, 0x261d15, 0.55);
    this.scene.add(this.hemiLight);

    // Moon directional light
    this.moonLight = new THREE.DirectionalLight(0x9ec0e8, 1.05);
    this.moonLight.position.set(-14, 24, 18);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.set(1024, 1024);
    this.moonLight.shadow.camera.near = 2;
    this.moonLight.shadow.camera.far = 65;
    const d = 22;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.moonLight.shadow.bias = -0.0005;
    this.scene.add(this.moonLight);

    // Visible silver moon disc in the southern night sky
    const moonGeo = new THREE.SphereGeometry(2.6, 20, 20);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xe6eef8, fog: false });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.moonMesh.position.set(-22, 34, 48);
    this.scene.add(this.moonMesh);

    // Starfield
    const starCount = 220;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 72 + Math.random() * 14;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = 16 + r * Math.cos(phi) * 0.6;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xdce7f5,
      size: 0.45,
      sizeAttenuation: true,
      fog: false,
      transparent: true,
      opacity: 0.85,
    });
    this.stars = new THREE.Points(starGeo, starMat);
    this.scene.add(this.stars);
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
    const targetDensity = isOutdoor ? 0.022 : 0.014;
    const blend = Math.min(1, dt * 3.0);

    this.currentFogColor.lerp(targetColor, blend);
    this.scene.background.copy(this.currentFogColor);
    this.scene.fog.color.copy(this.currentFogColor);
    this.scene.fog.density += (targetDensity - this.scene.fog.density) * blend;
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
