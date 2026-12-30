import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HostPicker } from '@/features/hid/components/host-picker';
import { MouseControl } from '@/features/hid/components/mouse-control';
import { hidModule } from '@/features/hid/hid-module';
import { hidProblemMessages } from '@/features/hid/hid-problem';
import { useHidConnection } from '@/features/hid/hooks/use-hid-connection';
import { Button } from '@/shared/components/button';
import { colors, spacing, typography } from '@/shared/theme';

export function MouseScreen() {
  const {
    status,
    connection,
    hosts,
    retry,
    startPairing,
    connect,
    disconnect,
  } = useHidConnection();
  const { bottom } = useSafeAreaInsets();

  const renderContent = () => {
    if (status === 'starting')
      return <Text style={styles.text}>Starting…</Text>;
    if (status !== 'ready') {
      return (
        <>
          <Text style={styles.text}>{hidProblemMessages[status]}</Text>
          <Button label="Try again" onPress={retry} />
        </>
      );
    }
    if (connection.state === 'connected' && hidModule) {
      return (
        <MouseControl
          key={connection.host.address}
          host={connection.host}
          output={hidModule}
          onDisconnect={disconnect}
        />
      );
    }
    return (
      <HostPicker
        connection={connection}
        hosts={hosts}
        onConnect={connect}
        onCancel={disconnect}
        onPair={startPairing}
      />
    );
  };

  return (
    <View style={[styles.screen, { paddingBottom: spacing.md + bottom }]}>
      {renderContent()}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.background,
  },
  text: typography.text,
});
