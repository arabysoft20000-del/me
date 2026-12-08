import React from 'react';
import { Composition } from 'remotion';
import { FilmPlayer, FilmProps } from './Film';
import { FILMS } from './films';
import { Characters52Sheet } from './Characters52Sheet';

// One 9x16 composition per film, 30 fps, plus the 52-character proof sheet.
export const RemotionRoot: React.FC = () => (
  <>
    {FILMS.map((f) => (
      <Composition
        key={f.id}
        id={f.id}
        component={FilmPlayer}
        durationInFrames={Math.round(f.duration * 30)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ film: f.id, quality: 0, scale: 1, captions: true, audio: false } as FilmProps}
      />
    ))}
    <Composition
      id="Characters52Sheet"
      component={Characters52Sheet}
      durationInFrames={1}
      fps={30}
      width={2240}
      height={2660}
    />
  </>
);
