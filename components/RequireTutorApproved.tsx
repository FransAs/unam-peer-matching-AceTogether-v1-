'use client';
import { ReactNode, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

export default function RequireTutorApproved({ children, fallback }: Props) {
  const { currentUser, loading } = useAuth();
  const [allowed, setAllowed] = useState<boolean>(false);
  const [checking, setChecking] = useState<boolean>(true);

  useEffect(() => {
    const check = async () => {
      if (!currentUser) {
        setChecking(false);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'users', currentUser.uid));
        const data = snap.data() || {};
        const role = (data.role || '').toLowerCase();
        const tutorApproved = !!data.tutorApproved;
        // Admins always allowed; approved tutors allowed
        setAllowed(role === 'admin' || (role === 'tutor' && tutorApproved));
      } catch (e) {
        setAllowed(false);
      } finally {
        setChecking(false);
      }
    };
    if (!loading) {
      if (currentUser) check();
      else setChecking(false);
    }
  }, [currentUser, loading]);

  if (loading || checking) {
    return (
      <div className="min-h-[200px] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Checking access...</p>
        </div>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg p-4 text-sm">
        {fallback ?? (
          <div>
            <div className="font-semibold mb-1">Tutor approval required</div>
            <p>
              You must be an approved tutor to access this section. If you recently requested approval,
              please wait for an administrator to approve your account.
            </p>
          </div>
        )}
      </div>
    );
  }

  return <>{children}</>;
}
