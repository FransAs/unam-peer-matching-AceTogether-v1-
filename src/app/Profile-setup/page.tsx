'use client';
import { useAuth } from '../../../context/AuthContext';
import ProfileSetup from '../../../components/ProfileSetup';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

export default function ProfileSetupPage() {
  const { currentUser, loading: authLoading } = useAuth();
  const router = useRouter();
  const [profileCompleted, setProfileCompleted] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [isEditing, setIsEditing] = useState(false); // ← Added editing state

  useEffect(() => {
    const checkProfile = async () => {
      if (currentUser) {
        try {
          const docRef = doc(db, 'users', currentUser.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists() && docSnap.data().profileCompleted) {
            setProfileCompleted(true);
            setIsEditing(true); // ← Set editing mode
            // REMOVED: router.push('/dashboard'); ← This was preventing editing
          }
        } catch (error) {
          console.error('Error checking profile:', error);
        } finally {
          setCheckingProfile(false);
        }
      }
    };

    if (currentUser) {
      checkProfile();
    }
  }, [currentUser]); // ← Removed router from dependencies

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push('/');
    }
  }, [currentUser, authLoading, router]);

  // Add a way to go back to dashboard if user wants to cancel editing
  const handleCancel = () => {
    router.push('/dashboard');
  };

  if (authLoading || checkingProfile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-[500px] mx-auto">
          {/* Added header with back button for editing mode */}
          {isEditing && (
            <div className="mb-6 flex items-center justify-between">
              <button
                onClick={handleCancel}
                className="flex items-center text-gray-600 hover:text-gray-800"
              >
                ← Back to Dashboard
              </button>
              <h2 className="text-lg font-semibold text-gray-900">Edit Profile</h2>
            </div>
          )}
          <ProfileSetup isEditing={isEditing} /> {/* ← Pass editing prop */}
        </div>
      </div>
    </div>
  );
}