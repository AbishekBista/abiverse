import { useMemo, useState } from 'react';
import {
  LayoutGrid,
  List,
  LogOut,
  Moon,
  Plus,
  Search,
  Sparkles,
  Star,
  Sun,
} from 'lucide-react';
import {
  EntryStatus,
  formatStatusLabel,
  MediaEntry,
  MediaType,
  UserProfile,
} from '../types/library';
import { CoverArtwork } from './CoverArtwork';

interface LibraryWorkspaceProps {
  entries: MediaEntry[];
  loading: boolean;
  mediaFilter: 'all' | MediaType;
  profile: UserProfile | null;
  userEmail: string | null;
  isDark: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
  onOpenNewModal: (defaultType: MediaType) => void;
  onSelectEntry: (entry: MediaEntry) => void;
  onToggleFavorite: (entry: MediaEntry) => Promise<void>;
  onImportStarter: () => Promise<void>;
}

type SortKey = 'updated' | 'title' | 'rating' | 'progress';

const STATUS_TABS: { id: 'all' | EntryStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'backlog', label: 'Backlog' },
  { id: 'paused', label: 'On Hold' },
  { id: 'dropped', label: 'Dropped' },
];

export function LibraryWorkspace({
  entries,
  loading,
  mediaFilter,
  profile,
  userEmail,
  isDark,
  onToggleTheme,
  onSignOut,
  onOpenNewModal,
  onSelectEntry,
  onToggleFavorite,
  onImportStarter,
}: LibraryWorkspaceProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | EntryStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('updated');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [seeding, setSeeding] = useState(false);

  const scopedByMedia = useMemo(() => {
    if (mediaFilter === 'all') return entries;
    return entries.filter((e) => e.mediaType === mediaFilter);
  }, [entries, mediaFilter]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = scopedByMedia.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.creator.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q) ||
        item.platformOrFormat.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'progress') {
        const aPct = a.progressTotal > 0 ? a.progressCurrent / a.progressTotal : 0;
        const bPct = b.progressTotal > 0 ? b.progressCurrent / b.progressTotal : 0;
        return bPct - aPct;
      }
      const aTime = a.updatedAt ? a.updatedAt.getTime() : 0;
      const bTime = b.updatedAt ? b.updatedAt.getTime() : 0;
      return bTime - aTime;
    });

    return list;
  }, [scopedByMedia, statusFilter, searchQuery, sortBy]);

  const stats = useMemo(() => {
    const activeCount = scopedByMedia.filter((e) => e.status === 'active').length;
    const completedCount = scopedByMedia.filter((e) => e.status === 'completed').length;
    const totalHours = scopedByMedia
      .filter((e) => e.mediaType === 'game')
      .reduce((acc, g) => acc + g.progressCurrent, 0);
    const totalPages = scopedByMedia
      .filter((e) => e.mediaType === 'book')
      .reduce((acc, b) => acc + b.progressCurrent, 0);
    return { activeCount, completedCount, totalHours, totalPages };
  }, [scopedByMedia]);

  const headingTitle =
    mediaFilter === 'game'
      ? 'Games Archive'
      : mediaFilter === 'book'
        ? 'Reading Shelf'
        : 'Library';

  const handleSeedClick = async () => {
    setSeeding(true);
    try {
      await onImportStarter();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <section className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            {profile?.displayName || userEmail || 'Personal Catalog'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-100">
            {headingTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!profile?.starterSeeded && entries.length === 0 && !loading && (
            <button
              type="button"
              onClick={() => void handleSeedClick()}
              disabled={seeding}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>{seeding ? 'Importing...' : 'Load Starter Shelf'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-2 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Currently Active</p>
          <p className="font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {stats.activeCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Completed</p>
          <p className="font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {stats.completedCount}
          </p>
        </div>
        {mediaFilter !== 'book' && (
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Hours Played</p>
            <p className="font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {Math.round(stats.totalHours * 10) / 10}
            </p>
          </div>
        )}
        {mediaFilter !== 'game' && (
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Pages Read</p>
            <p className="font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {Math.round(stats.totalPages).toLocaleString()}
            </p>
          </div>
        )}
        {mediaFilter !== 'all' && (
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Total Logged</p>
            <p className="font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {scopedByMedia.length}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800"
          role="tablist"
          aria-label="Filter by status"
        >
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, creators, tags..."
              aria-label="Search library"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Sort entries"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] cursor-pointer"
          >
            <option value="updated">Recently Updated</option>
            <option value="rating">Highest Rated</option>
            <option value="progress">Most Progress</option>
            <option value="title">Title A–Z</option>
          </select>

          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Table list view"
              aria-pressed={viewMode === 'list'}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-[3/4] rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-4 w-3/4 rounded bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-3 w-1/2 rounded bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
            </div>
          ))}
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center max-w-xl mx-auto my-8">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
            {scopedByMedia.length === 0
              ? `Your ${mediaFilter === 'book' ? 'reading shelf' : mediaFilter === 'game' ? 'games archive' : 'library'} is empty`
              : 'No titles match this filter'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
            {scopedByMedia.length === 0
              ? 'Log a game you are playing or a book on your nightstand, or load a curated 6-title starter shelf to explore.'
              : 'Try clearing your search query or switching to a different status tab.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenNewModal(mediaFilter === 'book' ? 'book' : 'game')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Log First Entry</span>
            </button>
            {scopedByMedia.length === 0 && !profile?.starterSeeded && (
              <button
                type="button"
                onClick={() => void handleSeedClick()}
                disabled={seeding}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
              >
                {seeding ? 'Importing...' : 'Load Starter Shelf'}
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filteredEntries.map((item) => {
            const isGame = item.mediaType === 'game';
            const unit = isGame ? 'hrs' : 'pgs';
            const pct =
              item.progressTotal > 0
                ? Math.min(100, Math.round((item.progressCurrent / item.progressTotal) * 100))
                : null;

            return (
              <article
                key={item.id}
                className="group bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => onSelectEntry(item)}
                    className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    <CoverArtwork
                      title={item.title}
                      creator={item.creator}
                      mediaType={item.mediaType}
                      coverUrl={item.coverUrl}
                      accentHue={item.accentHue}
                      className="w-full aspect-[3/4]"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onToggleFavorite(item)}
                    aria-label={item.favorite ? `Unpin ${item.title}` : `Pin ${item.title} as favorite`}
                    className={`absolute top-2.5 right-2.5 p-2 rounded-lg backdrop-blur-sm transition-colors cursor-pointer ${
                      item.favorite
                        ? 'bg-slate-950/75 text-amber-400'
                        : 'bg-slate-950/45 text-white/80 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-white'
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${item.favorite ? 'fill-current' : ''}`}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectEntry(item)}
                  className="p-4 flex-1 flex flex-col justify-between text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mb-1">
                      <span>{isGame ? 'Game' : 'Book'}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatStatusLabel(item.status, item.mediaType)}</span>
                    </p>
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-1">
                      {item.title}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                      {[item.creator, item.platformOrFormat].filter(Boolean).join(' · ') || '—'}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
                        {item.progressCurrent}
                        {item.progressTotal > 0 ? ` / ${item.progressTotal}` : ''} {unit}
                      </span>
                      <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                        {item.rating > 0 ? `${item.rating.toFixed(1)}/10` : '—'}
                      </span>
                    </div>
                    {pct !== null && (
                      <div className="h-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Platform / Format</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Progress</th>
                <th className="py-3 px-4 text-right">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {filteredEntries.map((item) => {
                const isGame = item.mediaType === 'game';
                const unit = isGame ? 'hrs' : 'pgs';
                return (
                  <tr
                    key={item.id}
                    onClick={() => onSelectEntry(item)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {item.title}
                      </div>
                      {item.creator && (
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {item.creator}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {isGame ? 'Game' : 'Book'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {item.platformOrFormat || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatStatusLabel(item.status, item.mediaType)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {item.progressCurrent}
                      {item.progressTotal > 0 ? ` / ${item.progressTotal}` : ''} {unit}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {item.rating > 0 ? item.rating.toFixed(1) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
