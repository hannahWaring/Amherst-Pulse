import React, { useContext, useEffect, useState } from 'react';
import { Search, Pencil } from 'lucide-react';
import CreatePin from '../components/pins/CreatePin';
import PinImage from '../components/pins/PinImage';
import { gridSpacing, LayoutContext } from '../components/settings/LayoutContext';
import { apiJson, readAuthSession } from '../api';
import { collectionColor } from '../data/collectionColors';

function toPinView(pin) {
  const startsAt = pin.starts_at ? new Date(pin.starts_at) : null;
  const endsAt = pin.ends_at ? new Date(pin.ends_at) : null;
  const datePart = (value) => value && !Number.isNaN(value.getTime())
    ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
    : '';
  const timePart = (value) => value && !Number.isNaN(value.getTime())
    ? `${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`
    : '';
  const eventEndDate = datePart(endsAt);
  let displayEndDate = eventEndDate;

  if (pin.is_all_day && endsAt && !Number.isNaN(endsAt.getTime())) {
    const inclusiveEnd = new Date(endsAt);
    inclusiveEnd.setDate(inclusiveEnd.getDate() - 1);
    displayEndDate = datePart(inclusiveEnd);
  }

  return {
    ...pin,
    key: pin.id,
    label: pin.title,
    image: pin.image_url ?? '/isometric-3d-map.png',
    date: datePart(startsAt),
    endDate: displayEndDate,
    startTime: timePart(startsAt),
    endTime: timePart(endsAt),
  };
}

