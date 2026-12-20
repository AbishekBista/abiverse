export type MediaType = 'game' | 'book';

export type EntryStatus = 'active' | 'completed' | 'backlog' | 'paused' | 'dropped';

export type AccentHue = 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'slate' | 'indigo';

export interface MediaEntry {
  id: string;
  ownerId: string;
  mediaType: MediaType;
  title: string;
  creator: string;
  platformOrFormat: string;
  genre: string;
  status: EntryStatus;
  rating: number;
  progressCurrent: number;
  progressTotal: number;
  releaseYear: number;
  startedAt: string;
  finishedAt: string;
  coverUrl: string;
  accentHue: AccentHue;
  notes: string;
  tags: string[];
  favorite: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface MediaEntryInput {
  mediaType: MediaType;
  title: string;
  creator: string;
  platformOrFormat: string;
  genre: string;
  status: EntryStatus;
  rating: number;
  progressCurrent: number;
  progressTotal: number;
  releaseYear: number;
  startedAt: string;
  finishedAt: string;
  coverUrl: string;
  accentHue: AccentHue;
  notes: string;
  tags: string[];
  favorite: boolean;
}

export interface SessionLog {
  id: string;
  ownerId: string;
  entryId: string;
  note: string;
  deltaAmount: number;
  loggedDate: string;
  createdAt: Date | null;
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  yearlyGameGoal: number;
  yearlyBookGoal: number;
  starterSeeded: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export const FIELD_LIMITS = {
  titleMax: 140,
  creatorMax: 120,
  platformMax: 60,
  genreMax: 60,
  coverUrlMax: 500,
  notesMax: 2000,
  tagsMaxCount: 8,
  tagMaxLen: 32,
  sessionNoteMax: 500,
  displayNameMax: 100,
  progressMax: 100000,
  deltaMax: 5000,
  goalMax: 500,
} as const;

const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function sanitizeDateString(value: string): string {
  const trimmed = value.trim().slice(0, 10);
  return DATE_REGEX.test(trimmed) ? trimmed : '';
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeEntryInput(input: MediaEntryInput): MediaEntryInput {
  const cleanTags = input.tags
    .map((tag) => tag.trim().slice(0, FIELD_LIMITS.tagMaxLen))
    .filter((tag) => tag.length > 0)
    .slice(0, FIELD_LIMITS.tagsMaxCount);

  const rawYear = Math.round(Number(input.releaseYear) || 0);
  const releaseYear = rawYear >= 1950 && rawYear <= 2100 ? rawYear : 0;

  return {
    mediaType: input.mediaType === 'book' ? 'book' : 'game',
    title: input.title.trim().slice(0, FIELD_LIMITS.titleMax),
    creator: input.creator.trim().slice(0, FIELD_LIMITS.creatorMax),
    platformOrFormat: input.platformOrFormat.trim().slice(0, FIELD_LIMITS.platformMax),
    genre: input.genre.trim().slice(0, FIELD_LIMITS.genreMax),
    status: input.status,
    rating: Math.round(clampNumber(Number(input.rating) || 0, 0, 10) * 2) / 2,
    progressCurrent: Math.round(clampNumber(Number(input.progressCurrent) || 0, 0, FIELD_LIMITS.progressMax) * 10) / 10,
    progressTotal: Math.round(clampNumber(Number(input.progressTotal) || 0, 0, FIELD_LIMITS.progressMax) * 10) / 10,
    releaseYear,
    startedAt: sanitizeDateString(input.startedAt),
    finishedAt: sanitizeDateString(input.finishedAt),
    coverUrl: input.coverUrl.trim().slice(0, FIELD_LIMITS.coverUrlMax),
    accentHue: input.accentHue,
    notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
    tags: cleanTags,
    favorite: Boolean(input.favorite),
  };
}

export function formatStatusLabel(status: EntryStatus, mediaType: MediaType): string {
  switch (status) {
    case 'active':
      return mediaType === 'game' ? 'Playing' : 'Reading';
    case 'completed':
      return 'Completed';
    case 'backlog':
      return 'Backlog';
    case 'paused':
      return 'On Hold';
    case 'dropped':
      return 'Dropped';
  }
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
