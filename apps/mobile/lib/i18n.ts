import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { en, fr, tr } from '@alumni/i18n';

function pickLng(): 'fr' | 'en' | 'tr' {
  const code = Localization.getLocales()[0]?.languageCode?.toLowerCase();
  if (code === 'en') return 'en';
  if (code === 'tr') return 'tr';
  return 'fr';
}

const locale = pickLng();

void i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, en: { translation: en }, tr: { translation: tr } },
  lng: locale,
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
