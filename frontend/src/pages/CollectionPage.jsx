import React, { useContext, useEffect, useState } from 'react';
import { Card, CardContent, Typography } from '@mui/material';
import { ArrowLeft, MapPin, Pencil, Plus, Share2, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import MapGGAPI from '../components/map_gg_api';
import CreatePin from '../components/pins/CreatePin';
import PinImage from '../components/pins/PinImage';
import CreateCollection from '../components/collections/CreateCollection';
import CollectionImage from '../components/collections/CollectionImage';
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
  const [isDeletingCollection, setIsDeletingCollection] = useState(false);
  const [deleteCollectionError, setDeleteCollectionError] = useState('');
  const [collection, setCollection] = useState(null);
  const [expandedPinId, setExpandedPinId] = useState(null);
  const [editingPin, setEditingPin] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [isAddPinOpen, setIsAddPinOpen] = useState(false);
  const [availablePins, setAvailablePins] = useState([]);
  const [isLoadingAvailablePins, setIsLoadingAvailablePins] = useState(false);
  const [addingPinId, setAddingPinId] = useState(null);
  const [removingPinId, setRemovingPinId] = useState(null);
  const [addPinError, setAddPinError] = useState('');
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [shareUsername, setShareUsername] = useState('');
  const [shareRole, setShareRole] = useState('collaborator');
  const [isSharing, setIsSharing] = useState(false);
  const [shareError, setShareError] = useState('');
  const [shareNotice, setShareNotice] = useState('');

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

async function removeExistingPin(pin) {
  if (removingPinId) return;

  setRemovingPinId(pin.id);
  setAddPinError('');

  try {
    await apiJson(`/collections/${collectionId}/deletePin/${pin.id}`, { method: 'DELETE' });
    setCollection((current) => current ? {
      ...current,
      pins: (current.pins ?? []).filter((item) => item.id !== pin.id),
    } : current);
    setExpandedPinId((current) => current === pin.id ? null : current);
  } catch (requestError) {
    setAddPinError(requestError.message || 'Could not remove this pin.');
  } finally {
    setRemovingPinId(null);
  }
}

async function shareCollection(event) {
  event.preventDefault();
  const username = shareUsername.trim();
  if (!username || isSharing) return;

  setIsSharing(true);
  setShareError('');
  setShareNotice('');
  try {
    await apiJson(`/collections/${collectionId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, role: shareRole }),
    });
    setShareUsername('');
    setShareNotice(`${username} was added to this collection.`);
  } catch (requestError) {
    setShareError(requestError.message || 'Could not share this collection.');
  } finally {
    setIsSharing(false);
  }
}

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    setError('');
    setExpandedPinId(null);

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
  const isCollectionOwner = Boolean(authSession?.access_token && currentUser && collection && (
    (collection.owner_id && currentUser.id && collection.owner_id === currentUser.id) ||
    (collection.ownerUsername && currentUser.username && collection.ownerUsername === currentUser.username)
  ));
  const canEditCollection = isCollectionOwner || collection?.member_role === 'collaborator';
  const backHref = new URLSearchParams(window.location.search).get('from') === 'collections'
    ? '/collections'
    : '/explore';
  const backLabel = backHref === '/collections' ? 'Back to My Collections' : 'Back to Explore';

  const handleDeleteCollection = async () => {
    if (!window.confirm(`Delete “${collection.title}”? This cannot be undone.`)) return;

    setIsDeletingCollection(true);
    setDeleteCollectionError('');
    try {
      await apiJson(`/collections/${collectionId}`, { method: 'DELETE' });
      window.history.pushState({}, '', '/collections');
      window.dispatchEvent(new PopStateEvent('popstate'));
    } catch (requestError) {
      setDeleteCollectionError(requestError.message || 'The collection could not be deleted.');
      setIsDeletingCollection(false);
    }
  };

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
                  <CollectionImage
                    imageUrl={collection.image_url}
                    alt={collection.title}
                    sx={{ width: { xs: '100%', xl: 240 }, height: { xs: 180, xl: 'auto' } }}
                  />
                  <CardContent sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', p: 3, flex: 1 }}>
                    <div className="flex items-start justify-between gap-3">
                      <Typography component="h1" variant="h5" sx={{ fontWeight: 700, color: '#1f2757' }}>
                        {collection.title}
                      </Typography>
                      {canEditCollection && (
                        <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsEditCollectionOpen(true)}
                          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                          aria-label="Edit collection"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          Edit
                        </button>
                        {isCollectionOwner && (
                          <button
                            type="button"
                            onClick={handleDeleteCollection}
                            disabled={isDeletingCollection}
                            className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                            aria-label="Delete collection"
                          >
                            {isDeletingCollection ? 'Deleting…' : 'Delete'}
                          </button>
                        )}
                        </div>
                      )}
                    </div>
                    <Typography variant="body1" sx={{ mt: 1.5, color: 'text.secondary', lineHeight: 1.6 }}>
                      {collection.description}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                      Owned by {collection.owner_username ?? collection.ownerUsername ?? 'Unknown user'}
                    </Typography>
                    {deleteCollectionError && <p role="alert" className="mt-3 text-sm text-red-600">{deleteCollectionError}</p>}
                  </CardContent>
                </Card>

                {/* Pins list */}
                <div className="mt-6">
                  {canEditCollection && isUuid(collectionId) && (
  <div className="mb-4">
    <button
      type="button"
      onClick={() => isAddPinOpen ? setIsAddPinOpen(false) : openAddPins()}
      className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
    >
      {isAddPinOpen ? 'Save Pins' : 'Edit Pins'}
    </button>
    {isCollectionOwner && (
      <button
        type="button"
        onClick={() => {
          setIsShareOpen((current) => !current);
          setShareError('');
          setShareNotice('');
        }}
        className="ml-2 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        aria-expanded={isShareOpen}
      >
        <Share2 className="h-4 w-4" aria-hidden="true" />
        Share
      </button>
    )}
    {addPinError && <p role="alert" className="mt-2 text-sm text-red-600">{addPinError}</p>}

    {isShareOpen && isCollectionOwner && (
      <form onSubmit={shareCollection} className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
        <label htmlFor="share-collection-username" className="block text-sm font-semibold text-[#1f2757]">
          Share with a username
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            id="share-collection-username"
            value={shareUsername}
            onChange={(event) => setShareUsername(event.target.value)}
            placeholder="Username"
            disabled={isSharing}
            className="min-w-40 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <select
            aria-label="Sharing role"
            value={shareRole}
            onChange={(event) => setShareRole(event.target.value)}
            disabled={isSharing}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="collaborator">Collaborator</option>
            <option value="viewer">Viewer</option>
          </select>
          <button
            type="submit"
            disabled={isSharing || !shareUsername.trim()}
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {isSharing ? 'Sharing…' : 'Share'}
          </button>
        </div>
        {shareError && <p role="alert" className="mt-2 text-sm text-red-600">{shareError}</p>}
        {shareNotice && <p role="status" className="mt-2 text-sm text-slate-600">{shareNotice}</p>}
      </form>
    )}

    {isAddPinOpen && (
      <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold text-[#1f2757]">
            Choose from My Pins
          </h3>
          <span className="text-xs text-slate-500">Changes save as you add or remove pins.</span>
        </div>

        {isLoadingAvailablePins && (
          <p className="mt-3 text-sm text-slate-500">
            Loading your pins...
          </p>
        )}

        {!isLoadingAvailablePins && !addPinError && availablePins.length === 0 && (
            <p className="mt-3 text-sm text-slate-500">
              No pins yet. Create a pin first.
            </p>
          )}

        {!isLoadingAvailablePins && !addPinError && availablePins.length > 0 &&
          availablePins.every((pin) => collection.pins?.some((item) => item.id === pin.id)) && (
            <p className="mt-3 text-sm text-slate-500">All your pins are already in this collection.</p>
          )}

        <ul className="mt-3 space-y-2">
          {availablePins.filter((pin) => !collection.pins?.some((item) => item.id === pin.id)).map((pin) => (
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
                  disabled={addingPinId !== null || removingPinId !== null}
                  aria-label={`Add ${pin.title} to this collection`}
                  className="rounded-full border border-slate-200 p-2 text-violet-700 hover:bg-violet-50 disabled:opacity-50"
                >
                  {addingPinId === pin.id ? <span className="px-1 text-xs">Adding…</span> : <Plus className="h-4 w-4" />}
                </button>
              </li>
          ))}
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
                        className={`flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 ${rowSpacing[layout]} ${expandedPinId === pin.id ? 'ring-2 ring-violet-200' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedPinId((current) => current === pin.id ? null : pin.id)}
                          aria-expanded={expandedPinId === pin.id}
                          className="flex min-w-0 flex-1 items-start gap-3 py-1 text-left"
                        >
                          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#6b4df6]" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#1f2757]">{pin.name}</p>
                            <p className="text-xs text-slate-500">{pin.location}</p>
                            {expandedPinId === pin.id && (
                              <div className="mt-3 space-y-2 pb-1">
                                <PinImage imageUrl={pin.image_url} title={pin.name} className="h-36 w-full rounded-lg" />
                                {pin.description && <p className="whitespace-pre-wrap text-sm leading-5 text-slate-600">{pin.description}</p>}
                                {pin.starts_at && (
                                  <p className="text-xs text-slate-500">
                                    {new Date(pin.starts_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                    {!pin.is_all_day && ` · ${new Date(pin.starts_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`}
                                    {pin.is_all_day && ' · All day'}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        </button>
                        {canEditCollection && isUuid(collectionId) && expandedPinId === pin.id && (
                          <button
                            type="button"
                            onClick={() => setEditingPin(pin)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            Edit pin
                          </button>
                        )}
                        {canEditCollection && isUuid(collectionId) && isAddPinOpen && (
                          <button
                            type="button"
                            onClick={() => removeExistingPin(pin)}
                            disabled={removingPinId !== null || addingPinId !== null}
                            aria-label={`Remove ${pin.name} from this collection`}
                            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                            {removingPinId === pin.id ? 'Removing…' : 'Remove pin'}
                          </button>
                        )}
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
                key={expandedPinId ?? collection.id}
                pins={(collection.pins ?? [])
                  .filter((pin) => typeof pin.lat === 'number' && typeof pin.lng === 'number')
                  .map((pin) => ({
                  id: pin.id,
                  latitude: pin.lat,
                  longitude: pin.lng,
                  color: '#6b4df6',
                  }))}
                center={(() => {
                  const pin = collection.pins?.find((item) => item.id === expandedPinId);
                  return pin && typeof pin.lat === 'number' && typeof pin.lng === 'number'
                    ? { lat: pin.lat, lng: pin.lng }
                    : undefined;
                })()}
                zoom={expandedPinId ? 18 : 12}
                onPinClick={(pin) => setExpandedPinId(pin.id)}
              />
            </div>
          )}
        </section>

        {isCreatePinOpen && <CreatePin onClose={() => setIsCreatePinOpen(false)} />}
        {editingPin && (
          <CreatePin
            mode="edit"
            pin={editingPin}
            onClose={() => setEditingPin(null)}
            onSave={(updatedPin) => {
              setCollection((current) => current ? {
                ...current,
                pins: (current.pins ?? []).map((pin) => pin.id === updatedPin.id
                  ? toCollectionPin({ ...pin, ...updatedPin })
                  : pin),
              } : current);
            }}
          />
        )}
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
