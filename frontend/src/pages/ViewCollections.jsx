import React, { useContext, useEffect, useState } from 'react';
import { Card, CardContent, Typography } from '@mui/material';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import CreatePin from '../components/pins/CreatePin';
import CreateCollection from '../components/collections/CreateCollection';
import CollectionImage from '../components/collections/CollectionImage';
import { LayoutContext, stackSpacing } from '../components/settings/LayoutContext';
import { apiJson, readAuthSession } from '../api';

export default function ViewCollections() {
  const [isCreatePinOpen, setIsCreatePinOpen] = useState(false);
  const [isCreateCollectionOpen, setIsCreateCollectionOpen] = useState(false);
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const isLoggedIn = Boolean(readAuthSession()?.access_token);
  const layout = useContext(LayoutContext);

  useEffect(() => {
    if (!isLoggedIn) {
      setIsLoading(false);
      return undefined;
    }
    let isCurrent = true;
    apiJson('/collections/mine')
      .then((items) => {
        if (isCurrent) setCollections(items);
      })
      .catch((requestError) => {
        if (isCurrent) setError(requestError.message);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [isLoggedIn]);

  const handleCreateCollection = () => {
    if (!isLoggedIn) {
      window.location.href = '/';
      return;
    }
    setIsCreateCollectionOpen(true);
  };

  return (
    <main className="flex h-screen flex-col overflow-hidden bg-[#F8F9FE] dark:bg-[#0d1117]">
      <div className="shrink-0">
        <Navbar />
      </div>
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          onCreatePin={() => setIsCreatePinOpen(true)}
          onCreateCollection={handleCreateCollection}
        />

        <section className="min-h-0 min-w-0 flex-1 overflow-y-auto p-6 md:p-10" aria-labelledby="collections-heading">
          <div className="mx-auto max-w-4xl pb-6">
            <Typography id="collections-heading" component="h1" variant="h5" sx={{ fontWeight: 700, color: '#1f2757' }}>
              My Collections
            </Typography>

            {!isLoggedIn && (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#30363d] dark:bg-[#161b22]">
                <p className="text-sm text-slate-600 dark:text-slate-300">You need to be logged in to view or create your collections.</p>
                <a href="/" className="mt-4 inline-flex rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700">Log in</a>
              </div>
            )}
            {isLoggedIn && isLoading && <p className="mt-6 text-sm text-slate-500">Loading your collections…</p>}
            {isLoggedIn && error && <p role="alert" className="mt-6 text-sm text-red-600">{error}</p>}
            {isLoggedIn && !isLoading && !error && collections.length === 0 && (
              <p className="mt-6 text-sm text-slate-500">You don’t have any collections yet.</p>
            )}
            {isLoggedIn && !isLoading && !error && collections.length > 0 && (
            <div className={`mt-6 flex flex-col ${stackSpacing[layout]}`}>
              {collections.map((collection) => (
                <Card
                  key={collection.id}
                  component="a"
                  href={`/collections/${collection.id}?from=collections`}
                  sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, borderRadius: 3 }}
                >
                  <CollectionImage
                    imageUrl={collection.image_url}
                    alt={collection.title}
                    sx={{ width: { xs: '100%', sm: 200 }, height: { xs: 180, sm: 160 }, objectFit: 'cover' }}
                  />
                  <CardContent sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', p: 3 }}>
                    <Typography component="h2" variant="h6" sx={{ fontWeight: 700, color: '#1f2757' }}>
                      {collection.title}
                    </Typography>
                    <Typography variant="subtitle2" sx={{ mt: 0.5, color: '#6b4df6', fontWeight: 600 }}>
                      {collection.visibility}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary', lineHeight: 1.6 }}>
                      {collection.description}
                    </Typography>
                  </CardContent>
                </Card>
              ))}
            </div>
            )}
          </div>
        </section>

        {isCreatePinOpen && <CreatePin onClose={() => setIsCreatePinOpen(false)} />}
        {isLoggedIn && isCreateCollectionOpen && (
          <CreateCollection
            onClose={() => setIsCreateCollectionOpen(false)}
            onSave={(savedCollection) => setCollections((current) => [
              ...current.filter((item) => item.id !== savedCollection.id),
              savedCollection,
            ])}
          />
        )}
      </div>
    </main>
  );
}
