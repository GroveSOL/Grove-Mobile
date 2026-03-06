/**
 * Bottom tab navigator layout for GROVE.
 */
import React from 'react';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { usePendingVerifications } from '../../src/hooks/pod/usePendingVerifications';

/** Tab bar icon component */
function TabIcon({ emoji }: { emoji: string; label: string }): React.JSX.Element {

  return <Text style={{ fontSize: 20 }}>{emoji}</Text>;
}

/** Bottom tab navigator with badge support */
export default function TabsLayout(): React.JSX.Element {
  const { urgentCount } = usePendingVerifications();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#131A16',
          borderTopColor: '#243029',
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 8,
          height: 72,
        },
        tabBarActiveTintColor: '#22C55E',
        tabBarInactiveTintColor: '#6B7280',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="grove"
        options={{
          title: 'My Grove',
          tabBarIcon: () => <TabIcon emoji="🌿" label="My Grove" />,
        }}
      />
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Discover',
          tabBarIcon: () => <TabIcon emoji="🔍" label="Discover" />,
        }}
      />
      <Tabs.Screen
        name="pod"
        options={{
          title: 'Pod',
          tabBarIcon: () => <TabIcon emoji="👥" label="Pod" />,
          tabBarBadge: urgentCount > 0 ? urgentCount : undefined,
          tabBarBadgeStyle: { backgroundColor: '#EF4444' },
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: () => <TabIcon emoji="👤" label="Profile" />,
        }}
      />
    </Tabs>
  );
}
