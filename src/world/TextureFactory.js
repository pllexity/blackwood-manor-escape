import * as THREE from 'three';

function makeCanvas(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createProceduralTextures() {
  const parquet = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#382519';
    ctx.fillRect(0, 0, w, h);
    const plankW = 64;
    const plankH = 32;
    for (let y = 0; y < h; y += plankH) {
      for (let x = 0; x < w; x += plankW) {
        const offset = ((y / plankH) % 2) * (plankW / 2);
        const px = (x + offset) % w;
        const shade = ((x * 13 + y * 7) % 18) - 9;
        ctx.fillStyle = `rgb(${64 + shade}, ${42 + Math.floor(shade * 0.7)}, ${28 + Math.floor(shade * 0.5)})`;
        ctx.fillRect(px, y, plankW - 2, plankH - 2);
        ctx.strokeStyle = 'rgba(20, 12, 7, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 0.5, y + 0.5, plankW - 2, plankH - 2);
        // Wood grain lines
        ctx.strokeStyle = 'rgba(95, 65, 42, 0.22)';
        ctx.beginPath();
        ctx.moveTo(px + 3, y + 10);
        ctx.lineTo(px + plankW - 5, y + 12);
        ctx.moveTo(px + 3, y + 22);
        ctx.lineTo(px + plankW - 5, y + 20);
        ctx.stroke();
      }
    }
  });
  parquet.repeat.set(5, 4);

  const wallpaper = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#25211d';
    ctx.fillRect(0, 0, w, h);
    // Subtle damask vertical stripes
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? 'rgba(186, 150, 86, 0.08)' : 'rgba(0, 0, 0, 0.14)';
      ctx.fillRect(x, 0, 14, h);
    }
    // Lower wainscoting oak band
    ctx.fillStyle = '#2f1f15';
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = '#473121';
    ctx.fillRect(0, h * 0.61, w, 6);
    ctx.strokeStyle = 'rgba(15, 9, 5, 0.55)';
    ctx.lineWidth = 3;
    for (let x = 14; x < w; x += 64) {
      ctx.strokeRect(x, h * 0.68, 44, h * 0.24);
    }
  });
  wallpaper.repeat.set(4, 1);

  const cobblestone = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1f2329';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const cols = 6;
    const cellH = h / rows;
    const cellW = w / cols;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cellW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cellW + shift + 2;
        const by = r * cellH + 2;
        const v = 52 + ((r * 23 + c * 41) % 24);
        ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 10})`;
        ctx.beginPath();
        ctx.roundRect(bx, by, cellW - 4, cellH - 4, 5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(10, 13, 18, 0.65)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  });
  cobblestone.repeat.set(5, 5);

  const grass = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#16241b';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) {
      const x = (i * 73) % w;
      const y = (i * 139) % h;
      const g = 34 + (i % 24);
      ctx.fillStyle = `rgb(${18 + (i % 10)}, ${g}, ${20 + (i % 12)})`;
      ctx.fillRect(x, y, 3, 6);
    }
  });
  grass.repeat.set(8, 8);

  const stoneWall = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#262930';
    ctx.fillRect(0, 0, w, h);
    const bh = 32;
    const bw = 64;
    for (let r = 0; r < h / bh; r++) {
      const shift = (r % 2) * (bw / 2);
      for (let c = -1; c <= w / bw; c++) {
        const x = c * bw + shift;
        const y = r * bh;
        const lum = 54 + ((r * 19 + c * 31) % 18);
        ctx.fillStyle = `rgb(${lum}, ${lum + 2}, ${lum + 7})`;
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    }
  });
  stoneWall.repeat.set(4, 2);

  const rug = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5c1b1a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c9a358';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.strokeStyle = '#8b2f2a';
    ctx.lineWidth = 5;
    ctx.strokeRect(28, 28, w - 56, h - 56);
    // Center medallion
    ctx.fillStyle = '#752321';
    ctx.beginPath();
    ctx.moveTo(w / 2, 46);
    ctx.lineTo(w - 46, h / 2);
    ctx.lineTo(w / 2, h - 46);
    ctx.lineTo(46, h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d4b168';
    ctx.lineWidth = 4;
    ctx.stroke();
  });
  rug.wrapS = THREE.ClampToEdgeWrapping;
  rug.wrapT = THREE.ClampToEdgeWrapping;

  return { parquet, wallpaper, cobblestone, grass, stoneWall, rug };
}
