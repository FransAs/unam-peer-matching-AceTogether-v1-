'use client';
import { useAuth } from '../../context/AuthContext'; 
import SignUp from '../../components/SignUp';        
import Login from '../../components/Login';          
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc, FirestoreError } from 'firebase/firestore';
import { db } from '../../lib/firebase';

export default function Home() {
    const { currentUser } = useAuth();
    const [isLogin, setIsLogin] = useState(true); 
    const router = useRouter();
    const [checkingProfile, setCheckingProfile] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const checkProfileCompletion = async () => {
            if (currentUser) {
                try {
                    const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
                    
                    if (userDoc.exists()) {
                        const userData = userDoc.data() as { role?: string; profileCompleted?: boolean };
                        const role = (userData.role || '').toLowerCase();
                        const profileCompleted = !!userData.profileCompleted;

                        if (role === 'admin') {
                            router.push('/admin');
                        } else if (!profileCompleted) {
                            router.push('/Profile-setup');
                        } else {
                            router.push('/dashboard');
                        }
                    } else {
                        // User document doesn't exist yet, go to profile setup
                        router.push('/Profile-setup');
                    }
                } catch (error) {
                    console.error('Firestore Error:', error);
                    if (error instanceof FirestoreError) {
                        if (error.code === 'permission-denied') {
                            setError('Database permissions error. Please check Firestore security rules.');
                        } else if (error.code === 'not-found') {
                            router.push('/Profile-setup');
                        } else {
                            setError('Error loading profile. Please refresh the page.');
                        }
                    } else if (error instanceof Error) {
                        setError(`Error: ${error.message}`);
                    } else {
                        setError('An unexpected error occurred. Please refresh the page.');
                    }
                } finally {
                    setCheckingProfile(false);
                }
            } else {
                setCheckingProfile(false);
            }
        };

        if (currentUser) {
            checkProfileCompletion();
        } else {
            setCheckingProfile(false);
        }
    }, [currentUser, router]);

    // Show loading while checking profile
    if (checkingProfile) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    // Show error if there was one
    if (error) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="text-red-600 text-lg mb-4">Error</div>
                    <p className="text-gray-600">{error}</p>
                    <button 
                        onClick={() => window.location.reload()}
                        className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                    >
                        Refresh Page
                    </button>
                    <div className="mt-4 text-sm text-gray-500">
                        If this persists, check your Firestore security rules in the Firebase console.
                    </div>
                </div>
            </div>
        );
    }

    // If user is logged in but we're still here, show temporary message
    if (currentUser) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Redirecting you...</p>
                    <button 
                        onClick={() => router.push('/Profile-setup')}
                        className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                    >
                        Go to Profile Setup
                    </button>
                    <button 
                        onClick={() => router.push('/dashboard')}
                        className="mt-2 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 block mx-auto"
                    >
                        Go to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return ( 
        <div className="min-h-screen bg-gray-50 p-5 flex items-center justify-center font-poppins">
            <div className="w-full max-w-4xl min-h-[600px] bg-white rounded-2xl shadow-xl flex flex-col md:flex-row overflow-hidden">
                {/* Welcome Section */}
                <div className="w-full md:w-1/2 bg-gradient-to-br from-red-600 to-red-800 text-white p-8 md:p-12 flex flex-col justify-center relative overflow-hidden">
                    {/* Decorative elements */}
                    <div className="absolute -top-12 -right-12 w-24 h-24 rounded-full bg-white opacity-10"></div>
                    <div className="absolute -bottom-16 -left-16 w-32 h-32 rounded-full bg-white opacity-10"></div>
                    
                    <div className="relative z-10">
                        <div className="text-2xl font-bold mb-8">AceTogether</div>
                        <h1 className="text-3xl font-bold mb-5">Welcome to AceTogether</h1>
                        <p className="text-lg mb-8 font-light">
                            Connect with fellow UNAM students, find tutors, and build study groups that help you succeed—because we learn better together.
                        </p>
                        
                        <div className="space-y-5">
                            <div className="flex items-center">
                                <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center mr-4">👥</div>
                                <div>Find study partners in your courses</div>
                            </div>
                            <div className="flex items-center">
                                <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center mr-4">📚</div>
                                <div>Get help from expert tutors</div>
                            </div>
                            <div className="flex items-center">
                                <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center mr-4">🎯</div>
                                <div>Achieve academic success together</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Auth Section */}
                <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center">
                    <div className="w-full max-w-md mx-auto">
                        {/* Tabs */}
                        <div className="flex border-b border-gray-200 mb-8">
                            <button 
                                onClick={() => setIsLogin(true)}
                                className={`flex-1 py-3 text-center font-medium ${isLogin ? 'text-red-600 border-b-2 border-red-600' : 'text-gray-500'}`}
                            >
                                LOGIN
                            </button>
                            <button 
                                onClick={() => setIsLogin(false)}
                                className={`flex-1 py-3 text-center font-medium ${!isLogin ? 'text-red-600 border-b-2 border-red-600' : 'text-gray-500'}`}
                            >
                                SIGN UP
                            </button>
                        </div>
                        
                        {/* Form Container */}
                        {isLogin ? <Login /> : <SignUp />}
                    </div>
                </div>
            </div>
        </div>
    );
}
