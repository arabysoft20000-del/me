import type { Stage } from '../../engine/stage';
import type { Word } from '../../types';
import words from './words.json';

const W = words as Word[];
const T = (i: number) => W[Math.min(i, W.length - 1)].s;
const sec = { sec: true } as const;

type Who = 'hero' | 'worker' | 'driver' | 'shopperA' | 'kid';

export function cueFilm(st: Stage) {
  const expr = (who: Who, at: number, preset: string, hold = 60) => {
    st.performer(who).expr(at, preset as any, { ...sec, hold });
  };
  const react = (who: Who, at: number, reaction: string, dur?: number) => {
    st.performer(who).react(at, reaction as any, dur ? { ...sec, dur } : sec);
  };

  // Shot 1: 0.0-1.15 hero pushes through door
  expr('hero', 0, 'determined', 60);

  // Shot 2: 1.15-3.38 hero walks in alone
  expr('hero', T(3), 'determined', 60);

  // Shot 3: 3.38-5.01 surprised, looks at fruit stand
  expr('hero', T(8), 'shocked', 45);
  react('hero', T(8), 'doubleTake');

  // Shot 5: 6.16-8.57 walks toward chips aisle
  expr('hero', T(16), 'determined', 40);
  expr('hero', T(18), 'confused', 40);

  // Shot 6: 8.57-9.68 happy glance at chips
  expr('hero', T(19), 'happy', 40);

  // Shot 7: 9.68-10.79 hand grabs chips (hero shown)
  expr('hero', T(22), 'smug', 30);

  // Shot 8: 10.79-11.98 embarrassed, small sweat
  expr('hero', T(24), 'embarrassed', 40);
  react('hero', T(24), 'sweat');

  // Shot 9: 11.98-12.84 hand adds biscuit box
  expr('hero', T(27), 'determined', 30);

  // Shot 10: 12.84-14.83 walks to dairy wall, happy
  expr('hero', T(29), 'happy', 60);

  // Shot 11: 14.83-16.94 five items, shocked then embarrassed with sweat
  expr('hero', T(35), 'shocked', 40);
  react('hero', T(35), 'sweat');
  expr('hero', T(37), 'embarrassed', 50);
  react('hero', T(37), 'sweat');

  // Shot 12: 16.94-17.75 confused face
  expr('hero', T(40), 'confused', 40);

  // Shot 14: 19.87-20.99 raises one mitt, explaining
  expr('hero', T(47), 'determined', 40);

  // Shot 15: 20.99-22.98 crane down to storeroom door
  expr('hero', T(50), 'determined', 40);

  // Shot 16: 22.98-24.40 driver rolls crates (driver on screen)
  expr('driver', T(57), 'happy', 60);

  // Shot 17: 24.40-25.63 loading dock (driver on screen)
  expr('driver', T(61), 'determined', 60);

  // Shot 18: 25.63-26.76 hero nods, yes that is right
  expr('hero', T(64), 'happy', 40);
  react('hero', T(64), 'nod');

  // Shot 19: 26.76-28.03 push-in realisation
  expr('hero', T(66), 'shocked', 30);
  expr('hero', T(68), 'smug', 40);

  // Shot 20: 28.03-30.00 worker at checkout, smug nod
  expr('worker', T(70), 'smug', 60);
  react('worker', T(70), 'nod');

  // Shot 21: 30.00-31.61 hero walks deeper into chips, happy
  expr('hero', T(74), 'happy', 40);

  // Shot 25: 37.09-38.20 hero points at bread corner
  expr('hero', T(93), 'confused', 30);
  react('hero', T(93), 'anticipate');

  // Shot 26: 38.20-39.62 eggs, hero looks across store
  expr('hero', T(97), 'shocked', 30);

  // Shot 27: 39.62-42.48 hero walks the middle of the store, worried
  expr('hero', T(101), 'sad', 60);

  // Shot 28: 42.48-43.89 ECU head shake, smug
  expr('hero', T(108), 'smug', 40);
  react('hero', T(108), 'headShake');

  // Shot 30: 45.78-47.27 looks down at painted path arrows
  expr('hero', T(117), 'shocked', 30);

  // Shot 31: 47.27-48.50 walks back toward entrance
  expr('hero', T(120), 'determined', 40);

  // Shot 32: 48.50-51.15 just inside door, embarrassed with sweat, held to end
  expr('hero', T(128), 'embarrassed', 37);
  react('hero', T(128), 'sweat');
}
