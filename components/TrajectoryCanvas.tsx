import { Canvas, Path, Skia, Fill } from '@shopify/react-native-skia';
import { View, Text } from 'react-native';
import { memo, useMemo } from 'react';
import { TrajectoryPoint } from '@/types/sensors';
import colors from '@/theme/colors';
import { flag } from '@/theme/sprites';
import { PixelSprite } from './PixelSprite';
import { Raccoon } from './Raccoon';

export interface TrajectoryMapProps {
  points: TrajectoryPoint[];
  width: number;
  height: number;
  moving?: boolean;
}

const BORDER = 4;
const PADDING = 36;
const CELL = 4;
const TILE = CELL * 8;
const SCALE_BARS_M = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];

/** The walk as a dirt trail across a meadow, north up. */
export const TrajectoryCanvas = memo(function TrajectoryCanvas({ points, moving = false, ...outer }: TrajectoryMapProps) {
  const width = outer.width - BORDER * 2;
  const height = outer.height - BORDER * 2;
  const meadow = useMemo(() => drawMeadow(width, height), [width, height]);

  const walk = useMemo(() => {
    if (points.length === 0) return null;

    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const minX = Math.min(...xs, 0);
    const maxX = Math.max(...xs, 0);
    const minY = Math.min(...ys, 0);
    const maxY = Math.max(...ys, 0);
    const rangeX = maxX - minX;
    const rangeY = maxY - minY;
    const scale = Math.min((width - PADDING * 2) / Math.max(rangeX, 1), (height - PADDING * 2) / Math.max(rangeY, 1));

    const screen = points.map((p) => ({
      x: width / 2 + (p.x - (minX + maxX) / 2) * scale,
      y: height / 2 - (p.y - (minY + maxY) / 2) * scale, // flip Y for screen coords
    }));

    const barM = SCALE_BARS_M.filter((m) => m * scale <= width / 3).pop() ?? SCALE_BARS_M[0];
    return {
      trail: drawTrail(screen),
      start: screen[0],
      current: screen[screen.length - 1],
      size: `${rangeX.toFixed(1)}m × ${rangeY.toFixed(1)}m`,
      bar: { label: `${barM}m`, width: barM * scale },
    };
  }, [points, width, height]);

  return (
    <View style={{ ...outer, borderWidth: BORDER }} className="overflow-hidden border-ink">
      <Canvas style={{ width, height }}>
        <Fill color={colors.grass} />
        <Path path={meadow.tiles} color="#86c963" />
        <Path path={meadow.tufts} color={colors.grassDark} />
        <Path path={meadow.petals} color="#ffffff" />
        <Path path={meadow.hearts} color={colors.sun} />
        {walk && <Path path={walk.trail.edge} color={colors.sandDark} />}
        {walk && <Path path={walk.trail.path} color={colors.sand} />}
      </Canvas>

      {walk && (
        <>
          <View className="absolute" style={{ left: walk.start.x - 6, top: walk.start.y - 32 }}>
            <PixelSprite sprite={flag} pixel={3} />
          </View>
          {/* The feet stand on the current position */}
          <View className="absolute" style={{ left: walk.current.x - 20, top: walk.current.y - 34 }}>
            <Raccoon steps={points.length} moving={moving} />
          </View>
          <View className="absolute bottom-1 left-2">
            <Text className="font-body text-lg leading-5 text-ink">{walk.bar.label}</Text>
            <View className="h-2 border-ink border-b-4 border-x-4" style={{ width: walk.bar.width }} />
          </View>
          <Text className="absolute bottom-0 right-2 font-body text-lg text-ink">{walk.size}</Text>
        </>
      )}

      <View className="absolute top-1 right-2 items-center">
        <Text className="font-display text-xs text-ink">N</Text>
        <View className="w-1 h-1 bg-ink" />
        <View className="w-3 h-1 bg-ink" />
        <View className="w-5 h-1 bg-ink" />
        <View className="w-1 h-2 bg-ink" />
      </View>

      {!walk && (
        <View className="absolute inset-0 items-center justify-center gap-3">
          <Raccoon pixel={4} />
          <Text className="font-body text-xl text-ink">Take a step to start the trail</Text>
        </View>
      )}
    </View>
  );
});

function addCell(path: ReturnType<typeof Skia.Path.Make>, x: number, y: number) {
  path.addRect(Skia.XYWHRect(x * CELL, y * CELL, CELL, CELL));
}

/** Two shades of grass with tufts and flowers. The same size always looks the same. */
function drawMeadow(width: number, height: number) {
  const tiles = Skia.Path.Make();
  const tufts = Skia.Path.Make();
  const petals = Skia.Path.Make();
  const hearts = Skia.Path.Make();

  for (let row = 0; row * TILE < height; row++) {
    for (let col = 0; col * TILE < width; col++) {
      if ((row + col) % 2) tiles.addRect(Skia.XYWHRect(col * TILE, row * TILE, TILE, TILE));
      const pick = (col * 7 + row * 13 + col * row * 5) % 11;
      const x = col * 8 + 1 + (pick % 4);
      const y = row * 8 + 2 + (pick % 3);
      if (pick === 3) {
        for (const [dx, dy] of [[1, 0], [0, 1], [2, 1], [1, 2]]) addCell(petals, x + dx, y + dy);
        addCell(hearts, x + 1, y + 1);
      } else if (pick % 3 === 1) {
        for (const [dx, dy] of [[0, 0], [2, 0], [1, 1]]) addCell(tufts, x + dx, y + dy);
      }
    }
  }
  return { tiles, tufts, petals, hearts };
}

/** Snaps the walk to the pixel grid: a trail three cells wide with a darker edge. */
function drawTrail(screen: { x: number; y: number }[]) {
  const middle = new Map<string, [number, number]>();
  const visit = (x: number, y: number) => {
    const cell: [number, number] = [Math.floor(x / CELL), Math.floor(y / CELL)];
    middle.set(cell.join(), cell);
  };

  visit(screen[0].x, screen[0].y);
  for (let i = 1; i < screen.length; i++) {
    const from = screen[i - 1];
    const to = screen[i];
    const count = Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) / CELL);
    for (let j = 1; j <= count; j++) {
      visit(from.x + ((to.x - from.x) * j) / count, from.y + ((to.y - from.y) * j) / count);
    }
  }

  const edge = Skia.Path.Make();
  const path = Skia.Path.Make();
  for (const [x, y] of middle.values()) {
    edge.addRect(Skia.XYWHRect((x - 2) * CELL, (y - 1) * CELL, CELL * 5, CELL * 3));
    edge.addRect(Skia.XYWHRect((x - 1) * CELL, (y - 2) * CELL, CELL * 3, CELL * 5));
    path.addRect(Skia.XYWHRect((x - 1) * CELL, (y - 1) * CELL, CELL * 3, CELL * 3));
  }
  return { edge, path };
}
