# Blackwood Manor — Non-Linear 3D Third-Person Mystery Estate

A browser-optimized, photorealistically lit third-person 3D escape adventure across a **5-wing haunted mansion and moonlit estate**, inspired by the multi-room, non-linear exploration of *The Lost City* and the playful haunted-mansion atmosphere of *Luigi’s Mansion*—with native **DualShock 4 / DualSense** support and high-scale WebGL engine optimizations.

**Play Live (HTTPS):** https://pllexity.github.io/blackwood-manor-escape/

## Key Features

- **5-Wing Interconnected Estate (Seamless Indoor + Outdoor)**:
  - **Grand Foyer & Study**: 6-candle chandelier, crackling hearth with a readable 3D Mantel Clock (`9:00`), mahogany desk, and a 5-volume secret bookshelf.
  - **West Music & Library Wing**: Glossy clearcoated **Grand Antique Piano** (playable with live Web Audio synthesis!) and gramophone stand.
  - **East Dining & Observatory Hall**: Candlelit banquet table, spinning brass Celestial Orrery, and steel Wall Safe.
  - **Moonlit Courtyard, 8-Column Gazebo & West Moon-Dial Sanctuary**: Guardian statue, illuminated `XXIX` fountain wired by a copper conduit cable to the Gazebo Breaker Box, inlaid compass rose, and the 3-Crest Wrought-Iron Exit Gate.
- **True Non-Linear Multi-Puzzle Exploration (*The Lost City* Style)**: Work on multiple independent leads across indoor wings and outdoor gardens simultaneously to unite all **3 Estate Crests** (`Ruby Hearth`, `Emerald Garden`, `Sapphire Moon`) and deduce the 4-digit Estate Cipher—with zero HUD step-by-step spoilers, an interactive **Estate Map (`M` / `Share`)**, an **Explorer’s Backpack (`B` / `L1`)**, and optional 2-tier hints (`Gentle Nudge` / `Full Clue`).
- **Photorealistic PBR Pipeline & 100x-Scale Engine Optimizations**:
  - **Procedural PMREM Environment Reflections (`THREE.PMREMGenerator`)**: Physically-based IBL specular reflections across brass, copper, wet moonlit cobblestones, glass doors, and clearcoated piano mahogany.
  - **Sobel Tangent-Space Normal & Roughness Maps**: Real micro-surface lighting generated procedurally in `TextureFactory.js` with zero external asset downloads.
  - **`THREE.InstancedMesh` Draw-Call Batching**: Collapses fence pickets, trees, gazebo columns/caps, lantern posts, sconces, chandelier candles, beams, and books into batched GPU instanced draw calls.
  - **`O(1)` 2D Spatial Hash Grid (`SpatialGrid.js`)**: Zero-allocation spatial indexing for colliders and interactables so even a 100x larger world runs in constant time.
  - **Pure GPU GLSL Particle Shaders**: Drives fireflies and indoor dust motes entirely on the GPU via a single `uTime` uniform (zero CPU loop, zero buffer re-uploads).
  - **Static Matrix Freezing (`matrixAutoUpdate = false`) & Zone-Based Light Culling**: Eliminates per-frame static matrix traversal and culls distant wing PointLights from fragment shaders.
  - **Live Engine Telemetry & DualShock Monitor**: Open the Menu (`Esc` / `Options`) to view real-time FPS, WebGL Draw Calls, `O(1)` Spatial Collider checks, Instanced Batches, Culled Lights, and live DualShock stick/trigger/rumble diagnostics.
- **Long 6-Movement Haunted Mansion Soundtrack (~3m 40s)**: Original Web Audio chamber suite (pizzicato bass, harpsichord, ghostly whistling vibrato lead, celesta, organ, clock ticks) with seamless indoor/outdoor acoustic crossfades.

## Controls

| Action | DualShock 4 / DualSense | Keyboard & Mouse |
| --- | --- | --- |
| Move | **Left Stick (L3)** | **W A S D** |
| Orbit Camera | **Right Stick (R3)** / **R1** | **Mouse Drag** / **Q R** / **Arrows** |
| Sprint / Zoom | **L2** Sprint · **R2** Zoom | **Shift** Sprint · **Scroll** Zoom |
| Interact / Confirm | **Cross (`✕`)** | **E** / **Space** / Click Prompt |
| Estate Map | **Share / Create** | **M** |
| Explorer’s Backpack | **L1** / **Touchpad** | **B** / **I** |
| Toggle Brass Lantern | **Square (`□`)** | **F** |
| Clue Journal & 2-Tier Hints | **Triangle (`△`)** | **H** / **Tab** |
| Menu, Telemetry & Gamepad Test | **Options** | **Esc** |
