import { Tabs } from 'expo-router/js-tabs';

export default function TestsLayout() {
  return (
    <Tabs>
      <Tabs.Screen
        name="gestures"
        options={{ title: 'Gesture test', tabBarLabel: 'Gestures' }}
      />
      <Tabs.Screen
        name="cursor"
        options={{ title: 'Cursor test', tabBarLabel: 'Cursor' }}
      />
    </Tabs>
  );
}
