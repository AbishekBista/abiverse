import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { EntryDetailDrawer } from './components/EntryDetailDrawer';
import { EntryFormModal } from './components/EntryFormModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InsightsView } from './components/InsightsView';
import { LandingShowcase } from './components/LandingShowcase';
import { LibraryWorkspace } from './components/LibraryWorkspace';
import { NavSection, TopBar } from './components/TopBar';
import { auth, googleProvider } from './lib/firebase';
import {
  createEntry,
  deleteEntry,
  ensureUserProfile,
  importStarterShelf,
  subscribeUserEntries,
  toggleEntryFavorite,
  updateEntry,
  updateUserGoals,
} from './services/libraryService';
import { MediaEntry, MediaEntryInput, MediaType, UserProfile } from './types/library';

function ShelfmarkApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [entries, setEntries] = useState<MediaEntry[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('all');
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<MediaEntry | null>(null);
  const [defaultModalMediaType, setDefaultModalMediaType] = useState<MediaType>('game');
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = window.localStorage.getItem('shelfmark_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      window.localStorage.setItem('shelfmark_theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('shelfmark_theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setEntries([]);
        setSelectedEntryId(null);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setEntriesLoading(true);

    ensureUserProfile(user)
      .then((loadedProfile) => {
        if (active) setProfile(loadedProfile);
      })
      .catch((err) => {
        if (active) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    const unsubscribe = subscribeUserEntries(
      user.uid,
      (nextEntries) => {
        if (active) {
          setEntries(nextEntries);
          setEntriesLoading(false);
        }
      },
      (err) => {
        if (active) {
          setEntriesLoading(false);
          setAsyncError(err);
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [authReady, user?.uid]);

  if (asyncError) {
    throw asyncError;
  }

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedEntryId) ?? null,
    [entries, selectedEntryId],
  );

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Sign-in could not be completed. Please try again.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveSection('all');
  };

  const handleOpenNewModal = (defaultType: MediaType) => {
    setEditingEntry(null);
    setDefaultModalMediaType(defaultType);
    setFormModalOpen(true);
  };

  const handleSaveEntry = async (input: MediaEntryInput, existingId?: string) => {
    if (!user) return;
    if (existingId) {
      await updateEntry(existingId, input);
    } else {
      await createEntry(user.uid, input);
    }
  };

  const handleToggleFavorite = async (entry: MediaEntry) => {
    await toggleEntryFavorite(entry.id, entry.favorite);
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!user) return;
    await deleteEntry(entryId, user.uid);
    if (selectedEntryId === entryId) {
      setSelectedEntryId(null);
    }
  };

  const handleUpdateGoals = async (
    displayName: string,
    yearlyGameGoal: number,
    yearlyBookGoal: number,
  ) => {
    if (!user) return;
    await updateUserGoals(user.uid, displayName, yearlyGameGoal, yearlyBookGoal);
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            displayName: displayName.trim() || prev.displayName,
            yearlyGameGoal,
            yearlyBookGoal,
          }
        : prev,
    );
  };

  const handleImportStarter = async () => {
    if (!user) return;
    await importStarterShelf(user.uid);
    setProfile((prev) => (prev ? { ...prev, starterSeeded: true } : prev));
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B0F17] flex items-center justify-center">
        <p className="font-display text-lg text-slate-500 dark:text-slate-400">
          Loading Shelfmark...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B0F17] text-[#111827] dark:text-[#F8FAFC] flex flex-col">
      <TopBar
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          if (!user && sec !== 'all') {
            void handleSignIn();
          }
        }}
        isSignedIn={Boolean(user)}
        onPrimaryAction={() => {
          if (user) {
            handleOpenNewModal(activeSection === 'book' ? 'book' : 'game');
          } else {
            void handleSignIn();
          }
        }}
      />

      {!user ? (
        <LandingShowcase
          onSignIn={() => void handleSignIn()}
          signingIn={signingIn}
          authError={authError}
        />
      ) : (
        <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-8 py-8 lg:py-10">
          {activeSection === 'insights' ? (
            <InsightsView
              entries={entries}
              profile={profile}
              onUpdateGoals={handleUpdateGoals}
              onSelectEntry={(entry) => setSelectedEntryId(entry.id)}
            />
          ) : (
            <LibraryWorkspace
              entries={entries}
              loading={entriesLoading}
              mediaFilter={activeSection}
              profile={profile}
              userEmail={user.email}
              isDark={isDark}
              onToggleTheme={() => setIsDark((d) => !d)}
              onSignOut={() => void handleSignOut()}
              onOpenNewModal={handleOpenNewModal}
              onSelectEntry={(entry) => setSelectedEntryId(entry.id)}
              onToggleFavorite={handleToggleFavorite}
              onImportStarter={handleImportStarter}
            />
          )}
        </main>
      )}

      <EntryFormModal
        isOpen={formModalOpen}
        editingEntry={editingEntry}
        defaultMediaType={defaultModalMediaType}
        onClose={() => {
          setFormModalOpen(false);
          setEditingEntry(null);
        }}
        onSubmit={handleSaveEntry}
      />

      {user && (
        <EntryDetailDrawer
          entry={selectedEntry}
          userId={user.uid}
          onClose={() => setSelectedEntryId(null)}
          onEdit={(entry) => {
            setEditingEntry(entry);
            setDefaultModalMediaType(entry.mediaType);
            setFormModalOpen(true);
          }}
          onDelete={handleDeleteEntry}
          onToggleFavorite={handleToggleFavorite}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ShelfmarkApp />
    </ErrorBoundary>
  );
}
