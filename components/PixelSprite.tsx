import { memo, useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Sprite } from '@/theme/sprites';

interface Props {
  sprite: Sprite;
  /** Screen size of one pixel. */
  pixel?: number;
  opacity?: number;
}

export const PixelSprite = memo(function PixelSprite({ sprite, pixel = 2, opacity = 1 }: Props) {
  const paths = useMemo(() => pathsByColor(sprite), [sprite]);
  const cols = sprite.rows[0].length;
  const rows = sprite.rows.length;

  return (
    <View style={{ width: cols * pixel, height: rows * pixel, opacity }} aria-hidden>
      <Svg width={cols * pixel} height={rows * pixel} viewBox={`0 0 ${cols} ${rows}`}>
        {paths.map(([color, d]) => (
          <Path key={color} d={d} fill={color} />
        ))}
      </Svg>
    </View>
  );
});

/** One path per color, with neighboring pixels joined so no seams show. */
function pathsByColor({ rows, palette }: Sprite): [string, string][] {
  const paths: Record<string, string> = {};
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/([^.])\1*/g)) {
      const color = palette[run[1]];
      const width = run[0].length;
      paths[color] = `${paths[color] ?? ''}M${run.index} ${y}h${width}v1h-${width}z`;
    }
  });
  return Object.entries(paths);
}
