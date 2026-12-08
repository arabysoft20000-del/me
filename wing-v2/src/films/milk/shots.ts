import { SUN_DIR } from './world';
import { shotsA } from './shotsA';
import { shotsB } from './shotsB';
import { shotsC } from './shotsC';
import { shotsD } from './shotsD';
import type { Shot } from './shotKit';

export type { Shot } from './shotKit';

export const DURATION = 51.15;

export function shots(): Shot[] {
  const L = [...shotsA(), ...shotsB(), ...shotsC(), ...shotsD()];
  for (let i = 0; i < L.length; i++) {
    L[i].b = L[i + 1]?.a ?? DURATION;
    if (!(L[i].b > L[i].a)) throw new Error('shot ' + L[i].id + ': starts must increase');
  }
  return L;
}
