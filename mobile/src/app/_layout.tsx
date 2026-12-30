import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'AirMouse' }} />
      <Stack.Screen name="mouse" options={{ title: 'Bluetooth mouse' }} />
      <Stack.Screen
        name="tests"
        options={{ presentation: 'modal', headerShown: false }}
      />
    </Stack>
  );
}
