import { ScrollView, StyleSheet, Text } from 'react-native';

import type { HidConnection, HidHost } from '@/features/hid/types';
import { Button } from '@/shared/components/button';
import { spacing, typography } from '@/shared/theme';

export function HostPicker({
  connection,
  hosts,
  onConnect,
  onCancel,
  onPair,
}: {
  connection: HidConnection;
  hosts: HidHost[];
  onConnect: (address: string) => void;
  onCancel: () => void;
  onPair: () => void;
}) {
  if (connection.state === 'connecting') {
    return (
      <>
        <Text style={styles.title}>Connecting to {connection.host.name}…</Text>
        <Button label="Cancel" onPress={onCancel} secondary />
      </>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.list}>
      <Text style={styles.title}>Not connected</Text>
      {hosts.map((host) => (
        <Button
          key={host.address}
          label={host.name}
          onPress={() => onConnect(host.address)}
          secondary
        />
      ))}
      <Button label="Pair new device" onPress={onPair} />
      <Text style={styles.hint}>
        Then pick this phone in the Bluetooth settings of the computer.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  title: typography.title,
  hint: typography.hint,
});
