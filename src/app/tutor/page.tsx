'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { BookOpen, Handshake, Mail, MessageSquare, Users, User } from 'lucide-react';

export default function TutorDashboard() {
  const { currentUser, loading } = useAuth();
  const router = useRouter();
  const [userData, setUserData] = useState<any>(null);
  const [stats, setStats] = useState({ pending: 0, unread: 0, tutees: 0 });
  const [tuteesByModule, setTuteesByModule] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!loading && !currentUser) router.push('/');
  }, [currentUser, loading, router]);

  useEffect(() => {
    const load = async () => {
      if (!currentUser) return;
      const me = await getDoc(doc(db, 'users', currentUser.uid));
      if (me.exists()) setUserData(me.data());

      const pendingSnap = await getDocs(query(collection(db, 'requests'), where('receiverId', '==', currentUser.uid), where('status', '==', 'pending')));
      const acceptedSnap = await getDocs(query(collection(db, 'requests'), where('receiverId', '==', currentUser.uid), where('status', '==', 'accepted')));
      const convSnap = await getDocs(query(collection(db, 'conversations'), where('participantIds', 'array-contains', currentUser.uid)));

      let unread = 0;
      convSnap.forEach(d => {
        const data: any = d.data();
        const u = data.unreadCount;
        if (u && typeof u === 'object') unread += u[currentUser.uid] || 0;
      });

      setStats({ pending: pendingSnap.size, unread, tutees: acceptedSnap.size });

      // Approximate tutees per module by intersecting student modules with tutor modules
      const tutorModules: string[] = (me.data()?.modules || []).map((m: any) => m.code);
      const perMod: Record<string, number> = {};
      for (const req of acceptedSnap.docs) {
        const sid = (req.data() as any).senderId as string;
        const sDoc = await getDoc(doc(db, 'users', sid));
        if (sDoc.exists()) {
          const studentModules: string[] = (sDoc.data().modules || []).map((m: any) => m.code);
          const common = studentModules.filter(c => tutorModules.includes(c));
          for (const c of common) perMod[c] = (perMod[c] || 0) + 1;
        }
      }
      setTuteesByModule(perMod);
    };
    load();
  }, [currentUser]);

  if (!currentUser) return null;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 flex gap-4 items-start">
        {userData?.profilePicture ? (
          <img src={userData.profilePicture} alt="Profile" className="w-20 h-20 rounded-full object-cover border-4 border-red-100"/>
        ) : (
          <div className="w-20 h-20 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center border-4 border-red-100">
            <User className="w-8 h-8 text-white" />
          </div>
        )}
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-900">{userData?.firstName} {userData?.lastName}</h2>
          <p className="text-gray-600">{userData?.faculty || 'UNAM'} • {userData?.courseName || 'Tutor'}</p>
          {userData?.tutorApproved ? (
            <span className="inline-block mt-2 px-2 py-1 bg-green-100 text-green-700 text-xs rounded">Approved Tutor</span>
          ) : (
            <span className="inline-block mt-2 px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded">Awaiting Approval</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-100">
          <div className="flex items-center space-x-3">
            <Mail className="w-8 h-8 text-red-600" />
            <div>
              <span className="text-gray-700 font-medium">Pending Requests</span>
              <p className="text-sm text-gray-600">Review and respond</p>
            </div>
          </div>
          <button onClick={() => router.push('/tutor/requests')} className="bg-red-600 text-white px-3 py-1 rounded-full text-lg font-bold">{stats.pending}</button>
        </div>
        <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-100">
          <div className="flex items-center space-x-3">
            <MessageSquare className="w-8 h-8 text-red-600" />
            <div>
              <span className="text-gray-700 font-medium">Unread Messages</span>
              <p className="text-sm text-gray-600">Stay in touch</p>
            </div>
          </div>
          <button onClick={() => router.push('/tutor/messages')} className="bg-red-600 text-white px-3 py-1 rounded-full text-lg font-bold">{stats.unread}</button>
        </div>
        <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-100">
          <div className="flex items-center space-x-3">
            <Users className="w-8 h-8 text-red-600" />
            <div>
              <span className="text-gray-700 font-medium">Tutees</span>
              <p className="text-sm text-gray-600">Accepted students</p>
            </div>
          </div>
          <button onClick={() => router.push('/tutor/my-students')} className="bg-red-600 text-white px-3 py-1 rounded-full text-lg font-bold">{stats.tutees}</button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><BookOpen className="w-5 h-5"/> Modules you offer</h3>
        {userData?.modules?.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {userData.modules.slice(0, 6).map((m: any, idx: number) => (
              <div key={idx} className="p-3 bg-gray-50 rounded border flex items-center justify-between">
                <div>
                  <div className="font-semibold text-gray-900">{m.code}</div>
                  <div className="text-sm text-gray-600">{m.name}</div>
                </div>
                <span className="text-xs text-gray-500">Tutor</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-600">No modules configured. Add modules in your profile.</p>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xl font-bold text-gray-900">Tutees by Module</h3>
          <button onClick={() => router.push('/tutor/my-students')} className="text-red-600 text-sm font-medium">View all</button>
        </div>
        {Object.keys(tuteesByModule).length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {Object.entries(tuteesByModule).map(([code, count]) => (
              <div key={code} className="p-3 bg-gray-50 rounded border flex items-center justify-between">
                <div className="font-semibold text-gray-900">{code}</div>
                <div className="text-sm text-gray-600">{count} student{count === 1 ? '' : 's'}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-600">No accepted students yet.</p>
        )}
      </div>
    </div>
  );
}