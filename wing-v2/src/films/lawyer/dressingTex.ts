import * as THREE from 'three';

// env-hq-v2: printed textiles for the home set. Sofa gets a woven tone-on-tone diamond pattern, the rug a bordered
// kilim-style design. Both keep their base colour on average and are tagged 'fabric' so envHQ adds the weave on top.
function tex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}
function sofaTex() {
  return tex(512, 512, (c) => {
    c.fillStyle = '#c98a7a';
    c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const cx = x * 64 + (y % 2) * 32, cy = y * 64;
        c.fillStyle = 'rgba(255,236,220,0.16)';
        c.beginPath();
        c.moveTo(cx, cy - 22); c.lineTo(cx + 16, cy); c.lineTo(cx, cy + 22); c.lineTo(cx - 16, cy);
        c.closePath();
        c.fill();
        c.fillStyle = 'rgba(120,60,50,0.14)';
        c.fillRect(cx - 2, cy - 2, 4, 4);
      }
  }, 2, 2);
}
function rugTex() {
  return tex(1024, 720, (c) => {
    const W = 1024, H = 720;
    c.fillStyle = '#3f6fa8';
    c.fillRect(0, 0, W, H);
    const band = (i: number, col: string, wd: number) => { c.strokeStyle = col; c.lineWidth = wd; c.strokeRect(i, i, W - 2 * i, H - 2 * i); };
    band(18, '#e8dcc0', 16); band(44, '#c8572e', 22); band(70, '#e8dcc0', 6);
    c.fillStyle = '#c8572e';
    for (let x = 100; x < W - 80; x += 46) { c.beginPath(); c.moveTo(x, 56); c.lineTo(x + 12, 44); c.lineTo(x + 24, 56); c.lineTo(x + 12, 68); c.fill(); }
    const md = (x: number, y: number, s: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 1.4, y); c.lineTo(x, y + s); c.lineTo(x - s * 1.4, y); c.closePath(); c.fill(); };
    md(W / 2, H / 2, 150, '#e8dcc0'); md(W / 2, H / 2, 118, '#2f5a8a'); md(W / 2, H / 2, 70, '#c8572e'); md(W / 2, H / 2, 30, '#e2b23a');
    for (const [x, y] of [[240, 220], [W - 240, 220], [240, H - 220], [W - 240, H - 220]]) { md(x, y, 40, '#e8dcc0'); md(x, y, 22, '#c8572e'); }
    // fibre speckle
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},0.05)`;
      c.fillRect((i * 7919) % W, (i * 104729) % H, 2, 2);
    }
  });
}
export function texturizeHome(home: THREE.Group) {
  const sofa = new THREE.MeshStandardMaterial({ map: sofaTex(), roughness: 0.92 });
  sofa.userData.surface = 'fabric';
  const rug = new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 0.97 });
  rug.userData.surface = 'fabric';
  home.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!(o as THREE.Mesh).isMesh || !m || Array.isArray(m) || !m.color || m.map) return;
    const hx = m.color.getHexString();
    if (hx === 'c98a7a') (o as THREE.Mesh).material = sofa;
    else if (hx === '3f6fa8' && (o as THREE.Mesh).geometry.type === 'PlaneGeometry') (o as THREE.Mesh).material = rug;
  });
}
