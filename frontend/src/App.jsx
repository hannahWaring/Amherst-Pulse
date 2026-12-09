import React, {useEffect, useState} from 'react';
import WelcomePage from './pages/Welcomepage';
import DefaultPage from './pages/DefaultPage';
import ViewCollections from './pages/ViewCollections';
import SettingsPage from './pages/SettingsPage';
import ExplorePage from './pages/ExplorePage';
import CollectionPage from './pages/CollectionPage';
import { clearAuthSession, logout, readAuthSession } from './api';
import { LayoutContext } from './components/settings/LayoutContext';
import { textSizeVariables } from './components/settings/fontSize';
import useSystemPrefersDark from './components/settings/useSystemPrefersDark';
import {
  DEFAULT_PREFERENCES,
  PreferencesContext,
  clearPreferences,
  readPreferences,
  savePreferences,
} from './preferences';

export default function App() {
  const [isStarted, setIsStarted] = useState(() => Boolean(readAuthSession()?.access_token));
  const [path, setPath] = useState(window.location.pathname);
  const [preferences, setPreferences] = useState(() =>
    readAuthSession()?.access_token ? readPreferences() : DEFAULT_PREFERENCES
  );
  const systemPrefersDark = useSystemPrefersDark();

  const updatePreference = (key) => (value) => {
    setPreferences((current) => ({ ...current, [key]: value }));
  };

  useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname);

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (readAuthSession()?.access_token) {
      savePreferences(preferences);
    } else {
      clearPreferences();
    }
  }, [preferences]);

  useEffect(() => {
    const handleAuthSessionCleared = () => {
      setPreferences(DEFAULT_PREFERENCES);
      setIsStarted(false);
      window.history.pushState({}, '', '/');
      setPath('/');
    };

    window.addEventListener('auth-session-cleared', handleAuthSessionCleared);
    return () => window.removeEventListener('auth-session-cleared', handleAuthSessionCleared);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      clearAuthSession();
      window.history.pushState({}, '', '/');
      setPath('/');
      setIsStarted(false);
    }
  };

  let page;
  if (!isStarted && path === '/') {
    page = (
      <WelcomePage
        onGetStarted={() => setIsStarted(true)}
      />
    );
  } else if (path === '/collections') {
    page = <ViewCollections />;
  } else if (path === '/settings') {
    page = <SettingsPage onLogout={handleLogout} />;
  } else if (path === '/explore') {
    page = <ExplorePage />;
  } else {
    const collectionMatch = path.match(/^\/collections\/([^/]+)$/);
    page = collectionMatch
      ? <CollectionPage collectionId={decodeURIComponent(collectionMatch[1])} />
      : <DefaultPage isMyPinOpen={path === '/MyPins'} />;
  }

  const isDark = preferences.theme === 'Dark' || (preferences.theme === 'System' && systemPrefersDark);
  const preferencesValue = {
    ...preferences,
    setTheme: updatePreference('theme'),
    setLayout: updatePreference('layout'),
    setFontSize: updatePreference('fontSize'),
    setHighContrast: updatePreference('highContrast'),
    setReducedMotion: updatePreference('reducedMotion'),
  };

  return (
    <PreferencesContext.Provider value={preferencesValue}>
      <div
        className={isDark ? 'dark min-h-screen' : 'min-h-screen'}
        data-layout={preferences.layout}
        data-high-contrast={preferences.highContrast}
        data-reduced-motion={preferences.reducedMotion}
        style={textSizeVariables(preferences.fontSize)}
      >
        <LayoutContext.Provider value={preferences.layout}>{page}</LayoutContext.Provider>
      </div>
    </PreferencesContext.Provider>
  );
}
