import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { STARTER_SHELF } from '../data/curatedCovers';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  clampNumber,
  FIELD_LIMITS,
  MediaEntry,
  MediaEntryInput,
  sanitizeDateString,
  sanitizeEntryInput,
  SessionLog,
  todayIsoDate,
  UserProfile,
} from '../types/library';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function mapEntryDoc(id: string, data: Record<string, unknown>): MediaEntry {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    mediaType: data.mediaType === 'book' ? 'book' : 'game',
    title: String(data.title ?? ''),
    creator: String(data.creator ?? ''),
    platformOrFormat: String(data.platformOrFormat ?? ''),
    genre: String(data.genre ?? ''),
    status: (data.status as MediaEntry['status']) ?? 'backlog',
    rating: Number(data.rating ?? 0),
    progressCurrent: Number(data.progressCurrent ?? 0),
    progressTotal: Number(data.progressTotal ?? 0),
    releaseYear: Number(data.releaseYear ?? 0),
    startedAt: String(data.startedAt ?? ''),
    finishedAt: String(data.finishedAt ?? ''),
    coverUrl: String(data.coverUrl ?? ''),
    accentHue: (data.accentHue as MediaEntry['accentHue']) ?? 'cobalt',
    notes: String(data.notes ?? ''),
    tags: Array.isArray(data.tags) ? data.tags.map((t) => String(t)) : [],
    favorite: Boolean(data.favorite),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        ownerId: String(data.ownerId ?? user.uid),
        displayName: String(data.displayName ?? user.displayName ?? 'Reader & Player'),
        yearlyGameGoal: Number(data.yearlyGameGoal ?? 12),
        yearlyBookGoal: Number(data.yearlyBookGoal ?? 24),
        starterSeeded: Boolean(data.starterSeeded),
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
      };
    }

    const displayName = (user.displayName || user.email?.split('@')[0] || 'Reader & Player')
      .trim()
      .slice(0, FIELD_LIMITS.displayNameMax);

    await setDoc(ref, {
      ownerId: user.uid,
      displayName,
      yearlyGameGoal: 12,
      yearlyBookGoal: 24,
      starterSeeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      ownerId: user.uid,
      displayName,
      yearlyGameGoal: 12,
      yearlyBookGoal: 24,
      starterSeeded: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserGoals(
  uid: string,
  displayName: string,
  yearlyGameGoal: number,
  yearlyBookGoal: number,
): Promise<void> {
  const path = `users/${uid}`;
  const cleanName = displayName.trim().slice(0, FIELD_LIMITS.displayNameMax) || 'Reader & Player';
  const cleanGameGoal = Math.round(clampNumber(yearlyGameGoal, 0, FIELD_LIMITS.goalMax));
  const cleanBookGoal = Math.round(clampNumber(yearlyBookGoal, 0, FIELD_LIMITS.goalMax));

  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      yearlyGameGoal: cleanGameGoal,
      yearlyBookGoal: cleanBookGoal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserEntries(
  uid: string,
  onEntries: (entries: MediaEntry[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'entries';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(250));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapEntryDoc(docSnap.id, docSnap.data() as Record<string, unknown>),
      );
      items.sort((a, b) => {
        const aTime = a.updatedAt ? a.updatedAt.getTime() : 0;
        const bTime = b.updatedAt ? b.updatedAt.getTime() : 0;
        return bTime - aTime;
      });
      onEntries(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createEntry(uid: string, input: MediaEntryInput): Promise<string> {
  const sanitized = sanitizeEntryInput(input);
  if (!sanitized.title) {
    throw new Error('Title is required.');
  }
  const newRef = doc(collection(db, 'entries'));
  const path = `entries/${newRef.id}`;

  try {
    await setDoc(newRef, {
      ownerId: uid,
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEntry(entryId: string, input: MediaEntryInput): Promise<void> {
  const sanitized = sanitizeEntryInput(input);
  if (!sanitized.title) {
    throw new Error('Title is required.');
  }
  const path = `entries/${entryId}`;
  const { mediaType: _ignoredImmutableMediaType, ...mutableFields } = sanitized;

  try {
    await updateDoc(doc(db, 'entries', entryId), {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleEntryFavorite(entryId: string, currentFavorite: boolean): Promise<void> {
  const path = `entries/${entryId}`;
  try {
    await updateDoc(doc(db, 'entries', entryId), {
      favorite: !currentFavorite,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateEntryQuickStatus(
  entryId: string,
  status: MediaEntry['status'],
  progressCurrent: number,
  finishedAt: string,
): Promise<void> {
  const path = `entries/${entryId}`;
  try {
    await updateDoc(doc(db, 'entries', entryId), {
      status,
      progressCurrent: Math.round(clampNumber(progressCurrent, 0, FIELD_LIMITS.progressMax) * 10) / 10,
      finishedAt: sanitizeDateString(finishedAt),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logProgressSession(
  uid: string,
  entry: MediaEntry,
  deltaAmount: number,
  note: string,
  loggedDate: string,
  markCompleted: boolean,
): Promise<void> {
  const cleanNote = note.trim().slice(0, FIELD_LIMITS.sessionNoteMax);
  if (!cleanNote) {
    throw new Error('Please add a brief session note.');
  }
  const cleanDelta = Math.round(clampNumber(deltaAmount, 0, FIELD_LIMITS.deltaMax) * 10) / 10;
  const cleanDate = sanitizeDateString(loggedDate) || todayIsoDate();
  const nextProgress = Math.round(
    clampNumber(entry.progressCurrent + cleanDelta, 0, FIELD_LIMITS.progressMax) * 10,
  ) / 10;

  const nextStatus = markCompleted ? 'completed' : entry.status === 'backlog' ? 'active' : entry.status;
  const nextFinishedAt = markCompleted ? entry.finishedAt || cleanDate : entry.finishedAt;

  const entryRef = doc(db, 'entries', entry.id);
  const logRef = doc(collection(db, 'entries', entry.id, 'logs'));
  const path = `entries/${entry.id}/logs/${logRef.id}`;

  try {
    const batch = writeBatch(db);
    batch.set(logRef, {
      ownerId: uid,
      entryId: entry.id,
      note: cleanNote,
      deltaAmount: cleanDelta,
      loggedDate: cleanDate,
      createdAt: serverTimestamp(),
    });
    batch.update(entryRef, {
      progressCurrent: nextProgress,
      status: nextStatus,
      finishedAt: nextFinishedAt,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchEntryLogs(entryId: string, uid: string): Promise<SessionLog[]> {
  const path = `entries/${entryId}/logs`;
  try {
    const q = query(collection(db, 'entries', entryId, 'logs'), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    const logs: SessionLog[] = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(data.ownerId ?? ''),
        entryId: String(data.entryId ?? entryId),
        note: String(data.note ?? ''),
        deltaAmount: Number(data.deltaAmount ?? 0),
        loggedDate: String(data.loggedDate ?? ''),
        createdAt: toDate(data.createdAt),
      };
    });
    logs.sort((a, b) => {
      if (a.loggedDate !== b.loggedDate) return b.loggedDate.localeCompare(a.loggedDate);
      const aTime = a.createdAt ? a.createdAt.getTime() : 0;
      const bTime = b.createdAt ? b.createdAt.getTime() : 0;
      return bTime - aTime;
    });
    return logs;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteSessionLog(entryId: string, logId: string): Promise<void> {
  const path = `entries/${entryId}/logs/${logId}`;
  try {
    await deleteDoc(doc(db, 'entries', entryId, 'logs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteEntry(entryId: string, uid: string): Promise<void> {
  const path = `entries/${entryId}`;
  try {
    const logsSnap = await getDocs(
      query(collection(db, 'entries', entryId, 'logs'), where('ownerId', '==', uid), limit(100)),
    );
    const batch = writeBatch(db);
    logsSnap.docs.forEach((logDoc) => {
      batch.delete(logDoc.ref);
    });
    batch.delete(doc(db, 'entries', entryId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importStarterShelf(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    STARTER_SHELF.forEach((item) => {
      const sanitized = sanitizeEntryInput(item);
      const ref = doc(collection(db, 'entries'));
      batch.set(ref, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    batch.update(doc(db, 'users', uid), {
      starterSeeded: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
