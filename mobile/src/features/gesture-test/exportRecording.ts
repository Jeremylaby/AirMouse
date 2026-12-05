import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

import type { TestRecording } from '@/features/gestures/recording';

// Writes the recording to a JSON file in cache and opens the share sheet.
// Errors are shown in an alert.
export async function exportRecording(rec: TestRecording) {
  try {
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert('Export failed', 'Sharing is not available on this device.');
      return;
    }
    const slug = rec.sequence.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const file = new File(
      Paths.cache,
      `${rec.platform}-${slug}-${Date.now()}.json`,
    );
    file.create({ overwrite: true });
    await file.write(JSON.stringify(rec));
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
    });
  } catch (e) {
    Alert.alert('Export failed', e instanceof Error ? e.message : String(e));
  }
}
