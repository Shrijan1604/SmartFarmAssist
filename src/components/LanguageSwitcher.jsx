import React from 'react';
import { View, Text, Button } from 'react-native';
import { useTranslation } from 'react-i18next';

const LanguageSwitcher = () => {
  const { t } = useTranslation();
  return (
    <View>
      <Text>{t('language.selectLanguage')}</Text>
      <Button title={t('language.english')} onPress={() => {}} />
      <Button title={t('language.hindi')} onPress={() => {}} />
      <Button title={t('language.marathi')} onPress={() => {}} />
    </View>
  );
};

export default LanguageSwitcher;
