import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { Preview } from '@/features/test-screens/types';

const PREVIEW_INTERVAL_MS = 100;

export function usePolledPreview(read: () => Preview) {
  const [preview, setPreview] = useState(read);
  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => setPreview(read()), PREVIEW_INTERVAL_MS);
      return () => clearInterval(timer);
    }, [read]),
  );
  return preview;
}
