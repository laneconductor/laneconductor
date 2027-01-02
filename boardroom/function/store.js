// Where My projects lies: one Firestore document for each account, under its GitHub number. Browsers cannot read the
// database (firestore.rules); only the function does.

import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

export function firestoreStore(databaseId) {
  const record = (id) => getFirestore(getApps()[0] ?? initializeApp(), databaseId).collection('projects').doc(String(id));
  return {
    read: async (id) => (await record(id).get()).get('names') ?? [],
    // An empty list leaves no record behind.
    write: async (id, names) => { await (names.length > 0 ? record(id).set({ names }) : record(id).delete()); },
  };
}
