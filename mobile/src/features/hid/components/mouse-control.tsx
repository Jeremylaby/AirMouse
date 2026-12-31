import { useKeepAwake } from 'expo-keep-awake';
import { StyleSheet, Text, View } from 'react-native';

import { HostOsModal } from '@/features/hid/components/host-os-modal';
import { TouchSurface } from '@/features/hid/components/touch-surface';
import { useConfirmLeave } from '@/features/hid/hooks/use-confirm-leave';
import { useHostOs } from '@/features/hid/hooks/use-host-os';
import { useMouseSession } from '@/features/hid/hooks/use-mouse-session';
import { hostOsLabels } from '@/features/hid/host-os-labels';
import type { HidHost } from '@/features/hid/types';
import { Button } from '@/shared/components/button';
import type { HostOutput } from '@/shared/host/types';
import { spacing, typography } from '@/shared/theme';

export function MouseControl({
  host,
  output,
  onDisconnect,
}: {
  host: HidHost;
  output: HostOutput;
  onDisconnect: () => void;
}) {
  const { os, picking, startPicking, stopPicking, pickOs } = useHostOs(
    host.address,
  );
  const session = useMouseSession(output, os);
  useConfirmLeave();
  useKeepAwake();

  return (
    <View style={styles.content}>
      <View style={styles.bar}>
        <Text style={styles.name} numberOfLines={1}>
          {host.name}
        </Text>
        <Button
          label={os ? hostOsLabels[os] : 'Choose OS'}
          onPress={startPicking}
          secondary
        />
        <Button label="Disconnect" onPress={onDisconnect} secondary />
      </View>
      <TouchSurface session={session} />
      <HostOsModal
        visible={picking}
        hostName={host.name}
        onPick={pickOs}
        onClose={stopPicking}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, gap: spacing.md },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { ...typography.title, flex: 1 },
});
