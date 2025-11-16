import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './src/config/firebase';
import { initializeI18n } from './src/i18n';

import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import HomeScreen from './src/screens/HomeScreen';
import WeatherScreen from './src/screens/WeatherScreen';
import CropSuggestScreen from './src/screens/CropSuggestScreen';
import ForumScreen from './src/screens/ForumScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ChatSelectorScreen from './src/screens/ChatSelectorScreen';
import { ThemeProviderNW, useThemeNW } from './src/context/ThemeContextNativeWind';
import GovernmentPoliciesScreen from './src/screens/GovernmentPoliciesScreen';

const Stack = createStackNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [i18nReady, setI18nReady] = useState(false);

  // Initialize i18n on app start
  useEffect(() => {
    const initialize = async () => {
      try {
        await initializeI18n();
        setI18nReady(true);
      } catch (e) {
        console.error('Failed to initialize i18n:', e);
        setI18nReady(true); // Proceed anyway with defaults
      }
    };
    initialize();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      alert('Error signing out: ' + error.message);
    }
  };

  // Wait for i18n and auth to initialize
  if (loading || !i18nReady) return null;

  return (
    <ThemeProviderNW>
      <ThemeConsumerApp
        user={user}
        handleLogout={handleLogout}
        loading={loading}
        Stack={Stack}
        HomeScreen={HomeScreen}
        WeatherScreen={WeatherScreen}
        CropSuggestScreen={CropSuggestScreen}
        ChatSelectorScreen={ChatSelectorScreen}
        ForumScreen={ForumScreen}
        ProfileScreen={ProfileScreen}
        LoginScreen={LoginScreen}
        RegisterScreen={RegisterScreen}
      />
    </ThemeProviderNW>
  );
}

function ThemeConsumerApp(props) {
  const { theme } = useThemeNW();
  const navTheme = theme === 'dark' ? DarkTheme : DefaultTheme;

  const { user, handleLogout, Stack } = props;

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <NavigationContainer theme={navTheme}>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: theme === 'dark' ? '#121212' : '#4CAF50' },
            headerTintColor: theme === 'dark' ? '#fff' : '#fff',
            headerTitleStyle: { fontWeight: 'bold' },
          }}
        >
        {user ? (
          <>
            <Stack.Screen name="Home">
              {(p) => <HomeScreen {...p} onLogout={handleLogout} />}
            </Stack.Screen>
            <Stack.Screen name="Weather" component={WeatherScreen} />
            <Stack.Screen name="CropSuggest" component={CropSuggestScreen} />
            <Stack.Screen name="GovernmentPolicies" component={GovernmentPoliciesScreen} />
            <Stack.Screen name="ChatSelector" component={ChatSelectorScreen} />
            <Stack.Screen name="Forum" component={ForumScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
        </Stack.Navigator>
      </NavigationContainer>
    </View>
  );
}