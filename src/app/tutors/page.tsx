'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { findTutorsByModules, type UserMatch } from '../../../lib/matching';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { sendRequest } from '../../../lib/requests';

export default function TutorsPage() {
  const { currentUser, loading } = useAuth();
  const router = useRouter();

  const [tutors, setTutors] = useState<UserMatch[]>([]);
  const [loadingTutors, setLoadingTutors] = useState(true);
  const [sending, setSending] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!loading && !currentUser) router.push('/');
  }, [currentUser, loading, router]);

  useEffect(() => {
    const load = async () => {
      if (!currentUser) return;
      const me = await getDoc(doc(db, 'users', currentUser.uid));
      if (!me.exists()) return;
      const myModules = ((me.data().modules || []) as Array<{ code: string }>).map(m => m.code);
      const list = await findTutorsByModules(currentUser.uid, myModules, { requireApproved: true });
      setTutors(list);
      setLoadingTutors(false);
    };
    load();
  }, [currentUser]);

  const handleConnect = async (tutor: UserMatch) => {
    if (!currentUser) return;
    setSending(prev => ({ ...prev, [tutor.id]: true }));
    try {
      await sendRequest(currentUser.uid, tutor.id, 'Hi! I would like to connect for tutoring.');
      alert('Request sent');
    } catch (e) {
      console.error(e);
      alert('Failed to send request');
    } finally {
      setSending(prev => ({ ...prev, [tutor.id]: false }));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Find Tutors</h1>
        {loadingTutors ? (
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading tutors...</p>
          </div>
        ) : tutors.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">No tutors found for your modules yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tutors.map(t => (
              <div key={t.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {t.firstName} {t.lastName}
                  </h3>
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full capitalize">
                    Tutor
                  </span>
                </div>
                <div className="space-y-2 mb-4">
                  <p className="text-sm text-gray-600">{t.faculty}</p>
                  <p className="text-sm font-medium text-green-600">{t.matchScore} common module{t.matchScore === 1 ? '' : 's'}</p>
                </div>
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Common Modules:</h4>
                  <div className="flex flex-wrap gap-1">
                    {t.commonModules.map((m) => (
                      <span key={m} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">{m}</span>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => handleConnect(t)}
                  disabled={!!sending[t.id]}
                  className={`w-full bg-red-600 text-white py-2 rounded-md hover:bg-red-700 transition-colors ${sending[t.id] ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {sending[t.id] ? 'Sending...' : 'Send Connection Request'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}