import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './src/config/firebase';

// Import screens
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import HomeScreen from './src/screens/HomeScreen';
import WeatherScreen from './src/screens/WeatherScreen';
import CropSuggestScreen from './src/screens/CropSuggestScreen';
import ForumScreen from './src/screens/ForumScreen';
import ProfileScreen from './src/screens/ProfileScreen';

const Stack = createStackNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Example logout function you can pass to screens needing logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
      // No manual navigation needed here; user state change will automatically switch screens
    } catch (error) {
      alert('Error signing out: ' + error.message);
    }
  };

  if (loading) {
    // Optional: render a loading splash or spinner while checking auth state
    return null;
  }

  return (
    <>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: '#4CAF50' },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: 'bold' },
          }}
        >
          {user ? (
            <>
              <Stack.Screen name="Home">
                {(props) => <HomeScreen {...props} onLogout={handleLogout} />}
              </Stack.Screen>
              <Stack.Screen name="Weather" component={WeatherScreen} />
              <Stack.Screen name="CropSuggest" component={CropSuggestScreen} />
              <Stack.Screen name="Forum" component={ForumScreen} />
              <Stack.Screen name="Profile" component={ProfileScreen} />
            </>
          ) : (
            <>
              <Stack.Screen
                name="Login"
                component={LoginScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen name="Register" component={RegisterScreen} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
      <StatusBar style="light" />
    </>
  );
}
