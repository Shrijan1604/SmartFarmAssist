import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './src/config/firebase';
import DiseaseDetectionScreen from './src/screens/DiseaseDetectionScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import HomeScreen from './src/screens/HomeScreen';
import WeatherScreen from './src/screens/WeatherScreen';
import CropSuggestScreen from './src/screens/CropSuggestScreen';
import ForumScreen from './src/screens/ForumScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ChatSelectorScreen from './src/screens/ChatSelectorScreen';  // import selector screen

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

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      alert('Error signing out: ' + error.message);
    }
  };

  if (loading) {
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
<<<<<<< HEAD
              <Stack.Screen 
                name="DiseaseDetection" 
                component={DiseaseDetectionScreen}
                options={{ title: 'Disease Detection' }}
              />
=======
              <Stack.Screen name="DiseaseDetection" component={DiseaseDetectionScreen} />
>>>>>>> a30a3afc7b7841c29deeedcf37a046d4c839be50
              <Stack.Screen name="Weather" component={WeatherScreen} />
              <Stack.Screen name="CropSuggest" component={CropSuggestScreen} />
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
      <StatusBar style="light" />
    </>
  );
}