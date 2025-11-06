'use client';
import { useState, FormEvent } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { useRouter } from 'next/navigation';

// Helper to determine if an email is in the admin allowlist
function isAdminEmail(email: string | null): boolean {
  if (!email) return false;
  const list = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || '')
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export default function SignUp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'student' | 'tutor'>('student');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // 1. CREATE AUTH USER
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Decide final role: allowlist can elevate to admin; otherwise chosen role
      let assignedRole: 'student' | 'tutor' | 'admin' = role;
      if (isAdminEmail(user.email)) {
        assignedRole = 'admin';
      }

      // 2. CREATE USER DOCUMENT IN FIRESTORE
      await setDoc(doc(db, 'users', user.uid), {
        email: user.email,
        createdAt: new Date(),
        role: assignedRole,
        firstName: '',
        lastName: '',
        gender: '',
        modules: [],
        yearOfStudy: '',
        courseName: '',
        faculty: '',
        bio: '',
        profilePicture: '',
        profileCompleted: assignedRole === 'admin' ? true : false,
        lastLogin: new Date(),
        ...(assignedRole === 'tutor' ? { tutorApproved: false } : {})
      });

      // 3. Redirect based on role
      if (assignedRole === 'admin') {
        router.push('/admin');
      } else {
        router.push('/Profile-setup');
      }
    } catch (error: any) {
      setError(error.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm text-center">{error}</div>
      )}

      {/* Role selection (Student or Tutor). Admin is controlled via allowlist */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setRole('student')}
          disabled={loading}
          className={`py-2 rounded-lg border text-sm font-medium transition-colors ${
            role === 'student' ? 'bg-red-600 text-white border-red-600' : 'bg-white text-gray-700 border-gray-300 hover:border-red-400'
          }`}
        >
          Student
        </button>
        <button
          type="button"
          onClick={() => setRole('tutor')}
          disabled={loading}
          className={`py-2 rounded-lg border text-sm font-medium transition-colors ${
            role === 'tutor' ? 'bg-red-600 text-white border-red-600' : 'bg-white text-gray-700 border-gray-300 hover:border-red-400'
          }`}
        >
          Tutor
        </button>
      </div>

      <div>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
          placeholder="Email"
          required
          disabled={loading}
        />
      </div>

      <div>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
          placeholder="Password"
          required
          disabled={loading}
        />
      </div>

      <div>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
          placeholder="Confirm Password"
          required
          disabled={loading}
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className={`w-full py-3 bg-red-600 text-white font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors ${
          loading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-red-700'
        }`}
      >
        {loading ? 'Creating Account...' : 'SIGN UP'}
      </button>
    </form>
  );
}
