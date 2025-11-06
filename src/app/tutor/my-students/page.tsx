'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../../../lib/firebase';

interface Student {
  uid: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  modules?: Array<{ code: string; name: string }>;
}

export default function TutorMyStudentsPage() {
  const { currentUser, loading } = useAuth();
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);

  useEffect(() => {
    if (!loading && !currentUser) router.push('/');
  }, [currentUser, loading, router]);

  useEffect(() => {
    const load = async () => {
      if (!currentUser) return;
      const accepted = await getDocs(query(collection(db, 'requests'), where('receiverId', '==', currentUser.uid), where('status', '==', 'accepted')));
      const list: Student[] = [];
      for (const d of accepted.docs) {
        const sid = (d.data() as any).senderId as string;
        const u = await getDoc(doc(db, 'users', sid));
        if (u.exists()) list.push({ uid: sid, ...(u.data() as any) });
      }
      setStudents(list);
    };
    load();
  }, [currentUser]);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Students</h1>
          <button onClick={() => router.push('/tutor')} className="text-sm text-gray-600 hover:text-gray-900">Back to Dashboard</button>
        </div>
        {students.length === 0 ? (
          <p className="text-gray-600">No students yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {students.map(s => (
              <div key={s.uid} className="bg-white rounded-lg shadow p-4 border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{s.firstName} {s.lastName}</p>
                    <p className="text-sm text-gray-600">{s.email}</p>
                  </div>
                </div>
                {s.modules?.length ? (
                  <div className="mt-3">
                    <h4 className="text-sm font-medium text-gray-700 mb-1">Modules</h4>
                    <div className="flex flex-wrap gap-1">
                      {s.modules.slice(0, 6).map((m, idx) => (
                        <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">{m.code}</span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}