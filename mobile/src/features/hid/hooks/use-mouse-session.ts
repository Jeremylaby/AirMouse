import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { useMotionSession } from '@/features/gestures/hooks/use-motion-session';
import type { GestureEvent } from '@/features/gestures/types';
import { MouseSession } from '@/features/hid/mouse-session';
import type { HostOs, HostOutput } from '@/shared/host/types';
import type { MotionSample } from '@/shared/motion/types';

export function useMouseSession(
  output: HostOutput,
  os: HostOs | null,
): MouseSession {
  const [session] = useState(() => new MouseSession(output));

  useEffect(() => session.setHostOs(os), [session, os]);

  const handleSample = useCallback(
    (sample: MotionSample, gestures: GestureEvent[], busy: boolean) =>
      session.motionSample(sample, gestures, busy),
    [session],
  );
  useMotionSession(handleSample);

  useFocusEffect(useCallback(() => () => session.reset(), [session]));

  return session;
}
