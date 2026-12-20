import React, { useEffect, useState } from 'react';
import { clampNumber, FIELD_LIMITS, MediaEntry, UserProfile } from '../types/library';
import { CoverArtwork } from './CoverArtwork';

interface InsightsViewProps {
  entries: MediaEntry[];
  profile: UserProfile | null;
  onUpdateGoals: (
    displayName: string,
    yearlyGameGoal: number,
    yearlyBookGoal: number,
  ) => Promise<void>;
  onSelectEntry: (entry: MediaEntry) => void;
}

export function InsightsView({
  entries,
  profile,
  onUpdateGoals,
  onSelectEntry,
}: InsightsViewProps) {
  const currentYear = new Date().getFullYear();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? 'Reader & Player');
  const [gameGoal, setGameGoal] = useState(profile?.yearlyGameGoal ?? 12);
  const [bookGoal, setBookGoal] = useState(profile?.yearlyBookGoal ?? 24);
  const [savingGoals, setSavingGoals] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setGameGoal(profile.yearlyGameGoal);
      setBookGoal(profile.yearlyBookGoal);
    }
  }, [profile]);

  const games = entries.filter((e) => e.mediaType === 'game');
  const books = entries.filter((e) => e.mediaType === 'book');

  const gamesCompletedThisYear = games.filter(
    (e) =>
      e.status === 'completed' &&
      (!e.finishedAt || e.finishedAt.startsWith(String(currentYear))),
  ).length;

  const booksCompletedThisYear = books.filter(
    (e) =>
      e.status === 'completed' &&
      (!e.finishedAt || e.finishedAt.startsWith(String(currentYear))),
  ).length;

  const totalHours = games.reduce((sum, g) => sum + g.progressCurrent, 0);
  const totalPages = books.reduce((sum, b) => sum + b.progressCurrent, 0);

  const ratedEntries = entries.filter((e) => e.rating > 0);
  const avgRating =
    ratedEntries.length > 0
      ? ratedEntries.reduce((sum, e) => sum + e.rating, 0) / ratedEntries.length
      : 0;

  const favorites = entries.filter((e) => e.favorite);

  const statusCounts = {
    active: entries.filter((e) => e.status === 'active').length,
    completed: entries.filter((e) => e.status === 'completed').length,
    backlog: entries.filter((e) => e.status === 'backlog').length,
    paused: entries.filter((e) => e.status === 'paused').length,
    dropped: entries.filter((e) => e.status === 'dropped').length,
  };

  const genreMap = new Map<string, number>();
  entries.forEach((e) => {
    const g = e.genre.trim();
    if (g) genreMap.set(g, (genreMap.get(g) ?? 0) + 1);
  });
  const topGenres = Array.from(genreMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const handleGoalsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGoals(true);
    setSavedFeedback(false);
    try {
      await onUpdateGoals(
        displayName,
        clampNumber(gameGoal, 0, FIELD_LIMITS.goalMax),
        clampNumber(bookGoal, 0, FIELD_LIMITS.goalMax),
      );
      setSavedFeedback(true);
      window.setTimeout(() => setSavedFeedback(false), 2500);
    } finally {
      setSavingGoals(false);
    }
  };

  const gameGoalPct =
    gameGoal > 0 ? Math.min(100, Math.round((gamesCompletedThisYear / gameGoal) * 100)) : 0;
  const bookGoalPct =
    bookGoal > 0 ? Math.min(100, Math.round((booksCompletedThisYear / bookGoal) * 100)) : 0;

  return (
    <section className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] mb-1">
            {currentYear} Ledger
          </p>
          <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Play & Reading Insights
          </h1>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 font-mono-tabular">
          {entries.length} total entries · {ratedEntries.length} rated
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
              {currentYear} Annual Targets
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Track completed games and books against your personal goals for the year.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Games Finished
                </span>
                <span className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {gamesCompletedThisYear} / {gameGoal}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-300"
                  style={{ width: `${gameGoalPct}%` }}
                />
              </div>
              <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {gameGoalPct}% of target · {Math.round(totalHours * 10) / 10} total hours logged
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Books Read
                </span>
                <span className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {booksCompletedThisYear} / {bookGoal}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
                  style={{ width: `${bookGoalPct}%` }}
                />
              </div>
              <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {bookGoalPct}% of target · {Math.round(totalPages).toLocaleString()} pages read
              </p>
            </div>
          </div>

          <form
            onSubmit={handleGoalsSubmit}
            className="pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Display Name
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.displayNameMax}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Game Goal
              </label>
              <input
                type="number"
                min={0}
                max={FIELD_LIMITS.goalMax}
                value={gameGoal}
                onChange={(e) => setGameGoal(Number(e.target.value) || 0)}
                className="w-full px-3 py-1.5 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Book Goal
              </label>
              <input
                type="number"
                min={0}
                max={FIELD_LIMITS.goalMax}
                value={bookGoal}
                onChange={(e) => setBookGoal(Number(e.target.value) || 0)}
                className="w-full px-3 py-1.5 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={savingGoals}
                className="w-full px-3 py-1.5 text-sm font-medium rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {savingGoals ? 'Saving...' : savedFeedback ? 'Saved' : 'Update'}
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
              Catalog Breakdown
            </h2>
            <span className="font-mono-tabular text-sm text-slate-500 dark:text-slate-400">
              Avg {avgRating > 0 ? avgRating.toFixed(1) : '—'} / 10
            </span>
          </div>

          <div className="space-y-3">
            {[
              { label: 'Currently Playing / Reading', count: statusCounts.active },
              { label: 'Completed', count: statusCounts.completed },
              { label: 'Backlog', count: statusCounts.backlog },
              { label: 'On Hold', count: statusCounts.paused },
              { label: 'Dropped', count: statusCounts.dropped },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between text-sm py-1 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0"
              >
                <span className="text-slate-600 dark:text-slate-300">{row.label}</span>
                <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                  {row.count}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
              Frequent Genres
            </h3>
            {topGenres.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Add genres to your entries to see your shelf distribution.
              </p>
            ) : (
              <div className="space-y-2">
                {topGenres.map(([genre, count]) => (
                  <div key={genre} className="flex items-center justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-300 truncate pr-4">
                      {genre}
                    </span>
                    <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                      {count} {count === 1 ? 'title' : 'titles'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            Pinned Favorites
          </h2>
          <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
            {favorites.length} {favorites.length === 1 ? 'title' : 'titles'}
          </span>
        </div>

        {favorites.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-6 border-t border-slate-200 dark:border-slate-800">
            No favorites pinned yet. Open any game or book to pin it here.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
            {favorites.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectEntry(item)}
                className="group text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-lg"
              >
                <CoverArtwork
                  title={item.title}
                  creator={item.creator}
                  mediaType={item.mediaType}
                  coverUrl={item.coverUrl}
                  accentHue={item.accentHue}
                  className="w-full aspect-[3/4] rounded-lg border border-slate-200 dark:border-slate-800 mb-2.5"
                />
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {item.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {item.creator || (item.mediaType === 'game' ? 'Game' : 'Book')}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
