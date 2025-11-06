// lib/studyGroups.ts
import {
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  getDocs,
  serverTimestamp,
  doc,
  updateDoc,
  arrayUnion,
  DocumentData,
  QuerySnapshot,
} from 'firebase/firestore';
import { db } from './firebase';

// ----------------------------
// TYPE DEFINITIONS
// ----------------------------
export type StudyGroup = {
  id: string;
  name: string;
  moduleCode: string;
  faculty: string;
  createdBy: string;
  members?: string[];
  createdAt?: any;
};

// ----------------------------
// CREATE GROUP
// ----------------------------
export async function createGroup({
  name,
  moduleCode,
  faculty,
  createdBy,
}: {
  name: string;
  moduleCode: string;
  faculty: string;
  createdBy: string;
}): Promise<string> {
  const ref = await addDoc(collection(db, 'groups'), {
    name,
    moduleCode,
    faculty,
    createdBy,
    members: [createdBy],
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

// ----------------------------
// FETCH GROUPS BY MODULE (ONCE)
// ----------------------------
export async function getGroupsByModuleOnce(moduleCode: string): Promise<StudyGroup[]> {
  const q = query(collection(db, 'groups'), where('moduleCode', '==', moduleCode));
  const snap = await getDocs(q);
  const groups: StudyGroup[] = [];
  snap.forEach((d) =>
    groups.push({
      id: d.id,
      ...(d.data() as DocumentData),
    } as StudyGroup)
  );
  return groups;
}

// ----------------------------
// SEARCH GROUPS BY MODULE & FACULTY (REAL-TIME)
// ----------------------------
export function searchGroupsByModule(
  moduleCode: string,
  faculty: string,
  callback: (groups: StudyGroup[]) => void
) {
  const q = query(
    collection(db, 'groups'),
    where('moduleCode', '==', moduleCode),
    where('faculty', '==', faculty)
  );
  const unsub = onSnapshot(q, (snap: QuerySnapshot<DocumentData>) => {
    const groups: StudyGroup[] = [];
    snap.forEach((d) =>
      groups.push({
        id: d.id,
        ...(d.data() as DocumentData),
      } as StudyGroup)
    );
    callback(groups);
  });
  return unsub;
}

// ----------------------------
// SUBSCRIBE TO GROUPS BY MODULE (REGARDLESS OF FACULTY)
// ----------------------------
export function subscribeToGroupsByModule(
  moduleCode: string,
  callback: (groups: StudyGroup[]) => void
) {
  const q = query(collection(db, 'groups'), where('moduleCode', '==', moduleCode));
  const unsub = onSnapshot(q, (snap: QuerySnapshot<DocumentData>) => {
    const groups: StudyGroup[] = [];
    snap.forEach((d) =>
      groups.push({
        id: d.id,
        ...(d.data() as DocumentData),
      } as StudyGroup)
    );
    callback(groups);
  });
  return unsub;
}

// ----------------------------
// SUBSCRIBE TO USER'S OWN GROUPS
// ----------------------------
export function subscribeToUserGroups(
  userId: string,
  callback: (groups: StudyGroup[]) => void
) {
  const q = query(collection(db, 'groups'), where('members', 'array-contains', userId));
  const unsub = onSnapshot(q, (snap: QuerySnapshot<DocumentData>) => {
    const groups: StudyGroup[] = [];
    snap.forEach((d) =>
      groups.push({
        id: d.id,
        ...(d.data() as DocumentData),
      } as StudyGroup)
    );
    callback(groups);
  });
  return unsub;
}

// ----------------------------
// JOIN GROUP
// ----------------------------
export async function joinGroup(groupId: string, userId: string): Promise<void> {
  const groupRef = doc(db, 'groups', groupId);
  await updateDoc(groupRef, {
    members: arrayUnion(userId),
  });
}
