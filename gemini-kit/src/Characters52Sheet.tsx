import React, { useEffect, useRef } from 'react';
import { AbsoluteFill } from 'remotion';
import { CHARACTER_IDS, CHARACTER_RAW_SPECS } from './engine/characters';
import { drawSpecCharacter } from './engine/specDraw';

/** 1-frame proof contact sheet rendering all 52 characters side by side in the same pose and light. */
export const Characters52Sheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    const cols = 8;
    const rows = 7;
    const cellW = 280;
    const cellH = 380;
    const W = cols * cellW;
    const H = rows * cellH;
    cv.width = W;
    cv.height = H;

    // Warm neutral Ricks-style studio backdrop
    ctx.fillStyle = '#2c2534';
    ctx.fillRect(0, 0, W, H);

    // Offscreen 512x1024 canvas matching Actor's exact layout space
    const off = document.createElement('canvas');
    off.width = 512;
    off.height = 1024;
    const octx = off.getContext('2d')!;

    CHARACTER_IDS.forEach((id, idx) => {
      const colIdx = idx % cols;
      const rowIdx = Math.floor(idx / cols);
      const x0 = colIdx * cellW;
      const y0 = rowIdx * cellH;

      // Card background
      ctx.fillStyle = '#3a3246';
      ctx.fillRect(x0 + 8, y0 + 8, cellW - 16, cellH - 16);
      ctx.strokeStyle = '#5c506c';
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 8, y0 + 8, cellW - 16, cellH - 16);

      // Draw character using exact production drawSpecCharacter()
      drawSpecCharacter(octx, CHARACTER_RAW_SPECS[id], { face: 'neutral', arms: 'down', turn: 0.14 });
      const scale = 0.31;
      const dw = 512 * scale;
      const dh = 1024 * scale;
      ctx.drawImage(off, x0 + (cellW - dw) / 2, y0 + 18, dw, dh);

      // Label bar
      ctx.fillStyle = '#18131f';
      ctx.fillRect(x0 + 8, y0 + cellH - 42, cellW - 16, 34);
      ctx.fillStyle = '#faf8f4';
      ctx.font = '700 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${idx + 1}. ${id}`, x0 + cellW / 2, y0 + cellH - 25);
    });
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: '#2c2534' }}>
      <canvas ref={ref} style={{ width: 2240, height: 2660 }} />
    </AbsoluteFill>
  );
};
