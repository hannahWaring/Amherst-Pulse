import { useState } from 'react';
import { KeyRound, LogOut, Trash2, UserCircle } from 'lucide-react';
import ChangePasswordModal from './ChangePasswordModal';
import DeleteAccountModal from './DeleteAccountModal';
import { readAuthSession } from '../../api';

const accountFields = [
  { id: 'username', label: 'Username', type: 'text' },
  { id: 'email', label: 'Email', type: 'email' },
];

const secondaryButton =
  'flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#30363d] dark:text-slate-200 dark:hover:bg-white/5';

export default function AccountTab({ onLogout }) {
  const user = readAuthSession()?.user;
  const isLoggedIn = Boolean(readAuthSession()?.access_token);
  const [form, setForm] = useState(() => {
    return {
      email: '',
      username: user?.username ?? '',
    };
  });
  const [isSaved, setIsSaved] = useState(false);
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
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

  const handleFieldChange = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setIsSaved(false);
  };

  const handleSave = (event) => {
    event.preventDefault();
    setIsSaved(true);
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center gap-5">
        {user?.username ? (
          <div aria-label={`${user.username}'s profile`} className="flex h-20 w-20 items-center justify-center rounded-full bg-violet-100 text-3xl font-bold uppercase text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
            {user.username.charAt(0)}
          </div>
        ) : (
          <UserCircle aria-label="User profile" className="h-20 w-20 text-violet-600 dark:text-violet-400" />
        )}
        {!isLoggedIn && (
          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-200">Not logged in</p>
            <a href="/" className="mt-2 inline-flex rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700">Log in</a>
          </div>
        )}
      </div>

      {isLoggedIn && <>
      <form onSubmit={handleSave} className="flex flex-col gap-4">
        {accountFields.map((field) => (
          <label key={field.id} className="block text-sm font-semibold text-[#1f2757] dark:text-slate-100">
            {field.label}
            <input
              type={field.type}
              value={form[field.id]}
              onChange={handleFieldChange(field.id)}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-normal text-slate-700 outline-none focus:border-violet-500 dark:border-[#30363d] dark:bg-[#0d1117] dark:text-slate-100"
            />
          </label>
        ))}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-700"
          >
            Save
          </button>
          {isSaved && <span className="text-sm text-slate-500 dark:text-slate-400">Changes saved</span>}
        </div>
      </form>

      <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-6 dark:border-[#30363d]">
        <button type="button" onClick={() => setIsPasswordOpen(true)} className={secondaryButton}>
          <KeyRound className="h-4 w-4" />
          Change password
        </button>
      {logoutError && (
  <p role="alert" className="text-sm text-red-600">{logoutError}</p>
)}
        <button
  type="button"
  onClick={handleLogout}
  disabled={isLoggingOut}
  className={secondaryButton}
>
  <LogOut className="h-4 w-4" />
  {isLoggingOut ? 'Logging out...' : 'Log out'}
</button>
        <button
          type="button"
          onClick={() => setIsDeleteOpen(true)}
          className="flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-500/10"
        >
          <Trash2 className="h-4 w-4" />
          Delete account
        </button>
      </div>

      {isPasswordOpen && <ChangePasswordModal onClose={() => setIsPasswordOpen(false)} />}
      {isDeleteOpen && <DeleteAccountModal onClose={() => setIsDeleteOpen(false)} />}
      </>}
    </div>
  );
}
