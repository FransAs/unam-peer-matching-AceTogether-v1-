'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { getDoc, doc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { searchGroupsByModule, subscribeToGroupsByModule, joinGroup, StudyGroup } from '../../../lib/StudyGroups';

export default function StudyGroupsPage() {
  const { currentUser, loading } = useAuth();
  const router = useRouter();
  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [selectedModule, setSelectedModule] = useState<string>('');
  const [userFaculty, setUserFaculty] = useState<string>('');

  // Redirect if not logged in
  useEffect(() => {
    if (!loading && !currentUser) router.push('/');
  }, [currentUser, loading, router]);

  // Load user's faculty from Firestore
  useEffect(() => {
    const fetchUser = async () => {
      if (!currentUser) return;
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        const data = userDoc.data() as any;
        setUserFaculty(data.faculty || '');
      }
    };
    fetchUser();
  }, [currentUser]);

  // Subscribe to groups (filtered by module + faculty)
  useEffect(() => {
    if (!selectedModule || !userFaculty) return;
    const unsub = searchGroupsByModule(selectedModule, userFaculty, (gs: StudyGroup[]) => setGroups(gs));
    return () => unsub();
  }, [selectedModule, userFaculty]);

  const handleJoin = async (group: StudyGroup) => {
    if (!currentUser) return;
    if (group.faculty !== userFaculty) {
      alert('You can only join groups from your own faculty.');
      return;
    }
    await joinGroup(group.id, currentUser.uid);
    router.push(`/group/${group.id}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto bg-white rounded-lg border shadow p-6">
        <h1 className="text-xl font-semibold mb-4">Find Study Groups</h1>

        <div className="mb-6">
          <label className="block text-sm mb-1 text-gray-700">Select Module</label>
          <input
            type="text"
            placeholder="Enter module code (e.g. CSC302)"
            value={selectedModule}
            onChange={(e) => setSelectedModule(e.target.value)}
            className="border rounded px-3 py-2 w-full"
          />
        </div>

        {groups.length === 0 ? (
          <p className="text-gray-500">No groups found for this module.</p>
        ) : (
          <ul className="space-y-3">
            {groups.map((g) => (
              <li key={g.id} className="border rounded p-3 flex justify-between items-center">
                <div>
                  <h2 className="font-medium">{g.name}</h2>
                  <p className="text-sm text-gray-500">
                    Module: {g.moduleCode} | Faculty: {g.faculty}
                  </p>
                </div>
                <button
                  onClick={() => handleJoin(g)}
                  className="px-4 py-2 bg-red-600 text-white rounded"
                >
                  Join
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
