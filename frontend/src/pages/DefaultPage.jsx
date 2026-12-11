import React, {useEffect, useState} from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import MapGGAPI from '../components/map_gg_api';
import CreatePin from '../components/pins/CreatePin';
import CreateCollection from '../components/collections/CreateCollection';
import MyPins from './MyPins';
import { apiJson, apiPublicJson, readAuthSession } from '../api';
import { collectionColor } from '../data/collectionColors';

export default function DefaultPage({isMyPinOpen}) {
    const isAuthenticated = Boolean(readAuthSession()?.access_token);
    // set const variables to turn on create pin
    const [isCreatePinOpen, setIsCreatePinOpen] = useState(false);
    const [isCreateCollectionOpen, setIsCreateCollectionOpen] = useState(false);
    const [collections, setCollections] = useState([]);
    const [pins, setPins] = useState([]);
    const [selectedCollectionIds, setSelectedCollectionIds] = useState([]);
    const [isLoadingPins, setIsLoadingPins] = useState(true);
    const [pinsError, setPinsError] = useState('');
    const [pinsVersion, setPinsVersion] = useState(0);


    useEffect(() => {
        if (isMyPinOpen) {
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

                const [myCollections, myPins] = await Promise.all([
                    apiJson('/collections/mine'),
                    apiJson('/pins/mine'),
                ]);
                const pinsByCollection = await Promise.all(
                    myCollections.map((collection) => apiJson(`/pins/collection/${collection.id}`))
                );
                if (!isCurrent) return;

                const collectionIdsByPin = new Map();
                pinsByCollection.forEach((collectionPins, index) => {
                    collectionPins.forEach((pin) => {
                        const ids = collectionIdsByPin.get(pin.id) ?? [];
                        ids.push(myCollections[index].id);
                        collectionIdsByPin.set(pin.id, ids);
                    });
                });

                setCollections(myCollections);
                setPins(myPins.map((pin) => ({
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
            const firstCollectionIndex = collections.findIndex((collection) =>
                pin.collectionIds.includes(collection.id)
            );
            return {
                id: pin.id,
                latitude: pin.latitude,
                longitude: pin.longitude,
                color: collectionColor(Math.max(firstCollectionIndex, 0)),
            };
        });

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

            <div className = "flex flex-1 items-center justify-center">
                {isMyPinOpen
                ? <MyPins
                pinsVersion={pinsVersion}
                onPinSaved={handlePinSaved} />
                : pinsError
                    ? <p role="alert" className="px-6 text-center text-sm text-red-600">{pinsError}</p>
                    : isLoadingPins
                        ? <p className="text-sm text-slate-500">{isAuthenticated ? 'Loading your pins…' : 'Loading public collections…'}</p>
                        : <MapGGAPI pins={visiblePins} />}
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
