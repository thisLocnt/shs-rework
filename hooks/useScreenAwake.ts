import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';
import { AppState } from 'react-native';

const TAG = 'measuring';

/** Keeps the screen on while `active`, since the sensors stop when it locks. */
export function useScreenAwake(active: boolean) {
  useEffect(() => {
    if (!active) return;
    // Some browsers have no wake lock; measuring still works without it
    const keepAwake = () => activateKeepAwakeAsync(TAG).catch(() => {});

    keepAwake();
    // Browsers drop the lock when the page is hidden, so ask again on return
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') keepAwake();
    });
    return () => {
      subscription.remove();
      deactivateKeepAwake(TAG).catch(() => {});
    };
  }, [active]);
}
