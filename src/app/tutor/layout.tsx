'use client';

import { ReactNode, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { Bell, LayoutDashboard, Mail, MessageSquare, Settings, Users, User, X, Menu } from 'lucide-react';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

export default function TutorLayout({ children }: { children: ReactNode }) {
  const { currentUser, loading, logout } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stats, setStats] = useState({ pendingRequests: 0, unreadMessages: 0 });
  const [showNotifications, setShowNotifications] = useState(false);
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    if (!loading && !currentUser) router.push('/');
  }, [currentUser, loading, router]);

  useEffect(() => {
    const load = async () => {
      if (!currentUser) return;
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) setUserData(userDoc.data());

      // Pending requests for tutor
      const pendingSnap = await getDocs(query(collection(db, 'requests'), where('receiverId', '==', currentUser.uid), where('status', '==', 'pending')));

      // Unread messages: sum unreadCount for user across conversations
      const convSnap = await getDocs(query(collection(db, 'conversations'), where('participantIds', 'array-contains', currentUser.uid)));
      let unread = 0;
      convSnap.forEach(d => {
        const data: any = d.data();
        const u = data.unreadCount;
        if (u && typeof u === 'object') unread += u[currentUser.uid] || 0;
      });

      setStats({ pendingRequests: pendingSnap.size, unreadMessages: unread });
    };
    load();
  }, [currentUser]);

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/tutor', active: false },
    { name: 'Messages', icon: MessageSquare, path: '/tutor/messages', active: false },
    { name: 'My Requests', icon: Mail, path: '/tutor/requests', active: false },
    { name: 'My Students', icon: Users, path: '/tutor/my-students', active: false },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white shadow-xl border-r border-gray-200 transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} flex flex-col`}>
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">AT</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">AceTogether</h1>
              <p className="text-sm text-gray-600">Tutor</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 rounded-md text-gray-500 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {menuItems.map(item => {
            const Icon = item.icon;
            return (
              <button key={item.name} onClick={() => { router.push(item.path); setSidebarOpen(false); }} className="w-full flex items-center space-x-3 px-3 py-3 rounded-lg transition-all duration-200 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900">
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center space-x-3">
            {userData?.profilePicture ? (
              <img src={userData.profilePicture} alt="Profile" className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 text-sm truncate">{userData?.firstName} {userData?.lastName}</p>
              <p className="text-xs text-gray-600 truncate capitalize">tutor</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-30">
          <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center space-x-4">
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors">
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Tutor Console</h1>
                <p className="text-sm text-gray-600">Manage your tutoring activity</p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="relative">
                <button onClick={() => setShowNotifications(!showNotifications)} className="p-2 rounded-md text-gray-600 hover:text-red-600 hover:bg-gray-100 relative transition-colors">
                  <Bell className="w-5 h-5" />
                  {(stats.pendingRequests + stats.unreadMessages) > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full h-4 w-4 flex items-center justify-center text-xs font-bold">
                      {Math.min(9, stats.pendingRequests + stats.unreadMessages)}
                    </span>
                  )}
                </button>
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border z-50">
                    <div className="p-4 border-b">
                      <h3 className="font-semibold text-gray-900">Notifications</h3>
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      {stats.pendingRequests > 0 ? (
                        <div className="p-4 border-b hover:bg-gray-50 cursor-pointer" onClick={() => { router.push('/tutor/requests'); setShowNotifications(false); }}>
                          <p className="text-sm text-gray-700">You have {stats.pendingRequests} pending request(s)</p>
                          <span className="text-red-600 text-xs mt-1 font-medium">View requests</span>
                        </div>
                      ) : null}
                      {stats.unreadMessages > 0 ? (
                        <div className="p-4 hover:bg-gray-50 cursor-pointer" onClick={() => { router.push('/tutor/messages'); setShowNotifications(false); }}>
                          <p className="text-sm text-gray-700">You have {stats.unreadMessages} unread message(s)</p>
                          <span className="text-red-600 text-xs mt-1 font-medium">Open messages</span>
                        </div>
                      ) : null}
                      {(stats.pendingRequests + stats.unreadMessages) === 0 && (
                        <p className="p-4 text-gray-500 text-sm">No new notifications</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button onClick={() => router.push('/profile-setup?edit=true')} className="hidden sm:flex items-center space-x-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 text-sm font-medium transition-colors">
                <Settings className="w-4 h-4" />
                <span>Edit Profile</span>
              </button>
              <button onClick={async () => { await logout(); router.push('/'); }} className="hidden sm:flex items-center space-x-2 px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium transition-colors">
                Logout
              </button>
              <button onClick={() => router.push('/profile-setup?edit=true')} className="sm:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100">
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}