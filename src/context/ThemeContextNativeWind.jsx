import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_KEY = 'nw_theme';
const ThemeContext = createContext({ theme: 'light', setTheme: () => {} });

export function ThemeProviderNW({ children }) {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    (async () => {
      try {
        const v = await AsyncStorage.getItem(THEME_KEY);
        if (v === 'dark' || v === 'light') setTheme(v);
      } catch (e) {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await AsyncStorage.setItem(THEME_KEY, theme);
      } catch (e) {}
    })();
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useThemeNW() {
  return useContext(ThemeContext);
}

export default ThemeContext;
