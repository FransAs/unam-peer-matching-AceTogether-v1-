'use client';
import { useEffect, useState } from 'react';
import { createGroup } from '../../../lib/StudyGroups';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

export default function CreateStudyGroupPage() {
  const { currentUser, loading } = useAuth();
  const [name, setName] = useState('');
  const [modules, setModules] = useState<string[]>([]);
  const [moduleCode, setModuleCode] = useState('');
  const [faculty, setFaculty] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (!loading && !currentUser) router.push('/');
  }, [currentUser, loading, router]);

  // Load user’s modules and faculty
  useEffect(() => {
    const init = async () => {
      if (!currentUser) return;
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        const data = userDoc.data() as any;
        const uModules: string[] = data.modules || [];
        const uFaculty: string = data.faculty || '';
        setModules(uModules);
        setFaculty(uFaculty);
        if (uModules[0]) setModuleCode(uModules[0]);
      }
    };
    init();
  }, [currentUser]);

 const handleCreate = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!name.trim() || !moduleCode || !faculty || !currentUser) return;

  const gid = await createGroup({
    name: name.trim(),
    moduleCode,
    faculty,
    createdBy: currentUser.uid,
  });

  router.push(`/group-chat/${gid}`);
};
 

  return (
    <div className="min-h-screen py-6 bg-gray-50">
      <div className="max-w-3xl mx-auto px-4">
        <div className="bg-white p-6 rounded-lg shadow border">
          <h2 className="text-xl font-semibold mb-4">Create Study Group</h2>

          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-700 mb-1">Group Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. OOP Revision Session"
                className="w-full border rounded px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-700 mb-1">Module</label>
              <select
                value={moduleCode}
                onChange={(e) => setModuleCode(e.target.value)}
                className="w-full border rounded px-3 py-2"
              >
                {modules.length === 0 && <option value="">-- No modules found --</option>}
                {modules.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-700 mb-1">Faculty</label>
              <input
                value={faculty}
                disabled
                className="w-full border rounded px-3 py-2 bg-gray-100 cursor-not-allowed"
              />
              <p className="text-xs text-gray-400 mt-1">
                Your faculty is automatically applied to ensure only students from your faculty can join.
              </p>
            </div>

            <div className="flex gap-3">
              <button type="submit" className="px-4 py-2 bg-red-600 text-white rounded">
                Create Group
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="px-4 py-2 border rounded"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
