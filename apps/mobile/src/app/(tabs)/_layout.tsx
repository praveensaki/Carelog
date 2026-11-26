import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '@/components/TabBar';
import { color } from '@/lib/theme';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.paper } }}
    >
      <Tabs.Screen name="index" options={{ title: 'Chat' }} />
      <Tabs.Screen name="profile" options={{ title: 'My health' }} />
      <Tabs.Screen name="visit" options={{ title: 'Visit prep' }} />
    </Tabs>
  );
}
