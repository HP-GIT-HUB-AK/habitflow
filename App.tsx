import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { AppProvider, useApp } from './src/context';
import { THEME } from './src/types';

import OnboardingScreen from './src/screens/Onboarding';
import TodayScreen from './src/screens/Today';
import HistoryScreen from './src/screens/History';
import ManageScreen from './src/screens/Manage';
import ChallengesScreen from './src/screens/Challenges';

const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: THEME.card,
          borderTopColor: THEME.border,
          paddingBottom: 4,
          height: 60,
        },
        tabBarActiveTintColor: THEME.accent,
        tabBarInactiveTintColor: THEME.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ focused, color }) => {
          let name: React.ComponentProps<typeof Ionicons>['name'];
          if (route.name === 'Today') name = focused ? 'today' : 'today-outline';
          else if (route.name === 'History') name = focused ? 'bar-chart' : 'bar-chart-outline';
          else if (route.name === 'Manage') name = focused ? 'list' : 'list-outline';
          else name = focused ? 'trophy' : 'trophy-outline';
          return <Ionicons name={name} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Today" component={TodayScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Manage" component={ManageScreen} />
      <Tab.Screen name="Challenges" component={ChallengesScreen} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { state } = useApp();
  return (
    <NavigationContainer>
      {state.onboardingComplete ? <MainTabs /> : <OnboardingScreen />}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AppProvider>
      <RootNavigator />
    </AppProvider>
  );
}
