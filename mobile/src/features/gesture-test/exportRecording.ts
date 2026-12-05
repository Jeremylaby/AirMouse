import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { TestRecording } from '@/features/gestures/recording';

// Writes the recording to a JSON file in cache and opens the share sheet.
export async function exportRecording(rec: TestRecording) {
  const slug = rec.sequence.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const file = new File(
    Paths.cache,
    `${rec.platform}-${slug}-${Date.now()}.json`,
  );
  file.create({ overwrite: true });
  file.write(JSON.stringify(rec));
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
  });
}
