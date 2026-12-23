import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TabBar from '@/components/home/TabBar';
import { colors } from '@/components/home/theme';
import { SHOW_TABS } from '@/constants/features';

// Without the tab bar, only the bottom safe area is kept
function BottomInset() {
  const insets = useSafeAreaInsets();
  return <View style={{ height: insets.bottom, backgroundColor: colors.background }} />;
}

export default function TabLayout() {
  return (
    // "history" makes router.back() on a tab return to the tab the user came from.
    <Tabs
      backBehavior="history"
      tabBar={(props) => (SHOW_TABS ? <TabBar {...props} /> : <BottomInset />)}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="allProperties" options={{ title: 'Explore' }} />
      <Tabs.Screen name="userProperties" options={{ title: 'My Listings' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
