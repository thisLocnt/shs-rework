import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { View } from 'react-native';
import type { TrajectoryMapProps } from './TrajectoryCanvas';

/** In a browser Skia runs on WebAssembly, which has to load before the canvas. */
export function TrajectoryMap(props: TrajectoryMapProps) {
  const { width, height } = props;
  return (
    <WithSkiaWeb
      opts={{ locateFile: () => '/canvaskit.wasm' }}
      getComponent={async () => ({ default: (await import('./TrajectoryCanvas')).TrajectoryCanvas })}
      componentProps={props}
      fallback={<View style={{ width, height }} className="bg-grass border-4 border-ink" />}
    />
  );
}