export default function MyPins({
  onPinSaved,
  onPinClick,
  pinsVersion = 0,
  collections = [],
  pinsWithCollections = [],
}) {
  const [search, setSearch] = useState('');
  const [editingPin, setEditingPin] = useState(null);
  const [deletingPinId, setDeletingPinId] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [pins, setPins] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const isLoggedIn = Boolean(readAuthSession()?.access_token);
  const layout = useContext(LayoutContext);

  useEffect(() => {
    if (!isLoggedIn) {
      setIsLoading(false);
      return undefined;
    }

    setIsLoading(true);
    setError('');
    let isCurrent = true;

    apiJson('/pins/mine')
      .then((items) => {
        if (isCurrent) setPins(items.map(toPinView));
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
  }, [isLoggedIn, pinsVersion]);

  const collectionIdsByPin = new Map(
    pinsWithCollections.map((pin) => [pin.id, pin.collectionIds ?? []])
  );
  const collectionTitlesById = new Map(
    collections.map((collection) => [collection.id, collection.title])
  );
  const normalizedSearch = search.trim().toLowerCase();

  const filteredPins = pins.filter((pin) => {
    const collectionNames = (collectionIdsByPin.get(pin.id) ?? [])
      .map((collectionId) => collectionTitlesById.get(collectionId) ?? '')
      .join(' ');

    return `${pin.label} ${pin.location_name ?? ''} ${collectionNames}`
      .toLowerCase()
      .includes(normalizedSearch);
  });

  const formatTime = (value) => {
    if (!value) return '';
    const [hours, minutes] = value.split(':').map(Number);
    const date = new Date(2000, 0, 1, hours, minutes);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const handleDeletePin = async (event, pin) => {
    event.stopPropagation();
    if (deletingPinId !== null) return;

    if (!window.confirm(`Delete "${pin.label}" permanently? It will be removed from every collection.`)) {
      return;
    }

    setDeletingPinId(pin.id);
    setDeleteError('');

    try {
      await apiJson(`/pins/${pin.id}`, { method: 'DELETE' });
      setPins((currentPins) => currentPins.filter((item) => item.id !== pin.id));
      setEditingPin((currentPin) => currentPin?.id === pin.id ? null : currentPin);
    } catch (requestError) {
      setDeleteError(requestError.message || 'Could not delete the pin.');
    } finally {
      setDeletingPinId(null);
    }
  };

  return (
    <section className="w-full self-start p-10">
      <h1 className="mb-6 text-2xl font-bold text-[#1f2757]">My Pins</h1>

      {!isLoggedIn && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#30363d] dark:bg-[#161b22]">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            You need to be logged in to view or create your pins.
          </p>
          <a
            href="/"
            className="mt-4 inline-flex rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
          >
            Log in
          </a>
        </div>
      )}

      {isLoggedIn && (
        <>
          <div className="mb-6 flex max-w-xl items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <Search className="h-5 w-5 shrink-0 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search my pins"
              className="w-full bg-transparent text-sm text-slate-700 outline-none"
            />
          </div>

          {isLoading && <p className="text-sm text-slate-500">Loading your pins…</p>}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {deleteError && <p role="alert" className="text-sm text-red-600">{deleteError}</p>}

          {!isLoading && !error && pins.length === 0 && (
            <p className="text-sm text-slate-500">You don’t have any pins yet.</p>
          )}

          {!isLoading && !error && pins.length > 0 && filteredPins.length === 0 && (
            <p className="text-sm text-slate-500">No pins match your search.</p>
          )}

          {!isLoading && !error && filteredPins.length > 0 && (
            <div className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 ${gridSpacing[layout]}`}>
              {filteredPins.map((pin) => (
                <div
                  key={pin.key}
                  className="cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-violet-400"
                  role="group"
                  tabIndex={0}
                  aria-label={`View details for ${pin.label}`}
                  onClick={() => onPinClick?.(pin)}
                  onKeyDown={(event) => {
                    if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                      event.preventDefault();
                      onPinClick?.(pin);
                    }
                  }}
                >
                  <PinImage imageUrl={pin.image_url} title={pin.label} className="h-44 w-full" />

                  <div className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-xl font-bold text-[#1f2757]">{pin.label}</h2>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setEditingPin((currentPin) => currentPin?.id === pin.id ? null : pin);
                          }}
                          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                          aria-label={`Edit ${pin.label}`}
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={(event) => handleDeletePin(event, pin)}
                          disabled={deletingPinId !== null}
                          aria-label={`Delete ${pin.label}`}
                          className="shrink-0 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingPinId === pin.id ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </div>

                    {(() => {
                      const pinCollectionIds = collectionIdsByPin.get(pin.id) ?? [];
                      const pinCollections = collections
                        .map((collection, index) => ({ collection, index }))
                        .filter(({ collection }) => pinCollectionIds.includes(collection.id));

                      return pinCollections.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2" aria-label="Collections">
                          {pinCollections.map(({ collection, index }) => {
                            const color = collectionColor(index);

                            return (
                              <a
                                key={collection.id}
                                href={`/collections/${collection.id}`}
                                onClick={(event) => event.stopPropagation()}
                                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold hover:opacity-80"
                                style={{ borderColor: color, backgroundColor: `${color}18` }}
                              >
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: color }}
                                  aria-hidden="true"
                                />
                                {collection.title}
                              </a>
                            );
                          })}
                        </div>
                      );
                    })()}

                    {pin.location_name && <p className="mt-2 text-sm text-slate-600">{pin.location_name}</p>}
                    {pin.description && <p className="mt-2 text-sm text-slate-600">{pin.description}</p>}

                    {(pin.date || pin.startTime || pin.endTime) && (
                      <p className="mt-3 text-sm text-slate-500">
                        {[
                          pin.date && new Date(`${pin.date}T00:00:00`).toLocaleDateString('en-US', {
                            month: 'short', day: 'numeric', year: 'numeric',
                          }),
                          pin.endDate && pin.endDate !== pin.date &&
                            `to ${new Date(`${pin.endDate}T00:00:00`).toLocaleDateString('en-US', {
                              month: 'short', day: 'numeric', year: 'numeric',
                            })}`,
                          pin.is_all_day
                            ? 'All day'
                            : [formatTime(pin.startTime), formatTime(pin.endTime)].filter(Boolean).join(' – '),
                        ].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {editingPin && (
            <CreatePin
              mode="edit"
              pin={editingPin}
              onClose={() => setEditingPin(null)}
              onSave={(updatedPin) => {
                setPins((currentPins) => currentPins.map((pin) =>
                  pin.key === updatedPin.key ? updatedPin : pin
                ));
                onPinSaved?.(updatedPin);
              }}
            />
          )}
        </>
      )}
    </section>
  );
}