import React from 'react';
import { MapPin, UserCircle } from 'lucide-react';
import { readAuthSession } from '../api';

export default function Navbar() {
  const username = readAuthSession()?.user?.username;

  return (
    <header className="flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white px-6 dark:border-[#30363d] dark:bg-[#161b22]">
      <a href="/home" aria-label="Amherst Pulse home" className="flex items-center gap-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#881c1c]">
          <MapPin className="h-5 w-5 text-white" />
        </div>

        <span className="text-xl font-bold text-[#1f2757] dark:text-white">
          Amherst <span className="text-[#881c1c] dark:text-[#ffb4b4]">Pulse</span>
        </span>
      </a>

      <div className="flex items-center gap-5">
        <a href="/settings" aria-label="Settings">
          {username ? (
            <span
              aria-label={`${username}'s account`}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fbe8e8] text-sm font-bold uppercase text-[#881c1c] dark:bg-[#881c1c]/30 dark:text-[#ffb4b4]"
            >
              {username.charAt(0)}
            </span>
          ) : (
            <UserCircle className="h-8 w-8 text-[#881c1c] dark:text-[#ffb4b4]" />
          )}
        </a>
      </div>
    </header>
  );
}