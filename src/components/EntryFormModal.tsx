import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CURATED_COVERS } from '../data/curatedCovers';
import {
  AccentHue,
  EntryStatus,
  FIELD_LIMITS,
  MediaEntry,
  MediaEntryInput,
  MediaType,
  todayIsoDate,
} from '../types/library';
import { CoverArtwork } from './CoverArtwork';

interface EntryFormModalProps {
  isOpen: boolean;
  editingEntry: MediaEntry | null;
  defaultMediaType: MediaType;
  onClose: () => void;
  onSubmit: (input: MediaEntryInput, existingId?: string) => Promise<void>;
}

const GAME_PLATFORMS = ['PC', 'PS5', 'Xbox Series X', 'Nintendo Switch', 'Steam Deck'];
const BOOK_FORMATS = ['Hardcover', 'Paperback', 'Kindle', 'Audiobook', 'E-Book'];
const ACCENT_HUES: { id: AccentHue; label: string; swatch: string }[] = [
  { id: 'cobalt', label: 'Cobalt', swatch: 'bg-[#1D4ED8]' },
  { id: 'emerald', label: 'Forest', swatch: 'bg-[#047857]' },
  { id: 'amber', label: 'Ochre', swatch: 'bg-[#B45309]' },
  { id: 'crimson', label: 'Crimson', swatch: 'bg-[#B91C1C]' },
  { id: 'indigo', label: 'Indigo', swatch: 'bg-[#4338CA]' },
  { id: 'slate', label: 'Slate', swatch: 'bg-[#334155]' },
];

function buildInitialState(
  editingEntry: MediaEntry | null,
  defaultMediaType: MediaType,
): MediaEntryInput {
  if (editingEntry) {
    return {
      mediaType: editingEntry.mediaType,
      title: editingEntry.title,
      creator: editingEntry.creator,
      platformOrFormat: editingEntry.platformOrFormat,
      genre: editingEntry.genre,
      status: editingEntry.status,
      rating: editingEntry.rating,
      progressCurrent: editingEntry.progressCurrent,
      progressTotal: editingEntry.progressTotal,
      releaseYear: editingEntry.releaseYear,
      startedAt: editingEntry.startedAt,
      finishedAt: editingEntry.finishedAt,
      coverUrl: editingEntry.coverUrl,
      accentHue: editingEntry.accentHue,
      notes: editingEntry.notes,
      tags: editingEntry.tags,
      favorite: editingEntry.favorite,
    };
  }

  return {
    mediaType: defaultMediaType,
    title: '',
    creator: '',
    platformOrFormat: defaultMediaType === 'game' ? 'PC' : 'Hardcover',
    genre: '',
    status: 'active',
    rating: 0,
    progressCurrent: 0,
    progressTotal: 0,
    releaseYear: new Date().getFullYear(),
    startedAt: todayIsoDate(),
    finishedAt: '',
    coverUrl: '',
    accentHue: 'cobalt',
    notes: '',
    tags: [],
    favorite: false,
  };
}

