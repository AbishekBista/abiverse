import React, { useEffect, useState } from 'react';
import { Pencil, Star, Trash2, X } from 'lucide-react';
import {
  deleteSessionLog,
  fetchEntryLogs,
  logProgressSession,
} from '../services/libraryService';
import {
  FIELD_LIMITS,
  formatStatusLabel,
  MediaEntry,
  SessionLog,
  todayIsoDate,
} from '../types/library';
import { CoverArtwork } from './CoverArtwork';

interface EntryDetailDrawerProps {
  entry: MediaEntry | null;
  userId: string;
  onClose: () => void;
  onEdit: (entry: MediaEntry) => void;
  onDelete: (entryId: string) => Promise<void>;
  onToggleFavorite: (entry: MediaEntry) => Promise<void>;
}

export function EntryDetailDrawer({
  entry,
  userId,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite,
}: EntryDetailDrawerProps) {
  const [logs, setLogs] = useState<SessionLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [sessionDelta, setSessionDelta] = useState<number>(1);
  const [sessionNote, setSessionNote] = useState('');
  const [sessionDate, setSessionDate] = useState(todayIsoDate());
  const [markCompleted, setMarkCompleted] = useState(false);
  const [savingLog, setSavingLog] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!entry) return;
    setConfirmDelete(false);
    setErrorMsg(null);
    setSessionNote('');
    setSessionDelta(entry.mediaType === 'game' ? 2 : 30);
    setSessionDate(todayIsoDate());
    setMarkCompleted(false);

    let active = true;
    setLogsLoading(true);
    fetchEntryLogs(entry.id, userId)
      .then((loaded) => {
        if (active) setLogs(loaded);
      })
      .catch((err) => {
        if (active) setErrorMsg(err instanceof Error ? err.message : 'Unable to load logs.');
      })
      .finally(() => {
        if (active) setLogsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [entry?.id, userId]);

  useEffect(() => {
    if (!entry) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [entry, onClose]);

  if (!entry) return null;

  const isGame = entry.mediaType === 'game';
  const unitLabel = isGame ? 'hrs' : 'pages';
  const pct =
    entry.progressTotal > 0
      ? Math.min(100, Math.round((entry.progressCurrent / entry.progressTotal) * 100))
      : null;

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionNote.trim()) {
      setErrorMsg('Please write a brief session note.');
      return;
    }
    setSavingLog(true);
    setErrorMsg(null);
    try {
      await logProgressSession(
        userId,
        entry,
        sessionDelta,
        sessionNote,
        sessionDate,
        markCompleted,
      );
      setSessionNote('');
      setMarkCompleted(false);
      const refreshed = await fetchEntryLogs(entry.id, userId);
      setLogs(refreshed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to log session.');
    } finally {
      setSavingLog(false);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    try {
      await deleteSessionLog(entry.id, logId);
      setLogs((prev) => prev.filter((item) => item.id !== logId));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete log.');
    }
  };

  const handleDeleteEntry = async () => {
    setDeleting(true);
    try {
      await onDelete(entry.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete entry.');
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-entry-title"
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto flex flex-col">
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-sm px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void onToggleFavorite(entry)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                entry.favorite
                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${entry.favorite ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{entry.favorite ? 'Favorited' : 'Favorite'}</span>
            </button>
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-8 flex-1">
          <div className="flex gap-5 items-start">
            <CoverArtwork
              title={entry.title}
              creator={entry.creator}
              mediaType={entry.mediaType}
              coverUrl={entry.coverUrl}
              accentHue={entry.accentHue}
              className="w-28 sm:w-32 shrink-0 aspect-[3/4] rounded-lg border border-slate-200 dark:border-slate-800"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] mb-1">
                {isGame ? 'Video Game' : 'Book'} · {formatStatusLabel(entry.status, entry.mediaType)}
              </p>
              <h2
                id="drawer-entry-title"
                className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100 leading-tight mb-1.5"
              >
                {entry.title}
              </h2>
              {entry.creator && (
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">{entry.creator}</p>
              )}

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                {entry.platformOrFormat && <span>{entry.platformOrFormat}</span>}
                {entry.platformOrFormat && entry.genre && <span aria-hidden="true">·</span>}
                {entry.genre && <span>{entry.genre}</span>}
                {entry.releaseYear > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{entry.releaseYear}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Progress</p>
              <p className="font-mono-tabular text-base font-semibold text-slate-900 dark:text-slate-100">
                {entry.progressCurrent}
                {entry.progressTotal > 0 ? ` / ${entry.progressTotal}` : ''} {unitLabel}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Rating</p>
              <p className="font-mono-tabular text-base font-semibold text-slate-900 dark:text-slate-100">
                {entry.rating > 0 ? `${entry.rating.toFixed(1)} / 10` : 'Unrated'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Dates</p>
              <p className="font-mono-tabular text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {entry.startedAt ? `Start ${entry.startedAt}` : 'Not started'}
                {entry.finishedAt ? `\nEnd ${entry.finishedAt}` : ''}
              </p>
            </div>
          </div>

          {pct !== null && (
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                <span>Completion</span>
                <span className="font-mono-tabular">{pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-200"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}

          {entry.notes && (
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                Notes & Reflections
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {entry.notes}
              </p>
            </div>
          )}

          {entry.tags.length > 0 && (
            <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
              {entry.tags.map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </div>
          )}

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Session Journal
            </h3>

            <form
              onSubmit={handleLogSubmit}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Add {isGame ? 'Hours' : 'Pages'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={FIELD_LIMITS.deltaMax}
                    step={isGame ? 0.5 : 1}
                    value={sessionDelta}
                    onChange={(e) => setSessionDelta(Number(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.sessionNoteMax}
                  value={sessionNote}
                  onChange={(e) => setSessionNote(e.target.value)}
                  placeholder={
                    isGame
                      ? 'e.g. Cleared Leyndell sewers and defeated Mohg'
                      : 'e.g. Read chapters 14–17, great twist on the tide cycle'
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={markCompleted}
                    onChange={(e) => setMarkCompleted(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <span>Mark as Completed</span>
                </label>

                <button
                  type="submit"
                  disabled={savingLog}
                  className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {savingLog ? 'Recording...' : 'Record Session'}
                </button>
              </div>
            </form>

            {errorMsg && (
              <p
                role="alert"
                className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg px-3 py-2"
              >
                {errorMsg}
              </p>
            )}

            {logsLoading ? (
              <div className="space-y-2.5">
                <div className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
                <div className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
              </div>
            ) : logs.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
                No sessions recorded yet. Log your next playthrough or reading sprint above.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {logs.map((log) => (
                  <li key={log.id} className="py-3 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                        <span className="font-mono-tabular">{log.loggedDate}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA]">
                          +{log.deltaAmount} {unitLabel}
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 dark:text-slate-200 break-words">
                        {log.note}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteLog(log.id)}
                      aria-label="Delete session log"
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Remove from Library</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-600 dark:text-slate-300">
                Permanently remove this entry?
              </span>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDeleteEntry()}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Removing...' : 'Confirm Remove'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
