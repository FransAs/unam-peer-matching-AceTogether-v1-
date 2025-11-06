'use client';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { 
  doc, getDoc, collection, getDocs, query, where, updateDoc, serverTimestamp
} from 'firebase/firestore';
import { db } from '../../../lib/firebase';

interface AdminUser {
  role?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

interface TutorUser {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  tutorApproved?: boolean;
  role?: string;
}

export default function AdminPage() {
  const { currentUser, loading } = useAuth();
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean>(false);
  const [checking, setChecking] = useState<boolean>(true);

  // Tutor approvals state
  const [tutors, setTutors] = useState<TutorUser[]>([]);
  const [tutorsLoading, setTutorsLoading] = useState<boolean>(true);
  const [actionBusy, setActionBusy] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState<string>('');

  useEffect(() => {
    const verifyAdmin = async () => {
      if (!currentUser) {
        setChecking(false);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'users', currentUser.uid));
        const data = (snap.exists() ? (snap.data() as AdminUser) : {}) || {};
        const role = (data.role || '').toLowerCase();
        if (role === 'admin') {
          setAuthorized(true);
        } else {
          router.push('/dashboard');
        }
      } catch (e) {
        router.push('/dashboard');
      } finally {
        setChecking(false);
      }
    };

    if (!loading) {
      if (!currentUser) {
        router.push('/');
      } else {
        verifyAdmin();
      }
    }
  }, [currentUser, loading, router]);

  // Fetch tutors after authorization
  useEffect(() => {
    const fetchTutors = async () => {
      if (!authorized) return;
      setTutorsLoading(true);
      try {
        const qTutors = query(collection(db, 'users'), where('role', '==', 'tutor'));
        const snap = await getDocs(qTutors);
        const list: TutorUser[] = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
        setTutors(list);
      } catch (e) {
        console.error('Failed to fetch tutors:', e);
      } finally {
        setTutorsLoading(false);
      }
    };
    fetchTutors();
  }, [authorized]);

  const filteredTutors = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return tutors;
    return tutors.filter(t =>
      (t.firstName || '').toLowerCase().includes(s) ||
      (t.lastName || '').toLowerCase().includes(s) ||
      (t.email || '').toLowerCase().includes(s)
    );
  }, [search, tutors]);

  const toggleApproval = async (tutor: TutorUser, approve: boolean) => {
    if (!currentUser) return;
    setActionBusy(prev => ({ ...prev, [tutor.id]: true }));
    try {
      await updateDoc(doc(db, 'users', tutor.id), {
        tutorApproved: approve,
        tutorApprovedAt: serverTimestamp(),
        tutorApprovedBy: currentUser.uid,
      });
      // Update local state
      setTutors(prev => prev.map(t => t.id === tutor.id ? { ...t, tutorApproved: approve } : t));
    } catch (e) {
      console.error('Failed to update tutor approval:', e);
    } finally {
      setActionBusy(prev => ({ ...prev, [tutor.id]: false }));
    }
  };

  if (loading || checking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Checking permissions...</p>
        </div>
      </div>
    );
  }

  if (!authorized) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="mb-2">
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600">Manage the platform, users, and system settings.</p>
        </div>

        {/* Overview cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Users</h2>
            <p className="text-sm text-gray-600 mb-4">View and manage users, roles, and tutor approvals.</p>
            <a href="#tutor-approvals" className="px-4 py-2 inline-block bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium">Go to Tutor Approvals</a>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Requests</h2>
            <p className="text-sm text-gray-600 mb-4">Review and moderate tutoring or study group requests.</p>
            <button className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium" disabled>Coming soon</button>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Settings</h2>
            <p className="text-sm text-gray-600 mb-4">Platform configuration and system settings.</p>
            <button className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium" disabled>Coming soon</button>
          </div>
        </div>

        {/* Tutor Approvals Section */}
        <section id="tutor-approvals" className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Tutor approvals</h2>
              <p className="text-sm text-gray-600">Approve tutors before they can provide tutoring.</p>
            </div>
            <div className="w-full max-w-xs">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          {tutorsLoading ? (
            <div className="py-10 text-center text-gray-600">Loading tutors...</div>
          ) : filteredTutors.length === 0 ? (
            <div className="py-10 text-center text-gray-600">No tutors found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Name</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Email</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Status</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredTutors.map(tutor => {
                    const name = `${tutor.firstName || ''} ${tutor.lastName || ''}`.trim() || '—';
                    const approved = !!tutor.tutorApproved;
                    const busy = !!actionBusy[tutor.id];
                    return (
                      <tr key={tutor.id}>
                        <td className="px-4 py-2 text-gray-900">{name}</td>
                        <td className="px-4 py-2 text-gray-700">{tutor.email || '—'}</td>
                        <td className="px-4 py-2">
                          <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${approved ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-yellow-50 text-yellow-800 border border-yellow-200'}`}>
                            {approved ? 'Approved' : 'Pending'}
                          </span>
                        </td>
                        <td className="px-4 py-2">
                          {approved ? (
                            <button
                              disabled={busy}
                              onClick={() => toggleApproval(tutor, false)}
                              className={`px-3 py-1.5 rounded-md text-white text-xs font-medium ${busy ? 'bg-gray-400' : 'bg-gray-700 hover:bg-gray-800'}`}
                            >
                              {busy ? 'Updating...' : 'Revoke'}
                            </button>
                          ) : (
                            <button
                              disabled={busy}
                              onClick={() => toggleApproval(tutor, true)}
                              className={`px-3 py-1.5 rounded-md text-white text-xs font-medium ${busy ? 'bg-gray-400' : 'bg-red-600 hover:bg-red-700'}`}
                            >
                              {busy ? 'Updating...' : 'Approve'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Getting started</h2>
          <ul className="list-disc pl-5 text-sm text-gray-700 space-y-2">
            <li>Ensure Firestore security rules restrict admin-only actions to role == 'admin'.</li>
            <li>Use the NEXT_PUBLIC_ADMIN_EMAILS allowlist to grant admin access during signup.</li>
            <li>Only approved tutors (tutorApproved == true) should be allowed to advertise or accept tutoring requests.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