export function EntryFormModal({
  isOpen,
  editingEntry,
  defaultMediaType,
  onClose,
  onSubmit,
}: EntryFormModalProps) {
  const [form, setForm] = useState<MediaEntryInput>(() =>
    buildInitialState(editingEntry, defaultMediaType),
  );
  const [tagDraft, setTagDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialState(editingEntry, defaultMediaType));
      setTagDraft('');
      setErrorMsg(null);
      setSubmitting(false);
    }
  }, [isOpen, editingEntry, defaultMediaType]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isGame = form.mediaType === 'game';
  const formatPresets = isGame ? GAME_PLATFORMS : BOOK_FORMATS;

  const handleMediaTypeSwitch = (nextType: MediaType) => {
    if (editingEntry) return;
    setForm((prev) => ({
      ...prev,
      mediaType: nextType,
      platformOrFormat: nextType === 'game' ? 'PC' : 'Hardcover',
    }));
  };

  const handleAddTag = () => {
    const clean = tagDraft.trim().slice(0, FIELD_LIMITS.tagMaxLen);
    if (!clean) return;
    if (form.tags.length >= FIELD_LIMITS.tagsMaxCount) return;
    if (!form.tags.includes(clean)) {
      setForm((prev) => ({ ...prev, tags: [...prev.tags, clean] }));
    }
    setTagDraft('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setErrorMsg('Please enter a title.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit(form, editingEntry?.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-modal-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <h2
            id="entry-modal-title"
            className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingEntry ? `Edit ${editingEntry.title}` : 'Log Game or Book'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              {(['game', 'book'] as MediaType[]).map((type) => {
                const active = form.mediaType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={Boolean(editingEntry)}
                    onClick={() => handleMediaTypeSwitch(type)}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {type === 'game' ? 'Video Game' : 'Book'}
                  </button>
                );
              })}
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.favorite}
                onChange={(e) => setForm((prev) => ({ ...prev, favorite: e.target.checked }))}
                className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              <span>Pin as favorite</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
            <div className="sm:col-span-4 space-y-3">
              <CoverArtwork
                title={form.title || (isGame ? 'New Game' : 'New Book')}
                creator={form.creator}
                mediaType={form.mediaType}
                coverUrl={form.coverUrl}
                accentHue={form.accentHue}
                className="w-full aspect-[3/4] rounded-lg border border-slate-200 dark:border-slate-800"
              />
              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Bookplate Color
                </p>
                <div className="flex items-center gap-2">
                  {ACCENT_HUES.map((hue) => (
                    <button
                      key={hue.id}
                      type="button"
                      title={hue.label}
                      aria-label={`Select ${hue.label} cover color`}
                      onClick={() => setForm((prev) => ({ ...prev, accentHue: hue.id }))}
                      className={`w-6 h-6 rounded-full ${hue.swatch} cursor-pointer transition-transform ${
                        form.accentHue === hue.id
                          ? 'ring-2 ring-offset-2 ring-[#1D4ED8] dark:ring-offset-[#111827] scale-110'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="sm:col-span-8 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.titleMax}
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder={isGame ? 'e.g. Baldur’s Gate 3' : 'e.g. The Left Hand of Darkness'}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {isGame ? 'Developer / Studio' : 'Author'}
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.creatorMax}
                    value={form.creator}
                    onChange={(e) => setForm((prev) => ({ ...prev, creator: e.target.value }))}
                    placeholder={isGame ? 'e.g. Larian Studios' : 'e.g. Ursula K. Le Guin'}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Genre
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.genreMax}
                    value={form.genre}
                    onChange={(e) => setForm((prev) => ({ ...prev, genre: e.target.value }))}
                    placeholder={isGame ? 'e.g. RPG' : 'e.g. Science Fiction'}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {isGame ? 'Platform' : 'Format'}
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {formatPresets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, platformOrFormat: preset }))}
                      className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        form.platformOrFormat === preset
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.platformMax}
                  value={form.platformOrFormat}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, platformOrFormat: e.target.value }))
                  }
                  placeholder={isGame ? 'Custom platform' : 'Custom format'}
                  className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as EntryStatus;
                      setForm((prev) => ({
                        ...prev,
                        status: nextStatus,
                        finishedAt:
                          nextStatus === 'completed' && !prev.finishedAt
                            ? todayIsoDate()
                            : prev.finishedAt,
                      }));
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  >
                    <option value="active">{isGame ? 'Playing' : 'Reading'}</option>
                    <option value="completed">Completed</option>
                    <option value="backlog">Backlog</option>
                    <option value="paused">On Hold</option>
                    <option value="dropped">Dropped</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Rating (0–10)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    value={form.rating}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, rating: Number(e.target.value) || 0 }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Release Year
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={2100}
                    value={form.releaseYear || ''}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        releaseYear: Number(e.target.value) || 0,
                      }))
                    }
                    placeholder="2025"
                    className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isGame ? 'Hours Played' : 'Pages Read'}
              </label>
              <input
                type="number"
                min={0}
                max={FIELD_LIMITS.progressMax}
                step={isGame ? 0.5 : 1}
                value={form.progressCurrent}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, progressCurrent: Number(e.target.value) || 0 }))
                }
                className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isGame ? 'Est. Total Hours' : 'Total Pages'}
              </label>
              <input
                type="number"
                min={0}
                max={FIELD_LIMITS.progressMax}
                step={isGame ? 0.5 : 1}
                value={form.progressTotal}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, progressTotal: Number(e.target.value) || 0 }))
                }
                className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Started
              </label>
              <input
                type="date"
                value={form.startedAt}
                onChange={(e) => setForm((prev) => ({ ...prev, startedAt: e.target.value }))}
                className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Finished
              </label>
              <input
                type="date"
                value={form.finishedAt}
                onChange={(e) => setForm((prev) => ({ ...prev, finishedAt: e.target.value }))}
                className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Cover Artwork (optional URL or curated illustration)
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.coverUrlMax}
              value={form.coverUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, coverUrl: e.target.value }))}
              placeholder="Paste image URL or pick a preset below (leave blank for typographic cover)"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
            <div className="flex flex-wrap items-center gap-2">
              {form.coverUrl && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, coverUrl: '' }))}
                  className="px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                >
                  Use Typographic Cover
                </button>
              )}
              {CURATED_COVERS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, coverUrl: preset.url }))}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    form.coverUrl === preset.url
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA]'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Tags ({form.tags.length}/{FIELD_LIMITS.tagsMaxCount})
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={FIELD_LIMITS.tagMaxLen}
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Add a tag and press Enter"
                className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
              <button
                type="button"
                onClick={handleAddTag}
                disabled={form.tags.length >= FIELD_LIMITS.tagsMaxCount}
                className="px-3 py-1.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                Add
              </button>
            </div>
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300 pt-1">
                {form.tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1">
                    <span>#{tag}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          tags: prev.tags.filter((t) => t !== tag),
                        }))
                      }
                      aria-label={`Remove tag ${tag}`}
                      className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Personal Notes & Review
              </label>
              <span className="font-mono-tabular text-xs text-slate-400">
                {form.notes.length}/{FIELD_LIMITS.notesMax}
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={FIELD_LIMITS.notesMax}
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Standout moments, build notes, or favorite passages..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg px-3 py-2"
            >
              {errorMsg}
            </p>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : editingEntry ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
