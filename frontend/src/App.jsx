import React, {useEffect, useState} from 'react';
import WelcomePage from './pages/Welcomepage';
import DefaultPage from './pages/DefaultPage';
import ViewCollections from './pages/ViewCollections';
import SettingsPage from './pages/SettingsPage';
import ExplorePage from './pages/ExplorePage';
import CollectionPage from './pages/CollectionPage';

export default function App() {
    const [isStarted, setIsStarted] = useState(false);
    const [path, setPath] = useState(window.location.pathname);
    // session to manage user auth
    const [session, setSession] = useState(null);

    useEffect(() => {
        const handlePopState = () => {
            setPath(window.location.pathname);
        };

        window.addEventListener('popstate', handlePopState);

        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    }, []);

    if (!isStarted && path === '/') {
        return (
            <WelcomePage
                onGetStarted={() => setIsStarted(true)}
                onAuthenticated={(authSession) => {
                    setSession(authSession);
                    setIsStarted(true);
                }}
            />
        );
    }

    if (path === '/collections') return <ViewCollections />;
    if (path === '/settings') return (
    <SettingsPage
        session={session}
        onLoggedOut={() => {
            setSession(null);
            setIsStarted(false);
            window.history.replaceState({}, '', '/');
            setPath('/');
        }}
    />
);
    if (path === '/explore') return <ExplorePage />;

    const collectionMatch = path.match(/^\/collections\/(\d+)$/);

    if (collectionMatch) {
        return (
            <CollectionPage
                collectionId={Number(collectionMatch[1])}
            />
        );
    }

    return (
    <DefaultPage
        isMyPinOpen={path === '/MyPins'}
        accessToken={session?.access_token}
        apiBaseUrl={import.meta.env.VITE_API_URL ?? 'http://localhost:3000'}
    />
);
}