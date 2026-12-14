import React, {useEffect, useState} from 'react';
import { ArrowLeft } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import MapGGAPI from '../components/map_gg_api';
import PinImage from '../components/pins/PinImage';
import CreatePin from '../components/pins/CreatePin';
import CreateCollection from '../components/collections/CreateCollection';
import MyPins from './MyPins';
import { apiJson, apiPublicJson, readAuthSession } from '../api';
import { collectionColor } from '../data/collectionColors';

function formatDate(value) {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime())
        ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : '';
}

function formatTime(value) {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime())
        ? date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        : '';
}

function PinDetailView({ pin, pins, collections, onBack, onPinClick, backLabel = 'Back to map' }) {
    const startsAt = pin.starts_at ? new Date(pin.starts_at) : null;
    const endsAt = pin.ends_at ? new Date(pin.ends_at) : null;
    let endDate = endsAt && !Number.isNaN(endsAt.getTime()) ? new Date(endsAt) : null;
    if (pin.is_all_day && endDate) endDate.setDate(endDate.getDate() - 1);
    const startDateLabel = formatDate(startsAt);
    const endDateLabel = endDate ? formatDate(endDate) : '';
    const dateLabel = startDateLabel && endDateLabel && startDateLabel !== endDateLabel
        ? `${startDateLabel} – ${endDateLabel}`
        : startDateLabel;
    const timeLabel = !pin.is_all_day && startsAt && endsAt
        ? `${formatTime(startsAt)} – ${formatTime(endsAt)}`
        : '';
    const pinCollections = collections
        .map((collection, index) => ({ collection, index }))
        .filter(({ collection }) => (pin.collectionIds ?? []).includes(collection.id));

    return (
        <section className="flex min-h-[calc(100vh-4rem)] min-w-0 flex-1 flex-col lg:flex-row">
            <div className="min-w-0 p-6 md:p-10 lg:max-h-[calc(100vh-4rem)] lg:w-1/2 lg:overflow-y-auto">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#6b4df6] hover:underline"
                >
                    <ArrowLeft className="h-4 w-4" />
                    {backLabel}
                </button>
                <article className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-[#30363d] dark:bg-[#161b22]">
                    <PinImage imageUrl={pin.image_url} title={pin.title} className="h-56 w-full" />
                    <div className="p-6">
                        <h1 className="text-2xl font-bold text-[#1f2757] dark:text-white">{pin.title}</h1>
                        {pin.location_name && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{pin.location_name}</p>}
                        {pin.description && <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">{pin.description}</p>}
                        {dateLabel && (
                            <p className="mt-4 text-sm text-slate-500">
                                {dateLabel}{pin.is_all_day ? ' · All day' : timeLabel ? ` · ${timeLabel}` : ''}
                            </p>
                        )}
                        {pinCollections.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-2" aria-label="Collections">
                                {pinCollections.map(({ collection, index }) => (
                                    <a key={collection.id} href={`/collections/${collection.id}`} className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold hover:opacity-80" style={{ borderColor: collectionColor(index) }}>
                                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: collectionColor(index) }} aria-hidden="true" />
                                        {collection.title}
                                    </a>
                                ))}
                            </div>
                        )}
                    </div>
                </article>
            </div>
            <div className="h-96 shrink-0 border-t border-slate-200 lg:h-auto lg:min-h-0 lg:flex-1 lg:border-l lg:border-t-0">
                <MapGGAPI
                    key={pin.id}
                    pins={pins}
                    center={{ lat: pin.latitude, lng: pin.longitude }}
                    zoom={18}
                    onPinClick={onPinClick}
                />
            </div>
        </section>
    );
}

