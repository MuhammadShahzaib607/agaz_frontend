import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/login" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/signup" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/profile" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/editProfile" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/listProperty" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/allProperties" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/propertyDetails" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/userProperties" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/editProperty" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/adminProperties" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/savedProperties" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
