import * as THREE from 'three';

function makeCanvas(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  return canvas;
}

function canvasToTexture(canvas, { repeat = [1, 1], isColor = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeat[0] === 1 && repeat[1] === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = tex.wrapS;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates a true Tangent-Space Normal Map from a grayscale height canvas using a Sobel filter.
 * Dramatically enhances photorealistic micro-surface lighting from candles, moonlight, and lantern.
 */
function heightCanvasToNormalTexture(heightCanvas, strength = 2.4, repeat = [1, 1]) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const hy = ((y % h) + h) % h;
    return src[(hy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return canvasToTexture(outCanvas, { repeat, isColor: false });
}

export function createProceduralTextures() {
  // 1. Rich Herringbone Parquet + True Normal & Roughness Maps (512x512)
  const parquetColorCanvas = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#331f13';
    ctx.fillRect(0, 0, w, h);
    const pw = 64;
    const ph = 32;
    for (let y = 0; y < h; y += ph) {
      for (let x = 0; x < w; x += pw) {
        const shift = ((y / ph) % 2) * (pw / 2);
        const px = (x + shift) % w;
        const seed = (x * 17 + y * 31) % 26;
        const grad = ctx.createLinearGradient(px, y, px + pw, y + ph);
        grad.addColorStop(0, `rgb(${84 + seed}, ${53 + Math.floor(seed * 0.65)}, ${33 + Math.floor(seed * 0.45)})`);
        grad.addColorStop(1, `rgb(${58 + seed}, ${35 + Math.floor(seed * 0.58)}, ${21 + Math.floor(seed * 0.4)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(px + 1, y + 1, pw - 2, ph - 2);
        ctx.strokeStyle = 'rgba(26, 13, 6, 0.36)';
        ctx.lineWidth = 1;
        for (let g = 5; g < ph - 3; g += 6) {
          ctx.beginPath();
          ctx.moveTo(px + 2, y + g);
          ctx.bezierCurveTo(px + pw * 0.35, y + g + 2, px + pw * 0.7, y + g - 2, px + pw - 2, y + g);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(12, 6, 3, 0.78)';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(px + 0.5, y + 0.5, pw - 1, ph - 1);
      }
    }
  });
  const parquetHeight = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, w, h);
    const pw = 64;
    const ph = 32;
    for (let y = 0; y < h; y += ph) {
      for (let x = 0; x < w; x += pw) {
        const shift = ((y / ph) % 2) * (pw / 2);
        const px = (x + shift) % w;
        ctx.strokeStyle = '#141414';
        ctx.lineWidth = 3;
        ctx.strokeRect(px + 1, y + 1, pw - 2, ph - 2);
        ctx.strokeStyle = '#a4a4a4';
        ctx.lineWidth = 1;
        for (let g = 6; g < ph - 4; g += 8) {
          ctx.beginPath();
          ctx.moveTo(px + 4, y + g);
          ctx.lineTo(px + pw - 4, y + g);
          ctx.stroke();
        }
      }
    }
  });
  const parquet = canvasToTexture(parquetColorCanvas, { repeat: [10, 4] });
  const parquetNormal = heightCanvasToNormalTexture(parquetHeight, 2.2, [10, 4]);
  const parquetRoughness = canvasToTexture(parquetHeight, { repeat: [10, 4], isColor: false });

  // 2. Victorian Damask Wallpaper & Carved Oak Wainscoting + Normal Map (512x512)
  const wallpaperCanvas = makeCanvas(512, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    bg.addColorStop(0, '#1c2429');
    bg.addColorStop(1, '#2b221c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h * 0.62);

    for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = 'rgba(210, 174, 102, 0.09)';
      ctx.fillRect(x + 8, 0, 18, h * 0.62);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.fillRect(x + 38, 0, 12, h * 0.62);
      for (let y = 26; y < h * 0.58; y += 64) {
        ctx.strokeStyle = 'rgba(214, 178, 106, 0.24)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 32, y - 16);
        ctx.lineTo(x + 44, y);
        ctx.lineTo(x + 32, y + 16);
        ctx.lineTo(x + 20, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#4d3320';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillStyle = '#d4ad5e';
    ctx.fillRect(0, 16, w, 4);

    ctx.fillStyle = '#3a2417';
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = '#624129';
    ctx.fillRect(0, h * 0.61, w, 10);
    ctx.fillStyle = '#d4ad5e';
    ctx.fillRect(0, h * 0.62, w, 3);

    for (let x = 16; x < w; x += 128) {
      ctx.fillStyle = '#2d1c12';
      ctx.fillRect(x, h * 0.68, 96, h * 0.25);
      ctx.strokeStyle = '#714c32';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, h * 0.68, 96, h * 0.25);
      ctx.strokeStyle = '#180e08';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 8, h * 0.7, 80, h * 0.21);
    }
  });
  const wallpaperHeight = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(0, h * 0.61, w, 12);
    for (let x = 16; x < w; x += 128) {
      ctx.fillStyle = '#404040';
      ctx.fillRect(x, h * 0.68, 96, h * 0.25);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(x, h * 0.68, 96, h * 0.25);
    }
  });
  const wallpaper = canvasToTexture(wallpaperCanvas, { repeat: [6, 1] });
  const wallpaperNormal = heightCanvasToNormalTexture(wallpaperHeight, 1.8, [6, 1]);

  // 3. Wet Moonlit Cobblestone + Normal & Wet-Gloss Roughness Map (512x512)
  const cobbleCanvas = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#161c26';
    ctx.fillRect(0, 0, w, h);
    const rows = 10;
    const cols = 8;
    const ch = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + shift + 3;
        const by = r * ch + 3;
        const v = 56 + ((r * 29 + c * 47) % 32);
        const grad = ctx.createRadialGradient(bx + cw * 0.4, by + ch * 0.35, 3, bx + cw * 0.5, by + ch * 0.5, cw * 0.72);
        grad.addColorStop(0, `rgb(${v + 20}, ${v + 26}, ${v + 38})`);
        grad.addColorStop(1, `rgb(${v - 10}, ${v - 5}, ${v + 4})`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(bx, by, cw - 6, ch - 6, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(7, 10, 15, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  });
  const cobbleHeight = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#121212';
    ctx.fillRect(0, 0, w, h);
    const rows = 10;
    const cols = 8;
    const ch = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + shift + 4;
        const by = r * ch + 4;
        const grad = ctx.createRadialGradient(bx + cw * 0.5, by + ch * 0.5, 4, bx + cw * 0.5, by + ch * 0.5, cw * 0.65);
        grad.addColorStop(0, '#f0f0f0');
        grad.addColorStop(1, '#686868');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(bx, by, cw - 8, ch - 8, 8);
        ctx.fill();
      }
    }
  });
  // Invert height slightly for wet mortar puddles (low roughness in crevices catches moonlight!)
  const cobbleRough = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#383838'; // glossy damp mortar
    ctx.fillRect(0, 0, w, h);
    const rows = 10;
    const cols = 8;
    const ch = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = (r + c) % 3 === 0 ? '#7c7c7c' : '#b2b2b2';
        ctx.beginPath();
        ctx.roundRect(c * cw + shift + 5, r * ch + 5, cw - 10, ch - 10, 8);
        ctx.fill();
      }
    }
  });
  const cobblestone = canvasToTexture(cobbleCanvas, { repeat: [6, 6] });
  const cobblestoneNormal = heightCanvasToNormalTexture(cobbleHeight, 3.0, [6, 6]);
  const cobblestoneRoughness = canvasToTexture(cobbleRough, { repeat: [6, 6], isColor: false });

  // 4. Lush Moonlit Courtyard Grass (512x512)
  const grass = canvasToTexture(
    makeCanvas(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#15281e';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2800; i++) {
        const x = (i * 97) % w;
        const y = (i * 193) % h;
        const g = 42 + (i % 36);
        ctx.fillStyle = `rgb(${18 + (i % 14)}, ${g}, ${25 + (i % 18)})`;
        ctx.fillRect(x, y, 2.5, 7);
      }
      for (let i = 0; i < 95; i++) {
        ctx.fillStyle = 'rgba(135, 175, 155, 0.24)';
        ctx.beginPath();
        ctx.arc((i * 173 + 29) % w, (i * 251 + 17) % h, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }),
    { repeat: [10, 10] }
  );

  // 5. Detailed Gothic Stone Masonry + True Normal Map (512x512)
  const stoneCanvas = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1c2028';
    ctx.fillRect(0, 0, w, h);
    const bh = 48;
    const bw = 96;
    for (let r = 0; r < h / bh + 1; r++) {
      const shift = (r % 2) * (bw / 2);
      for (let c = -1; c <= w / bw + 1; c++) {
        const x = c * bw + shift;
        const y = r * bh;
        const lum = 62 + ((r * 23 + c * 41) % 28);
        ctx.fillStyle = `rgb(${lum}, ${lum + 3}, ${lum + 10})`;
        ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(x + 3, y + 3, bw - 6, 4);
        if ((r + c) % 4 === 0) {
          ctx.fillStyle = 'rgba(40, 78, 52, 0.4)';
          ctx.fillRect(x + 4, y + bh - 9, bw * 0.48, 6);
        }
      }
    }
  });
  const stoneHeight = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#181818';
    ctx.fillRect(0, 0, w, h);
    const bh = 48;
    const bw = 96;
    for (let r = 0; r < h / bh + 1; r++) {
      const shift = (r % 2) * (bw / 2);
      for (let c = -1; c <= w / bw + 1; c++) {
        ctx.fillStyle = '#dcdcdc';
        ctx.fillRect(c * bw + shift + 4, r * bh + 4, bw - 8, bh - 8);
      }
    }
  });
  const stoneWall = canvasToTexture(stoneCanvas, { repeat: [4, 2] });
  const stoneNormal = heightCanvasToNormalTexture(stoneHeight, 2.8, [4, 2]);

  // 6. Ornate Persian Crimson & Gold Manor Rug
  const rug = canvasToTexture(
    makeCanvas(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#621a19';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d4b168';
      ctx.lineWidth = 14;
      ctx.strokeRect(20, 20, w - 40, h - 40);
      ctx.strokeStyle = '#25394f';
      ctx.lineWidth = 10;
      ctx.strokeRect(42, 42, w - 84, h - 84);
      ctx.strokeStyle = '#c9a358';
      ctx.lineWidth = 4;
      ctx.strokeRect(60, 60, w - 120, h - 120);
      ctx.fillStyle = '#213142';
      ctx.beginPath();
      ctx.moveTo(w / 2, 92);
      ctx.lineTo(w - 92, h / 2);
      ctx.lineTo(w / 2, h - 92);
      ctx.lineTo(92, h / 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e2c074';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#7e2421';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e2c074';
      ctx.lineWidth = 4;
      ctx.stroke();
    })
  );

  // 7. Readable 3D Mantel Clock Face (Frozen at 9:00)
  const clockFace = canvasToTexture(
    makeCanvas(512, 512, (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = '#1b140d';
      ctx.fillRect(0, 0, w, h);
      const dialGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 230);
      dialGrad.addColorStop(0, '#f5ecd6');
      dialGrad.addColorStop(1, '#c8b58d');
      ctx.fillStyle = dialGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 232, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6f5022';
      ctx.lineWidth = 14;
      ctx.stroke();
      const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      ctx.fillStyle = '#201810';
      ctx.font = 'bold 42px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      romans.forEach((r, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.fillText(r, cx + Math.cos(a) * 176, cy + Math.sin(a) * 176);
      });
      ctx.strokeStyle = '#17110b';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 118, cy);
      ctx.stroke();
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - 160);
      ctx.stroke();
      ctx.fillStyle = '#c9a358';
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    })
  );

  // 8. Painted Victorian Ancestor Portrait
  const portrait = canvasToTexture(
    makeCanvas(256, 320, (ctx, w, h) => {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.38, 12, w * 0.5, h * 0.5, 190);
      bg.addColorStop(0, '#44362a');
      bg.addColorStop(1, '#120f0c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1d2229';
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.92, 92, 84, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2d8c0';
      ctx.beginPath();
      ctx.moveTo(w / 2 - 18, h * 0.62);
      ctx.lineTo(w / 2 + 18, h * 0.62);
      ctx.lineTo(w / 2, h * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c6a283';
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.44, 34, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141312';
      ctx.fillRect(w / 2 - 48, h * 0.28, 96, 10);
      ctx.fillRect(w / 2 - 30, h * 0.11, 60, 56);
      ctx.fillStyle = '#1e1611';
      ctx.beginPath();
      ctx.arc(w / 2 - 12, h * 0.42, 4, 0, Math.PI * 2);
      ctx.arc(w / 2 + 12, h * 0.42, 4, 0, Math.PI * 2);
      ctx.fill();
    })
  );

  // 9. Submerged Fountain Tile Showing XXIX
  const fountainTile = canvasToTexture(
    makeCanvas(512, 512, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 250);
      g.addColorStop(0, '#226b6c');
      g.addColorStop(1, '#102836');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(226, 192, 114, 0.65)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 210, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f5d887';
      ctx.font = 'bold 112px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('XXIX', w / 2, h / 2 + 64);
    })
  );

  // 10. Inlaid Compass Rose around Moon-Dial
  const compassRose = canvasToTexture(
    makeCanvas(512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      ctx.strokeStyle = 'rgba(220, 184, 106, 0.8)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 224, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = 'bold 54px Georgia, serif';
      ctx.fillStyle = '#edd086';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', cx, 58);
      ctx.fillText('S', cx, h - 58);
      ctx.fillText('E', w - 58, cy);
      ctx.fillText('W', 58, cy);
    })
  );

  return {
    parquet,
    parquetNormal,
    parquetRoughness,
    wallpaper,
    wallpaperNormal,
    cobblestone,
    cobblestoneNormal,
    cobblestoneRoughness,
    grass,
    stoneWall,
    stoneNormal,
    rug,
    clockFace,
    portrait,
    fountainTile,
    compassRose,
  };
}
