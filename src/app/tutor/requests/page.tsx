'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { collection, doc, getDoc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../../../../lib/firebase';

interface Request {
  id: string;
  senderId: string;
  receiverId: string;
  senderName: string;
  status: string;
  message?: string;
  createdAt: Date;
}

export default function TutorRequestsPage() {
  const { currentUser, loading } = useAuth();
  const router = useRouter();
  const [incomingRequests, setIncomingRequests] = useState<Request[]>([]);

  useEffect(() => {
    if (!loading && !currentUser) router.push('/');
  }, [currentUser, loading, router]);

  const getUserName = async (userId: string) => {
    const u = await getDoc(doc(db, 'users', userId));
    if (u.exists()) { const d = u.data() as any; return `${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Unknown'; }
    return 'Unknown';
  };

  useEffect(() => {
    if (!currentUser) return;
    const q = query(collection(db, 'requests'), where('receiverId', '==', currentUser.uid));
    const unsub = onSnapshot(q, async (snap) => {
      const list = await Promise.all(snap.docs.map(async d => {
        const data: any = d.data();
        const senderName = await getUserName(data.senderId);
        return { id: d.id, ...data, senderName, createdAt: data.createdAt?.toDate() } as Request;
      }));
      setIncomingRequests(list);
    });
    return () => unsub();
  }, [currentUser]);

  const handleRespond = async (requestId: string, status: 'accepted' | 'rejected') => {
    await updateDoc(doc(db, 'requests', requestId), { status });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Requests</h1>
          <button onClick={() => router.push('/tutor')} className="text-sm text-gray-600 hover:text-gray-900">Back to Dashboard</button>
        </div>
        {incomingRequests.length === 0 ? (
          <p className="text-gray-600">No requests yet.</p>
        ) : (
          <div className="space-y-4">
            {incomingRequests.map(r => (
              <div key={r.id} className="bg-white p-4 rounded-lg shadow border">
                <p className="font-medium">{r.senderName}</p>
                <p className="text-sm text-gray-600">{r.message || 'Wants to connect with you'}</p>
                <p className="text-xs text-gray-500 mt-2">Sent: {r.createdAt?.toLocaleDateString?.() || ''}</p>
                {r.status === 'pending' ? (
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => handleRespond(r.id, 'accepted')} className="px-3 py-2 bg-green-600 text-white rounded text-sm hover:bg-green-700">Accept</button>
                    <button onClick={() => handleRespond(r.id, 'rejected')} className="px-3 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700">Decline</button>
                  </div>
                ) : (
                  <span className={`inline-block mt-2 px-2 py-1 rounded text-xs font-medium ${r.status === 'accepted' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>{r.status}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}