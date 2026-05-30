import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View, TouchableOpacity, StyleSheet } from 'react-native';

import { LoginScreen } from '../screens/LoginScreen';
import { MasterSelectScreen } from '../screens/MasterSelectScreen';
import { CameraScreen } from '../screens/CameraScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { Master } from '../api';
import {
  getToken,
  getSelectedMaster,
  removeSelectedMaster,
  removeToken,
} from '../utils/storage';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

type TabBarIconProps = {
  focused: boolean;
  color: string;
  size: number;
};

const TabBarIcon = ({ name, focused }: { name: string; focused: boolean }) => (
  <View style={styles.iconContainer}>
    <Text style={[styles.iconText, focused && styles.iconTextFocused]}>{name}</Text>
  </View>
);

const MainTabs = ({
  master,
  onChangeMaster,
  onLogout,
}: {
  master: Master;
  onChangeMaster: () => void;
  onLogout: () => void;
}) => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      tabBarIcon: ({ focused }) => {
        let iconName = '';
        if (route.name === 'Camera') iconName = '📷';
        else if (route.name === 'History') iconName = '📋';
        return <TabBarIcon name={iconName} focused={focused} />;
      },
      tabBarLabel: ({ focused }) => {
        let label = '';
        if (route.name === 'Camera') label = '捞纸记录';
        else if (route.name === 'History') label = '历史记录';
        return (
          <Text style={[styles.tabLabel, focused && styles.tabLabelFocused]}>
            {label}
          </Text>
        );
      },
      tabBarStyle: styles.tabBar,
      tabBarActiveTintColor: '#8b4513',
      tabBarInactiveTintColor: '#999',
      headerRight: () => (
        <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
          <Text style={styles.logoutButtonText}>退出</Text>
        </TouchableOpacity>
      ),
    })}
  >
    <Tab.Screen name="Camera" options={{ headerTitle: '捞纸记录' }}>
      {() => <CameraScreen master={master} onChangeMaster={onChangeMaster} />}
    </Tab.Screen>
    <Tab.Screen name="History" component={HistoryScreen} options={{ headerTitle: '历史记录' }} />
  </Tab.Navigator>
);

export const AppNavigator: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [selectedMaster, setSelectedMaster] = useState<Master | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = await getToken();
    if (token) {
      setIsLoggedIn(true);
      const savedMaster = await getSelectedMaster();
      if (savedMaster) {
        setSelectedMaster(savedMaster);
      }
    } else {
      setIsLoggedIn(false);
    }
  };

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  const handleMasterSelected = (master: Master) => {
    setSelectedMaster(master);
  };

  const handleChangeMaster = () => {
    setSelectedMaster(null);
  };

  const handleLogout = async () => {
    await removeToken();
    await removeSelectedMaster();
    setIsLoggedIn(false);
    setSelectedMaster(null);
  };

  if (isLoggedIn === null) {
    return null;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isLoggedIn ? (
          <Stack.Screen name="Login">
            {() => <LoginScreen onLoginSuccess={handleLoginSuccess} />}
          </Stack.Screen>
        ) : !selectedMaster ? (
          <Stack.Screen name="MasterSelect">
            {() => <MasterSelectScreen onMasterSelected={handleMasterSelected} />}
          </Stack.Screen>
        ) : (
          <Stack.Screen name="Main">
            {() => (
              <MainTabs
                master={selectedMaster}
                onChangeMaster={handleChangeMaster}
                onLogout={handleLogout}
              />
            )}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    height: 60,
    paddingBottom: 8,
    paddingTop: 8,
  },
  tabLabel: {
    fontSize: 12,
    color: '#999',
  },
  tabLabelFocused: {
    color: '#8b4513',
    fontWeight: '600',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 20,
    opacity: 0.6,
  },
  iconTextFocused: {
    opacity: 1,
  },
  logoutButton: {
    marginRight: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  logoutButtonText: {
    color: '#8b4513',
    fontSize: 14,
  },
});