export default function DefaultPage({isMyPinOpen}) {
    const isAuthenticated = Boolean(readAuthSession()?.access_token);
    // set const variables to turn on create pin
    const [isCreatePinOpen, setIsCreatePinOpen] = useState(false);
    const [isCreateCollectionOpen, setIsCreateCollectionOpen] = useState(false);
    const [collections, setCollections] = useState([]);
    const [pins, setPins] = useState([]);
    const [selectedPin, setSelectedPin] = useState(null);
    const [selectedCollectionIds, setSelectedCollectionIds] = useState([]);
    const [isLoadingPins, setIsLoadingPins] = useState(true);
    const [pinsError, setPinsError] = useState('');
    const [pinsVersion, setPinsVersion] = useState(0);

    useEffect(() => {
        if (isMyPinOpen) setSelectedPin(null);
    }, [isMyPinOpen]);


    useEffect(() => {
        if (isMyPinOpen && !isAuthenticated) {
            setCollections([]);
            setPins([]);
            setIsLoadingPins(false);
            return undefined;
        }

        let isCurrent = true;
        setIsLoadingPins(true);
        setPinsError('');
        async function loadProfilePins() {
            try {
                if (!isAuthenticated) {
                    const publicCollections = await apiPublicJson('/collections');
                    const pinsByCollection = await Promise.all(
                        publicCollections.map((collection) =>
                            apiPublicJson(`/pins/collection/${collection.id}`)
                        )
                    );
                    if (!isCurrent) return;

                    const pinsById = new Map();
                    pinsByCollection.forEach((collectionPins, index) => {
                        collectionPins.forEach((pin) => {
                            const existing = pinsById.get(pin.id) ?? { ...pin, collectionIds: [] };
                            existing.collectionIds.push(publicCollections[index].id);
                            pinsById.set(pin.id, existing);
                        });
                    });
                    setCollections(publicCollections);
                    setPins([...pinsById.values()]);
                    setSelectedCollectionIds(publicCollections.map((collection) => collection.id));
                    return;
                }

                const [ownedCollections, sharedCollections, myPins] = await Promise.all([
                    apiJson('/collections/mine'),
                    apiJson('/collections/shared'),
                    apiJson('/pins/mine'),
                ]);
                const myCollections = [...new Map(
                    [...ownedCollections, ...sharedCollections].map((collection) => [collection.id, collection])
                ).values()];
                const pinsByCollection = await Promise.all(
                    myCollections.map((collection) => apiJson(`/pins/collection/${collection.id}`))
                );
                if (!isCurrent) return;

                const pinsById = new Map(myPins.map((pin) => [pin.id, pin]));
                const collectionIdsByPin = new Map();
                pinsByCollection.forEach((collectionPins, index) => {
                    collectionPins.forEach((pin) => {
                        const ids = collectionIdsByPin.get(pin.id) ?? [];
                        ids.push(myCollections[index].id);
                        collectionIdsByPin.set(pin.id, ids);
                        pinsById.set(pin.id, pin);
                    });
                });

                setCollections(myCollections);
                setPins([...pinsById.values()].map((pin) => ({
                    ...pin,
                    collectionIds: collectionIdsByPin.get(pin.id) ?? [],
                })));
                setSelectedCollectionIds(myCollections.map((collection) => collection.id));
            } catch (requestError) {
                if (isCurrent) setPinsError(requestError.message);
            } finally {
                if (isCurrent) setIsLoadingPins(false);
            }
        }

        loadProfilePins();
        return () => {
            isCurrent = false;
        };
    }, [isMyPinOpen, isAuthenticated]);

    const visiblePins = pins
        .filter((pin) => pin.collectionIds.some((id) => selectedCollectionIds.includes(id)))
        .filter((pin) => typeof pin.latitude === 'number' && typeof pin.longitude === 'number')
        .map((pin) => {
            const firstDisplayedCollectionIndex = collections.findIndex((collection) =>
                selectedCollectionIds.includes(collection.id) && pin.collectionIds.includes(collection.id)
            );
            return {
                ...pin,
                id: pin.id,
                latitude: pin.latitude,
                longitude: pin.longitude,
                color: collectionColor(firstDisplayedCollectionIndex),
            };
        });

    const myPinMarkers = pins
        .filter((pin) => typeof pin.latitude === 'number' && typeof pin.longitude === 'number')
        .map((pin) => {
            const firstCollectionIndex = collections.findIndex((collection) =>
                pin.collectionIds?.includes(collection.id)
            );
            return { ...pin, color: collectionColor(Math.max(firstCollectionIndex, 0)) };
        });

    const handlePinClick = (pin) => {
        const loadedPin = pins.find((item) => item.id === pin.id);
        setSelectedPin({ ...loadedPin, ...pin, collectionIds: loadedPin?.collectionIds ?? pin.collectionIds ?? [] });
    };

    const handlePinSaved = (savedPin) => {
        setPinsVersion((current) => current + 1);
        const pinWithCollections = { ...savedPin, collectionIds: savedPin.collectionIds ?? [] };
        setPins((currentPins) => [
            ...currentPins.filter((pin) => pin.id !== pinWithCollections.id),
            pinWithCollections,
        ]);
    };

    const handleCollectionSaved = (savedCollection) => {
        setCollections((current) => [
            ...current.filter((collection) => collection.id !== savedCollection.id),
            savedCollection,
        ]);
        setSelectedCollectionIds((current) => current.includes(savedCollection.id)
            ? current
            : [...current, savedCollection.id]
        );
        const savedPinIds = new Set((savedCollection.pins ?? []).map((pin) => pin.id));
        if (savedPinIds.size > 0) {
            setPins((current) => current.map((pin) => savedPinIds.has(pin.id)
                ? { ...pin, collectionIds: [...new Set([...(pin.collectionIds ?? []), savedCollection.id])] }
                : pin
            ));
        }
    };

    return (
        <main className = "min-h-screen bg-[#F8F9FE] dark:bg-[#0d1117]">
            <Navbar />

            <div className = "flex">
                <Sidebar
                    onCreatePin = {() => setIsCreatePinOpen(true)}
                    onCreateCollection = {() => setIsCreateCollectionOpen(true)}
                    collections={collections}
                    collectionsHeading={isAuthenticated ? 'My Collections' : 'Public Collections'}
                    selectedCollectionIds={selectedCollectionIds}
                    onCollectionToggle={(collectionId) => setSelectedCollectionIds((current) =>
                        current.includes(collectionId)
                            ? current.filter((id) => id !== collectionId)
                            : [...current, collectionId]
                    )}
                    showFilters={!isMyPinOpen}
                    />

            <div className = "flex min-w-0 flex-1 items-center justify-center">
                {isMyPinOpen
                ? selectedPin
                    ? <PinDetailView
                        pin={selectedPin}
                        pins={myPinMarkers}
                        collections={collections}
                        onBack={() => setSelectedPin(null)}
                        onPinClick={handlePinClick}
                        backLabel="Back to My Pins"
                    />
                    : <MyPins
                pinsVersion={pinsVersion}
                collections={collections}
                pinsWithCollections={pins}
                onPinClick={handlePinClick}
                onPinSaved={handlePinSaved} />
                : selectedPin
                    ? <PinDetailView
                        pin={selectedPin}
                        pins={visiblePins}
                        collections={collections}
                        onBack={() => setSelectedPin(null)}
                        onPinClick={handlePinClick}
                    />
                : pinsError
                    ? <p role="alert" className="px-6 text-center text-sm text-red-600">{pinsError}</p>
                    : isLoadingPins
                        ? <p className="text-sm text-slate-500">{isAuthenticated ? 'Loading your pins…' : 'Loading public collections…'}</p>
                        : <MapGGAPI pins={visiblePins} onPinClick={handlePinClick} />}
           </div>

            {/*Create Pin Modal*/}
            {isCreatePinOpen && (
                <CreatePin
                onClose = { () => setIsCreatePinOpen(false)}
                onSave={handlePinSaved} />
            )}


            {/*Create Collection Modal*/}
            {isCreateCollectionOpen && (
                <CreateCollection
                    onClose={() => setIsCreateCollectionOpen(false)}
                    onSave={handleCollectionSaved}
                />
            )}
        </div>
        </main>
    );

}
