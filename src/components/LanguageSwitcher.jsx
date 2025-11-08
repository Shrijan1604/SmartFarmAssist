import React from 'react';
import { View, Text, Button } from 'react-native';

const LanguageSwitcher = () => {
  return (
    <View>
      <Text>Select Language:</Text>
      <Button title="English" onPress={() => {}} />
      <Button title="Hindi" onPress={() => {}} />
      <Button title="Marathi" onPress={() => {}} />
    </View>
  );
};

export default LanguageSwitcher;
