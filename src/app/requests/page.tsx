'use client';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, updateDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

interface Request {
  id: string;
  senderId: string;
  receiverId: string;
  senderName: string;
  receiverName: string;
  status: string;
  message?: string;
  createdAt: Date;
}

export default function RequestsPage() {
  const { currentUser, loading } = useAuth();
  const router = useRouter();
  const [incomingRequests, setIncomingRequests] = useState<Request[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<Request[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);

  // Function to get user name by ID
  const getUserName = async (userId: string): Promise<string> => {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        return `${userData.firstName} ${userData.lastName}`;
      }
      return 'Unknown User';
    } catch (error) {
      console.error('Error fetching user info:', error);
      return 'Unknown User';
    }
  };

  useEffect(() => {
    if (!currentUser) return;

    setLoadingRequests(true);

    // Listen for incoming requests
    const incomingQuery = query(
      collection(db, 'requests'),
      where('receiverId', '==', currentUser.uid)
    );

    const incomingUnsubscribe = onSnapshot(incomingQuery, async (snapshot) => {
      const requests = await Promise.all(
        snapshot.docs.map(async (doc) => {
          const data = doc.data();
          const senderName = await getUserName(data.senderId);
          
          return {
            id: doc.id,
            ...data,
            senderName,
            receiverName: `${currentUser.firstName} ${currentUser.lastName}`,
            createdAt: data.createdAt?.toDate()
          } as Request;
        })
      );
      setIncomingRequests(requests);
      setLoadingRequests(false);
    });

    // Listen for outgoing requests
    const outgoingQuery = query(
      collection(db, 'requests'),
      where('senderId', '==', currentUser.uid)
    );

    const outgoingUnsubscribe = onSnapshot(outgoingQuery, async (snapshot) => {
      const requests = await Promise.all(
        snapshot.docs.map(async (doc) => {
          const data = doc.data();
          const receiverName = await getUserName(data.receiverId);
          
          return {
            id: doc.id,
            ...data,
            senderName: `${currentUser.firstName} ${currentUser.lastName}`,
            receiverName,
            createdAt: data.createdAt?.toDate()
          } as Request;
        })
      );
      setOutgoingRequests(requests);
      setLoadingRequests(false);
    });

    return () => {
      incomingUnsubscribe();
      outgoingUnsubscribe();
    };
  }, [currentUser]);

  const handleRespond = async (requestId: string, status: 'accepted' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'requests', requestId), { status });
      alert(`Request ${status} successfully!`);
    } catch (error) {
      console.error('Error responding to request:', error);
      alert('Error processing request. Please try again.');
    }
  };

  if (loading) return <div>Loading...</div>;
  if (!currentUser) { router.push('/'); return null; }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Connection Requests</h1>
        
        {loadingRequests ? (
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading requests...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Incoming Requests */}
            <div>
              <h2 className="text-xl font-semibold mb-4">Requests Received</h2>
              {incomingRequests.length === 0 ? (
                <p className="text-gray-600">No incoming requests</p>
              ) : (
                incomingRequests.map(request => (
                  <div key={request.id} className="bg-white p-4 rounded-lg shadow-md mb-4">
                    <p className="font-medium text-lg">{request.senderName}</p>
                    <p className="text-sm text-gray-600">{request.message || "Wants to connect with you"}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      Sent: {request.createdAt.toLocaleDateString()}
                    </p>
                    
                    {request.status === 'pending' ? (
                      <div className="flex gap-2 mt-4">
                        <button 
                          onClick={() => handleRespond(request.id, 'accepted')} 
                          className="flex-1 bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700"
                        >
                          Accept
                        </button>
                        <button 
                          onClick={() => handleRespond(request.id, 'rejected')} 
                          className="flex-1 bg-red-600 text-white px-3 py-2 rounded text-sm hover:bg-red-700"
                        >
                          Decline
                        </button>
                      </div>
                    ) : (
                      <p className={`mt-2 text-sm font-medium ${
                        request.status === 'accepted' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        Status: {request.status}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Outgoing Requests */}
            <div>
              <h2 className="text-xl font-semibold mb-4">Requests Sent</h2>
              {outgoingRequests.length === 0 ? (
                <p className="text-gray-600">No outgoing requests</p>
              ) : (
                outgoingRequests.map(request => (
                  <div key={request.id} className="bg-white p-4 rounded-lg shadow-md mb-4">
                    <p className="font-medium text-lg">To: {request.receiverName}</p>
                    <p className="text-sm text-gray-600">{request.message || "Connection request"}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      Sent: {request.createdAt.toLocaleDateString()}
                    </p>
                    <p className={`mt-2 text-sm font-medium ${
                      request.status === 'pending' ? 'text-yellow-600' :
                      request.status === 'accepted' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      Status: {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}