import { memo, useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { SceneName, scenes, SceneColors } from '@/theme/scenes';

const PX = 4;

const CLOUD = ['...####.....', '.########...', '############'];
const LIGHT = ['..####..', '.######.', '########', '########', '########', '########', '.######.', '..####..'];

/** Sky, sun or moon, and two rows of hills, drawn on a 4 px grid. */
export const Scenery = memo(function Scenery({ name, width, height }: { name: SceneName; width: number; height: number }) {
  const scene: SceneColors = scenes[name];
  const cols = Math.ceil(width / PX);
  const rows = Math.ceil(height / PX);

  const art = useMemo(() => {
    const top = rows - 14;
    let clouds = '';
    // The first cloud starts to the right of the screen title
    for (let i = 0; 48 + i * 40 < cols; i++) clouds += stamp(CLOUD, 48 + i * 40, top - 2 - (i % 2) * 5);
    let stars = '';
    for (let i = 0; i < cols / 5; i++) stars += `M${(i * 37) % cols} ${top - 9 + (i % 3)}h1v1h-1z`;
    return {
      clouds,
      stars,
      light: stamp(LIGHT, cols - 14, top - 8),
      far: hills(cols, rows, (x) => 9 + 3 * Math.sin(x / 9) + 2 * Math.sin(x / 4)),
      near: hills(cols, rows, (x) => 4 + 2 * Math.sin(x / 13 + 2) + Math.sin(x / 5)),
    };
  }, [cols, rows]);

  return (
    <Svg width={cols * PX} height={rows * PX} viewBox={`0 0 ${cols} ${rows}`} aria-hidden>
      <Rect width={cols} height={rows} fill={scene.sky} />
      {scene.stars && <Path d={art.stars} fill={scene.light} />}
      <Path d={art.light} fill={scene.light} />
      <Path d={art.clouds} fill={scene.cloud} />
      <Path d={art.far} fill={scene.far} />
      <Path d={art.near} fill={scene.near} />
    </Svg>
  );
});

function stamp(shape: string[], left: number, top: number): string {
  let d = '';
  shape.forEach((row, y) => {
    for (const run of row.matchAll(/#+/g)) {
      d += `M${left + run.index} ${top + y}h${run[0].length}v1h-${run[0].length}z`;
    }
  });
  return d;
}

function hills(cols: number, rows: number, heightAt: (x: number) => number): string {
  let d = `M0 ${rows}`;
  for (let x = 0; x < cols; x += 2) d += `V${rows - Math.round(heightAt(x))}h2`;
  return `${d}V${rows}z`;
}
