import React, { useEffect, useState } from 'react';
import WelcomePage from './pages/Welcomepage';
import DefaultPage from './pages/DefaultPage';
import ViewCollections from './pages/ViewCollections';
import SettingsPage from './pages/SettingsPage';
import ExplorePage from './pages/ExplorePage';
import CollectionPage from './pages/CollectionPage';
import { getStoredSession, onSessionExpired, restoreSession, signOut } from './api';

export default function App() {
  const [path, setPath] = useState(window.location.pathname);
  const [session, setSession] = useState(getStoredSession);

  const navigate = (nextPath) => {
    window.history.pushState({}, '', nextPath);
    setPath(nextPath);
  };

  useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    let active = true;
    restoreSession().then((restored) => {
      if (active) setSession(restored);
    });
    const unsubscribe = onSessionExpired(() => setSession(null));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    try {
      await signOut();
    } catch {
      // Clear the local session even when the backend cannot be reached.
    } finally {
      setSession(null);
      navigate('/');
    }
  };

  if (path === '/') {
    return (
      <WelcomePage
        onGetStarted={() => navigate('/home')}
        onAuthSuccess={(newSession) => {
          setSession(newSession);
          navigate('/home');
        }}
      />
    );
  }
  const protectedPage = ['/collections', '/settings', '/MyPins'].includes(path);
  if (protectedPage && !session) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F8F9FE] p-6 text-center">
        <h1 className="text-2xl font-bold text-[#1f2757]">Sign in to access your account</h1>
        <p className="text-slate-600">Guests can browse public collections in Explore.</p>
        <a href="/explore" className="rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white">Explore public collections</a>
        <button type="button" onClick={() => navigate('/')} className="font-semibold text-violet-700">Log in or sign up</button>
      </main>
    );
  }

  if (path === '/collections') return <ViewCollections isAuthenticated={Boolean(session)} onLogout={handleLogout} />;
  if (path === '/settings') return <SettingsPage isAuthenticated={Boolean(session)} onLogout={handleLogout} />;
  if (path === '/explore') return <ExplorePage isAuthenticated={Boolean(session)} onLogout={handleLogout} />;

  const collectionMatch = path.match(/^\/collections\/(\d+)$/);
  if (collectionMatch) {
    return <CollectionPage collectionId={Number(collectionMatch[1])} isAuthenticated={Boolean(session)} onLogout={handleLogout} />;
  }

  if (path === '/home') return <DefaultPage isAuthenticated={Boolean(session)} onLogout={handleLogout} />;
  return <DefaultPage isAuthenticated={Boolean(session)} onLogout={handleLogout} />;
}
