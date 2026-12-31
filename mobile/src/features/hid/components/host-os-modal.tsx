import { Modal, StyleSheet, Text, View } from 'react-native';

import { hostOsLabels } from '@/features/hid/host-os-labels';
import { Button } from '@/shared/components/button';
import type { HostOs } from '@/shared/host/types';
import { colors, spacing, typography } from '@/shared/theme';

export function HostOsModal({
  visible,
  hostName,
  onPick,
  onClose,
}: {
  visible: boolean;
  hostName: string;
  onPick: (os: HostOs) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.content}>
        <Text style={styles.title}>What does {hostName} run?</Text>
        <Text style={styles.hint}>
          Shortcuts depend on it. The mouse works without it.
        </Text>
        <Button label={hostOsLabels.macos} onPress={() => onPick('macos')} />
        <Button
          label={hostOsLabels.windows}
          onPress={() => onPick('windows')}
        />
        <Button label="Not now" onPress={onClose} secondary />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.background,
  },
  title: typography.title,
  hint: typography.hint,
});
