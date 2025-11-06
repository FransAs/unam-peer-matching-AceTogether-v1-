'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { subscribeToGroupsByModule, joinGroup, StudyGroup, getGroupsByModuleOnce } from '../../../../lib/StudyGroups';
import { useRouter } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../../lib/firebase';

export default function StudyGroupsPage() {
  const { currentUser, loading } = useAuth();
  const [modules, setModules] = useState<string[]>([]);
  const [selectedModule, setSelectedModule] = useState<string>('');
  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const router = useRouter();

  // Redirect if not authenticated
  useEffect(() => {
    if (!loading && !currentUser) router.push('/');
  }, [currentUser, loading, router]);

  // Load user's modules from users collection (assumes field `modules: string[]`)
  useEffect(() => {
    const init = async () => {
      if (!currentUser) return;
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        const data = userDoc.data() as any;
        const userModules: string[] = data.modules || [];
        setModules(userModules);
        if (userModules.length > 0) setSelectedModule(userModules[0]);
      }
    };
    init();
  }, [currentUser]);

  // Subscribe to groups for the selected module in real-time
  useEffect(() => {
    if (!selectedModule) {
      setGroups([]);
      return;
    }
    setLoadingGroups(true);
    const unsub = subscribeToGroupsByModule(selectedModule, (gs) => {
      setGroups(gs);
      setLoadingGroups(false);
    });
    return () => unsub();
  }, [selectedModule]);

  // Fallback: if user has no modules show all groups (optional)
  useEffect(() => {
    if (!currentUser) return;
    if (modules.length === 0) {
      // Optionally fetch all groups or show message; here we'll leave list empty
      setGroups([]);
    }
  }, [modules, currentUser]);

  const handleJoin = async (group: StudyGroup) => {
    if (!currentUser) return;
    // If user already member, redirect straight into chat
    if (group.members?.includes(currentUser.uid)) {
      router.push(`/group/${group.id}`);
      return;
    }
    await joinGroup(group.id, currentUser.uid);
    router.push(`/group/${group.id}`);
  };

  return (
    <div className="min-h-screen py-6 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column - header */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white p-4 rounded-lg shadow border">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Find Study Groups</h2>
                <button
                  onClick={() => router.push('/study-groups/create')}
                  className="px-4 py-2 bg-red-600 text-white rounded shadow-sm hover:bg-red-700"
                >
                  Create Study Group
                </button>
              </div>

              <div className="mb-4">
                <label className="text-sm text-gray-600">Select Module</label>
                <div className="mt-2">
                  <select
                    value={selectedModule}
                    onChange={(e) => setSelectedModule(e.target.value)}
                    className="w-full md:w-1/2 border rounded px-3 py-2"
                  >
                    {modules.length === 0 && <option value="">-- No modules found --</option>}
                    {modules.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <h3 className="text-sm text-gray-500 mb-2">Groups for {selectedModule || 'selected module'}</h3>
                {loadingGroups && <div className="text-sm text-gray-500">Loading groups...</div>}
                {!loadingGroups && groups.length === 0 && (
                  <div className="p-4 bg-gray-50 border rounded text-gray-600">No groups available for this module yet.</div>
                )}

                <div className="space-y-3 mt-3">
                  {groups.map((g) => (
                    <div key={g.id} className="bg-white border rounded p-3 shadow-sm flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-gray-900">{g.name}</div>
                        <div className="text-sm text-gray-500 mt-1">Module: {g.moduleCode}</div>
                        <div className="text-xs text-gray-400 mt-1">Members: {g.members?.length || 0}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        {g.members?.includes(currentUser?.uid || '') ? (
                          <button
                            onClick={() => router.push(`/group/${g.id}`)}
                            className="px-4 py-2 bg-gray-100 border rounded text-gray-700"
                          >
                            Enter Group
                          </button>
                        ) : (
                          <button
                            onClick={() => handleJoin(g)}
                            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                          >
                            Join
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right column - quick actions / summary */}
          <aside className="space-y-4">
            <div className="bg-white p-4 rounded-lg shadow border">
              <h4 className="font-semibold">Quick Actions</h4>
              <div className="mt-3 space-y-2">
                <button onClick={() => router.push('/study-groups/create')} className="w-full text-left p-3 bg-red-50 border rounded text-red-700">
                  + Create Study Group
                </button>
                <button onClick={() => router.push('/messages')} className="w-full text-left p-3 bg-white border rounded text-gray-700">
                  Start Chat
                </button>
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg shadow border">
              <h5 className="font-semibold text-sm text-gray-700">Your Modules</h5>
              <div className="mt-3 space-y-2">
                {modules.length === 0 && <div className="text-sm text-gray-500">No modules found in your profile.</div>}
                {modules.map((m) => (
                  <div key={m} className="text-sm bg-gray-50 border px-3 py-2 rounded">{m}</div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
