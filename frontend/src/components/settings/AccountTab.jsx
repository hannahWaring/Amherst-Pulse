import { useState } from 'react';
import { LogOut, UserCircle } from 'lucide-react';
import { readAuthSession } from '../../api';

const secondaryButton =
  'flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#30363d] dark:text-slate-200 dark:hover:bg-white/5';

// Only shows what the backend supports: the signed-in username and logging out.
export default function AccountTab({ onLogout }) {
  const session = readAuthSession();
  const username = session?.user?.username;
  const isLoggedIn = Boolean(session?.access_token);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setLogoutError('');

    try {
      await onLogout();
    } catch (error) {
      setLogoutError(error.message || 'Could not log out.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="flex items-center gap-5">
        <UserCircle aria-label="User profile" className="h-20 w-20 text-violet-600 dark:text-violet-400" />
        <div>
          <p className="font-semibold text-slate-700 dark:text-slate-200">Not logged in</p>
          <a href="/" className="mt-2 inline-flex rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700">Log in</a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center gap-5">
        {username ? (
          <div aria-label={`${username}'s profile`} className="flex h-20 w-20 items-center justify-center rounded-full bg-violet-100 text-3xl font-bold uppercase text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
            {username.charAt(0)}
          </div>
        ) : (
          <UserCircle aria-label="User profile" className="h-20 w-20 text-violet-600 dark:text-violet-400" />
        )}
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Signed in as</p>
          <p className="text-lg font-semibold text-[#1f2757] dark:text-white">{username ?? 'Unknown user'}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-100 pt-6 dark:border-[#30363d]">
        {logoutError && (
          <p role="alert" className="text-sm text-red-600">{logoutError}</p>
        )}
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className={`${secondaryButton} self-start`}
        >
          <LogOut className="h-4 w-4" />
          {isLoggingOut ? 'Logging out...' : 'Log out'}
        </button>
      </div>
    </div>
  );
}
