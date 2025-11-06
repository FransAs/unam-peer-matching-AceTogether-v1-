'use client';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { findMatches, UserMatch } from '../../../lib/matching';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { sendRequest } from '../../../lib/requests'; // ← ADDED IMPORT

export default function MatchesPage() {
  const { currentUser, loading } = useAuth();
  const router = useRouter();
  const [matches, setMatches] = useState<UserMatch[]>([]);
  const [userModules, setUserModules] = useState<string[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [sendingRequests, setSendingRequests] = useState<{[key: string]: boolean}>({}); // ← ADDED STATE FOR LOADING INDICATORS

  useEffect(() => {
    if (!currentUser) return;

    const fetchUserDataAndMatches = async () => {
      try {
        // Get current user's modules
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const modules = userData.modules?.map((module: any) => module.code) || [];
          setUserModules(modules);

          // Find matches
          const userMatches = await findMatches(currentUser.uid, modules);
          setMatches(userMatches);
        }
      } catch (error) {
        console.error('Error fetching matches:', error);
      } finally {
        setLoadingMatches(false);
      }
    };

    fetchUserDataAndMatches();
  }, [currentUser]);

  // ← ADDED SEND REQUEST FUNCTION
  const handleSendRequest = async (receiverId: string, receiverName: string) => {
    if (!currentUser) return;
    
    setSendingRequests(prev => ({ ...prev, [receiverId]: true }));
    
    try {
      await sendRequest(currentUser.uid, receiverId, `I'd like to connect with you! We have common modules.`);
      alert(`Request sent to ${receiverName} successfully!`);
    } catch (error) {
      console.error('Error sending request:', error);
      alert('Failed to send request. Please try again.');
    } finally {
      setSendingRequests(prev => ({ ...prev, [receiverId]: false }));
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!currentUser) {
    router.push('/');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Find Study Partners</h1>
        
        {loadingMatches ? (
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Finding matches...</p>
          </div>
        ) : matches.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">No matches found yet. Add more modules to your profile!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matches.map((match) => (
              <div key={match.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {match.firstName} {match.lastName}
                  </h3>
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full capitalize">
                    {match.role}
                  </span>
                </div>
                
                <div className="space-y-2 mb-4">
                  <p className="text-sm text-gray-600">{match.yearOfStudy} • {match.faculty}</p>
                  <p className="text-sm font-medium text-green-600">
                    {match.matchScore} common module{match.matchScore !== 1 ? 's' : ''}
                  </p>
                </div>

                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Common Modules:</h4>
                  <div className="flex flex-wrap gap-1">
                    {match.commonModules.map((module) => (
                      <span key={module} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                        {module}
                      </span>
                    ))}
                  </div>
                </div>
                
                {/* ← UPDATED BUTTON WITH REQUEST FUNCTIONALITY */}
                <button 
                  onClick={() => handleSendRequest(match.id, `${match.firstName} ${match.lastName}`)}
                  disabled={sendingRequests[match.id]}
                  className={`w-full bg-red-600 text-white py-2 rounded-md hover:bg-red-700 transition-colors ${
                    sendingRequests[match.id] ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {sendingRequests[match.id] ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}