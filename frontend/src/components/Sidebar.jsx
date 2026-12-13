import React, { useState } from 'react';
import { House, Compass, MapPin, Folder, Plus, ChevronDown, Settings } from 'lucide-react';
import { readAuthSession } from '../api';
import { collectionColor } from '../data/collectionColors';

const menuItems = [
  { label: 'Home', icon: House, route: '/home' },
  { label: 'Explore', icon: Compass, route: '/explore' },
  { label: 'My Pins', icon: MapPin, route: '/MyPins' },
  { label: 'My Collections', icon: Folder, route: '/collections' },
  { label: 'Settings', icon: Settings, route: '/settings' },
];

export default function Sidebar({
  onCreatePin,
  onCreateCollection,
  collections = [],
  selectedCollectionIds = [],
  onCollectionToggle,
  showFilters = true,
  collectionsHeading = 'My Collections',
}) {
  const currentPath = window.location.pathname;
  const isCollectionsPage = currentPath.startsWith('/collections');
  const isSettingsPage = currentPath === '/settings';
  const isExplorePage = currentPath === '/explore';
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [showPinLoginPrompt, setShowPinLoginPrompt] = useState(false);

  const handleCreate = (callback, action) => {
    if (!readAuthSession()?.access_token) {
      if (action === 'pin') {
        setShowPinLoginPrompt(true);
        return;
      }

      setIsCreateMenuOpen(false);
      window.location.href = '/';
      return;
    }

    setIsCreateMenuOpen(false);
    setShowPinLoginPrompt(false);
    callback?.();
  };

  return (
    <aside className="w-64 min-h-[calc(100vh-4rem)] shrink-0 border-r border-slate-200 bg-white p-4 dark:border-[#30363d] dark:bg-[#161b22]">
      <nav className="flex flex-col gap-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            currentPath === item.route ||
            (item.label === 'Home' && currentPath === '/');

          return (
            <a
              key={item.label}
              href={item.route}
              onClick={(event) => {
                if (
                  event.button !== 0 ||
                  event.ctrlKey ||
                  event.metaKey ||
                  event.shiftKey ||
                  event.altKey
                ) {
                  return;
                }

                event.preventDefault();
                window.history.pushState({}, '', item.route);
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium ${
                isActive
                  ? 'bg-[#fbe8e8] text-[#881c1c] dark:bg-[#881c1c]/30 dark:text-[#ffb4b4]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </a>
          );
        })}
      </nav>

      <div className="mt-5 border-t border-slate-100 pt-5 dark:border-[#30363d]">
        <button
          type="button"
          onClick={() => {
            setIsCreateMenuOpen((isOpen) => !isOpen);
            setShowPinLoginPrompt(false);
          }}
          aria-expanded={isCreateMenuOpen}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#881c1c] px-4 py-3 font-semibold text-white shadow-md shadow-[#881c1c]/20 hover:bg-[#741717] dark:shadow-none"
        >
          <Plus className="h-5 w-5" />
          Create
          <ChevronDown
            className={`h-4 w-4 transition-transform ${isCreateMenuOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {isCreateMenuOpen && (
          <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-[#30363d] dark:bg-[#161b22]">
            <button
              type="button"
              onClick={() => handleCreate(onCreatePin, 'pin')}
              className="w-full px-4 py-3 text-left text-sm font-medium text-slate-700 hover:bg-[#fdf5f5] dark:text-slate-200 dark:hover:bg-white/5"
            >
              New Pin
            </button>

            {showPinLoginPrompt && (
              <div className="border-t border-slate-100 px-4 py-3 dark:border-[#30363d]">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  You must be logged in to create a pin.
                </p>
                <a
                  href="/"
                  className="mt-3 inline-flex rounded-lg bg-[#881c1c] px-3 py-2 text-sm font-semibold text-white hover:bg-[#741717]"
                >
                  Log in
                </a>
              </div>
            )}

            <button
              type="button"
              onClick={() => handleCreate(onCreateCollection)}
              className="w-full border-t border-slate-100 px-4 py-3 text-left text-sm font-medium text-slate-700 hover:bg-[#fdf5f5] dark:border-[#30363d] dark:text-slate-200 dark:hover:bg-white/5"
            >
              New Collection
            </button>
          </div>
        )}
      </div>

      {showFilters &&
        !isCollectionsPage &&
        !isSettingsPage &&
        !isExplorePage &&
        collections.length > 0 && (
          <div className="mt-10">
            <h3 className="mb-4 text-sm font-bold text-[#1f2757]">
              {collectionsHeading}
            </h3>

            {collections.map((collection, index) => (
              <label
                key={collection.id}
                className="mb-3 flex cursor-pointer items-center gap-3 text-sm text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={selectedCollectionIds.includes(collection.id)}
                  onChange={() => onCollectionToggle?.(collection.id)}
                  style={{ accentColor: collectionColor(index) }}
                />
                {collection.title}
              </label>
            ))}
          </div>
        )}
    </aside>
  );
}