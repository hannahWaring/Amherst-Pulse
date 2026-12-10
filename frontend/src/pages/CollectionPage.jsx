import React, { useContext, useEffect, useState } from 'react';
import { Card, CardContent, CardMedia, Typography } from '@mui/material';
import { ArrowLeft, MapPin, Pencil } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import MapGGAPI from '../components/map_gg_api';
import CreatePin from '../components/pins/CreatePin';
import CreateCollection from '../components/collections/CreateCollection';
import { publicCollections } from '../data/publicCollections';
import { LayoutContext, rowSpacing, stackSpacing } from '../components/settings/LayoutContext';
import { apiJson, apiPublicJson, readAuthSession } from '../api';

const isUuid = (value) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const toCollectionPin = (pin) => ({
  ...pin,
  key: pin.id,
  name: pin.title,
  location: pin.location_name ?? '',
  lat: pin.latitude,
  lng: pin.longitude,
});

export default function CollectionPage({ collectionId }) {
  const layout = useContext(LayoutContext);
  const [isCreatePinOpen, setIsCreatePinOpen] = useState(false);
  const [isCreateCollectionOpen, setIsCreateCollectionOpen] = useState(false);
  const [isEditCollectionOpen, setIsEditCollectionOpen] = useState(false);
  const [collection, setCollection] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [isAddPinOpen, setIsAddPinOpen] = useState(false);
  const [availablePins, setAvailablePins] = useState([]);
  const [isLoadingAvailablePins, setIsLoadingAvailablePins] = useState(false);
  const [addingPinId, setAddingPinId] = useState(null);
  const [addPinError, setAddPinError] = useState('');

async function openAddPins() {
  setIsAddPinOpen(true);
  setIsLoadingAvailablePins(true);
  setAvailablePins([]);
  setAddPinError('');

  try {
    const myPins = await apiJson('/pins/mine');
    setAvailablePins(myPins);
  } catch (error) {
    setAddPinError(error.message || 'Could not load your pins.');
  } finally {
    setIsLoadingAvailablePins(false);
  }
}

async function addExistingPin(pin) {
  if (addingPinId) return;

  setAddingPinId(pin.id);
  setAddPinError('');

  try {
    await apiJson(`/collections/${collectionId}/addPin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin_id: pin.id }),
    });

    setCollection((current) => {
      if (!current || current.pins?.some((item) => item.id === pin.id)) {
        return current;
      }

      return {
        ...current,
        pins: [...(current.pins ?? []), toCollectionPin(pin)],
      };
    });
  } catch (error) {
    setAddPinError(error.message || 'Could not add this pin.');
  } finally {
    setAddingPinId(null);
  }
}

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    setError('');

    if (!isUuid(collectionId)) {
      setCollection(publicCollections.find((item) => String(item.id) === String(collectionId)) ?? null);
      setIsLoading(false);
      return () => { isCurrent = false; };
    }

    const api = readAuthSession()?.access_token ? apiJson : apiPublicJson;
    Promise.all([
      api(`/collections/${collectionId}`),
      api(`/pins/collection/${collectionId}`),
    ])
      .then(([collectionData, pins]) => {
        if (isCurrent) {
          setCollection({
            ...collectionData,
            image: '/isometric-3d-map.png',
            pins: pins.map(toCollectionPin),
          });
        }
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
  }, [collectionId]);

  const authSession = readAuthSession();
  const currentUser = authSession?.user;
  const canEditCollection = Boolean(authSession?.access_token && currentUser && collection && (
    (collection.owner_id && currentUser.id && collection.owner_id === currentUser.id) ||
    (collection.ownerUsername && currentUser.username && collection.ownerUsername === currentUser.username)
  ));
  const backHref = new URLSearchParams(window.location.search).get('from') === 'collections'
    ? '/collections'
    : '/explore';
  const backLabel = backHref === '/collections' ? 'Back to My Collections' : 'Back to Explore';

  return (
    <main className="flex h-screen flex-col overflow-hidden bg-[#F8F9FE] dark:bg-[#0d1117]">
      <div className="shrink-0">
        <Navbar />
      </div>
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          onCreatePin={() => setIsCreatePinOpen(true)}
          onCreateCollection={() => setIsCreateCollectionOpen(true)}
        />

        <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
          {/* Left side: back link, header, pins */}
          <div className="p-6 md:p-10 lg:min-h-0 lg:w-1/2 lg:overflow-y-auto">
            {/* Back to Explore */}
            <a
              href={backHref}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#6b4df6] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              {backLabel}
            </a>

            {isLoading ? (
              <p className="mt-10 text-center text-sm font-medium text-slate-500">Loading collection…</p>
            ) : error ? (
              <p role="alert" className="mt-10 text-center text-sm font-medium text-red-600">{error}</p>
            ) : !collection ? (
              <p className="mt-10 text-center text-sm font-medium text-slate-500">
                Collection not found
              </p>
            ) : (
              <>
                {/* Header */}
                <Card
                  sx={{ mt: 3, display: 'flex', flexDirection: { xs: 'column', xl: 'row' }, borderRadius: 3 }}
                >
                  <CardMedia
                    component="img"
                    image={collection.image}
                    alt={collection.title}
                    sx={{ width: { xs: '100%', xl: 240 }, height: { xs: 180, xl: 'auto' }, objectFit: 'cover' }}
                  />
                  <CardContent sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', p: 3, flex: 1 }}>
                    <div className="flex items-start justify-between gap-3">
                      <Typography component="h1" variant="h5" sx={{ fontWeight: 700, color: '#1f2757' }}>
                        {collection.title}
                      </Typography>
                      {canEditCollection && (
                        <button
                          type="button"
                          onClick={() => setIsEditCollectionOpen(true)}
                          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                          aria-label="Edit collection"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          Edit
                        </button>
                      )}
                    </div>
                    <Typography variant="body1" sx={{ mt: 1.5, color: 'text.secondary', lineHeight: 1.6 }}>
                      {collection.description}
                    </Typography>
                  </CardContent>
                </Card>

                {/* Pins list */}
                <div className="mt-6">
                  {canEditCollection && isUuid(collectionId) && (
  <div className="mb-4">
    <button
      type="button"
      onClick={openAddPins}
      className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
    >
      Add existing pin
    </button>

    {isAddPinOpen && (
      <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold text-[#1f2757]">
            Choose from My Pins
          </h3>
          <button
            type="button"
            onClick={() => setIsAddPinOpen(false)}
            className="text-sm text-slate-600"
          >
            Close
          </button>
        </div>

        {isLoadingAvailablePins && (
          <p className="mt-3 text-sm text-slate-500">
            Loading your pins...
          </p>
        )}

        {addPinError && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {addPinError}
          </p>
        )}

        {!isLoadingAvailablePins && !addPinError &&
          availablePins.length === 0 && (
            <p className="mt-3 text-sm text-slate-500">
              No pins yet. Create a pin first.
            </p>
          )}

        <ul className="mt-3 space-y-2">
          {availablePins.map((pin) => {
            const isAdded = collection.pins?.some(
              (item) => item.id === pin.id
            );

            return (
              <li
                key={pin.id}
                className="flex items-center justify-between gap-3"
              >
                <span className="text-sm text-slate-700">
                  {pin.title}
                </span>
                <button
                  type="button"
                  onClick={() => addExistingPin(pin)}
                  disabled={isAdded || addingPinId !== null}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-50"
                >
                  {isAdded
                    ? 'Added'
                    : addingPinId === pin.id ? 'Adding...' : 'Add'}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    )}
  </div>
)}
                  <Typography component="h2" variant="h6" sx={{ fontWeight: 700, color: '#1f2757' }}>
                    Pins ({collection.pins?.length ?? 0})
                  </Typography>
                  <ul className={`mt-3 flex flex-col ${stackSpacing[layout]}`}>
                    {(collection.pins ?? []).map((pin) => (
                      <li
                        key={pin.id}
                        className={`flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 ${rowSpacing[layout]}`}
                      >
                        <MapPin className="h-5 w-5 shrink-0 text-[#6b4df6]" />
                        <div>
                          <p className="text-sm font-semibold text-[#1f2757]">{pin.name}</p>
                          <p className="text-xs text-slate-500">{pin.location}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>

          {/* Right side: full-height map with this collection's pins */}
          {collection && (
            <div className="h-96 shrink-0 border-t border-slate-200 lg:h-auto lg:flex-1 lg:border-l lg:border-t-0">
              <MapGGAPI
                pins={(collection.pins ?? [])
                  .filter((pin) => typeof pin.lat === 'number' && typeof pin.lng === 'number')
                  .map((pin) => ({
                  id: pin.id,
                  latitude: pin.lat,
                  longitude: pin.lng,
                  color: '#6b4df6',
                  }))}
              />
            </div>
          )}
        </section>

        {isCreatePinOpen && <CreatePin onClose={() => setIsCreatePinOpen(false)} />}
        {isCreateCollectionOpen && <CreateCollection onClose={() => setIsCreateCollectionOpen(false)} />}
        {isEditCollectionOpen && collection && (
          <CreateCollection
            mode="edit"
            collection={collection}
            onClose={() => setIsEditCollectionOpen(false)}
            onSave={(updatedCollection) => {
              Object.assign(collection, updatedCollection);
              setCollection(updatedCollection);
            }}
          />
        )}
      </div>
    </main>
  );
}
