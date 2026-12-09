import { createContext, useContext } from 'react';

export const PREFERENCES_STORAGE_KEY = 'amherst-pulse-preferences';

export const DEFAULT_PREFERENCES = {
  theme: 'Light',
  layout: 'Default',
  fontSize: 16,
  highContrast: false,
  reducedMotion: false,
};

export const PreferencesContext = createContext(null);

export function usePreferences() {
  const preferences = useContext(PreferencesContext);
  if (!preferences) {
    throw new Error('usePreferences must be used inside the preferences provider.');
  }
  return preferences;
}

export function readPreferences() {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(PREFERENCES_STORAGE_KEY) || 'null');
    if (!saved || typeof saved !== 'object') return DEFAULT_PREFERENCES;

    return {
      theme: ['Light', 'Dark', 'System'].includes(saved.theme) ? saved.theme : DEFAULT_PREFERENCES.theme,
      layout: ['Compact', 'Default', 'Comfortable'].includes(saved.layout)
        ? saved.layout
        : DEFAULT_PREFERENCES.layout,
      fontSize:
        typeof saved.fontSize === 'number' && saved.fontSize >= 12 && saved.fontSize <= 20
          ? saved.fontSize
          : DEFAULT_PREFERENCES.fontSize,
      highContrast: typeof saved.highContrast === 'boolean' ? saved.highContrast : false,
      reducedMotion: typeof saved.reducedMotion === 'boolean' ? saved.reducedMotion : false,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(preferences) {
  window.sessionStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
}

export function clearPreferences() {
  window.sessionStorage.removeItem(PREFERENCES_STORAGE_KEY);
}
