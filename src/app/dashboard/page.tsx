// src/app/dashboard/page.tsx
'use client';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

// Import Lucide React Icons
import { 
  LayoutDashboard, 
  GraduationCap, 
  Users, 
  Handshake, 
  MessageSquare, 
  Mail,
  Bell,
  Menu,
  X,
  User,
  LogOut,
  BookOpen,
  Settings,
  Calendar,
  Search,
  Users as UsersIcon,
  Plus,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface UserData {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  yearOfStudy?: string;
  courseName?: string;
  faculty?: string;
  modules?: Array<{ code: string; name: string }>;
  bio?: string;
  profilePicture?: string;
  contactNumber?: string;
  createdAt?: any;
  [key: string]: any;
}

interface Stats {
  messageCount: number;
  matchCount: number;
  pendingRequests: number;
}

export default function Dashboard() {
  const { currentUser, loading, logout } = useAuth();
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [stats, setStats] = useState<Stats>({ messageCount: 0, matchCount: 0, pendingRequests: 0 });
  const [error, setError] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (!loading && !currentUser) {
      router.push('/');
    }
  }, [currentUser, loading, router]);

  useEffect(() => {
    const fetchUserDataAndStats = async () => {
      if (currentUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data() as UserData);
          }

          const [messagesSnapshot, matchesSnapshot, requestsSnapshot] = await Promise.all([
            getDocs(query(collection(db, 'conversations'), where('participantIds', 'array-contains', currentUser.uid))),
            getDocs(query(collection(db, 'requests'), 
              where('status', '==', 'accepted'),
              where('senderId', '==', currentUser.uid)
            )),
            getDocs(query(collection(db, 'requests'), 
              where('status', '==', 'pending'),
              where('receiverId', '==', currentUser.uid)
            ))
          ]);

          setStats({
            messageCount: messagesSnapshot.size,
            matchCount: matchesSnapshot.size,
            pendingRequests: requestsSnapshot.size
          });

        } catch (error) {
          console.error('Error fetching data:', error);
          setError('Failed to load data. Please refresh the page.');
        }
      }
    };

    if (currentUser) {
      fetchUserDataAndStats();
    }
  }, [currentUser]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      router.push('/');
    } catch (error) {
      console.error('Error logging out:', error);
      setError('Error logging out. Please try again.');
      setIsLoggingOut(false);
    }
  };

  const getJoinYear = () => {
    if (!userData?.createdAt) return '2023';
    try {
      const date = userData.createdAt.toDate();
      return date.getFullYear().toString();
    } catch (error) {
      return '2023';
    }
  };

  // Navigation menu items
  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard', active: true },
    { name: 'Find Tutor', icon: GraduationCap, path: '/tutors', active: false },
    { name: 'Study Groups', icon: Users, path: '/study-groups', active: false },
    { name: 'My Matches', icon: Handshake, path: '/matches', active: false },
    { name: 'Messages', icon: MessageSquare, path: '/chat', active: false },
    { name: 'My Requests', icon: Mail, path: '/requests', active: false }
  ];

  const handleNavigation = (path: string) => {
    router.push(path);
    setSidebarOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) return null;

  // Fixed: Simplified class construction
  const sidebarTransform = sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0';
  const sidebarWidth = sidebarCollapsed ? 'w-16' : 'w-64';
  const sidebarClasses = `fixed lg:static inset-y-0 left-0 z-50 ${sidebarWidth} bg-white shadow-xl border-r border-gray-200 transform transition-transform duration-300 ease-in-out ${sidebarTransform} flex flex-col`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex">
      {/* Sidebar Overlay for Mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Collapsible Sidebar */}
      <div className={sidebarClasses}>
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">AT</span>
              </div>
              <div className={`${sidebarCollapsed ? 'hidden' : ''}`}>
                <h1 className="text-xl font-bold text-gray-900">AceTogether</h1>
                <p className="text-sm text-gray-600">UNAM</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="hidden lg:flex p-1.5 rounded-md text-gray-500 hover:text-gray-700 border hover:bg-gray-50"
                title={sidebarCollapsed ? 'Expand' : 'Collapse'}
              >
                {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1 rounded-md text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 p-2 space-y-1">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const buttonActive = item.active ? 'bg-red-50 text-red-700 border-l-4 border-l-red-600' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900';
            const buttonClasses = `w-full flex items-center ${sidebarCollapsed ? 'justify-center' : ''} gap-3 px-3 py-3 rounded-lg transition-all duration-200 text-sm ${buttonActive}`;
            return (
              <button
                key={item.name}
                onClick={() => handleNavigation(item.path)}
                className={buttonClasses}
                title={sidebarCollapsed ? item.name : undefined}
              >
                <IconComponent className="w-5 h-5" />
                {!sidebarCollapsed && <span className="font-medium">{item.name}</span>}
              </button>
            );
          })}
        </nav>

        {/* User Info in Sidebar */}
        <div className="p-4 border-t border-gray-200">
          <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'space-x-3'}`}>
            {userData?.profilePicture ? (
              <img 
                src={userData.profilePicture} 
                alt="Profile" 
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                {(userData?.firstName?.[0] || 'U').toUpperCase()}{(userData?.lastName?.[0] || '').toUpperCase()}
              </div>
            )}
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 text-sm truncate">
                  {userData?.firstName} {userData?.lastName}
                </p>
                <p className="text-xs text-gray-600 truncate capitalize">{userData?.role}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar/Header */}
        <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-30">
          <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-4">
            {/* Left Section - Sidebar Toggle and Greeting */}
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>
              
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Welcome back, {userData?.firstName || 'User'}!
                </h1>
                <p className="text-sm text-gray-600">Let's connect, learn, and conquer your modules together.</p>
              </div>
            </div>

            {/* Right Section - Notifications and User Actions */}
            <div className="flex items-center space-x-3">
              {/* Notification Bell */}
              <div className="relative">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 rounded-md text-gray-600 hover:text-red-600 hover:bg-gray-100 relative transition-colors"
                >
                  <Bell className="w-5 h-5" />
                  {stats.pendingRequests > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full h-4 w-4 flex items-center justify-center text-xs font-bold">
                      {stats.pendingRequests}
                    </span>
                  )}
                </button>
                
                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border z-50">
                    <div className="p-4 border-b">
                      <h3 className="font-semibold text-gray-900 flex items-center space-x-2">
                        <Bell className="w-4 h-4" />
                        <span>Notifications</span>
                      </h3>
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      {stats.pendingRequests > 0 ? (
                        <div 
                          className="p-4 border-b hover:bg-gray-50 cursor-pointer"
                          onClick={() => {
                            router.push('/requests');
                            setShowNotifications(false);
                          }}
                        >
                          <p className="text-sm text-gray-700">
                            You have {stats.pendingRequests} pending connection request(s)
                          </p>
                          <span className="text-red-600 text-xs mt-1 font-medium">
                            View requests
                          </span>
                        </div>
                      ) : (
                        <p className="p-4 text-gray-500 text-sm">No new notifications</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Actions (Edit Profile button removed to avoid duplication) */}
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className={`hidden sm:flex items-center space-x-2 px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium transition-colors ${isLoggingOut ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <LogOut className="w-4 h-4" />
                <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
              </button>

              {/* Mobile logout */}
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="sm:hidden p-2 rounded-md text-gray-600 hover:text-red-600 hover:bg-gray-100"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
              <p className="text-red-600">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {/* Welcome Card - Redesigned Profile Section */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <div className="flex flex-col md:flex-row md:items-start md:space-x-6">
                {/* Profile Image */}
                {/* Profile Image at top */}
                <div className="flex-shrink-0 mb-4 md:mb-0">
                  {userData?.profilePicture ? (
                    <img 
                      src={userData.profilePicture} 
                      alt="Profile" 
                      className="w-20 h-20 rounded-full object-cover border-4 border-red-100"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center border-4 border-red-100 text-white text-2xl font-bold">
                      {(userData?.firstName?.[0] || 'U').toUpperCase()}{(userData?.lastName?.[0] || '').toUpperCase()}
                    </div>
                  )}
                </div>
                
                {/* Profile Info */}
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    {userData?.firstName} {userData?.lastName}
                  </h2>
                  <p className="text-gray-600 mb-4">
                    {userData?.courseName || 'Student'} • {userData?.faculty || 'UNAM'} • Joined {getJoinYear()}
                  </p>
                  
                  {userData?.bio && (
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <p className="text-gray-700 text-sm leading-relaxed">{userData.bio}</p>
                    </div>
                  )}
                  
                  <div className="flex space-x-3">
                    <button
                      onClick={() => router.push('/Profile-setup?edit=true')}
                      className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Edit Profile</span>
                    </button>
                    <button
                      onClick={() => router.push('/matches')}
                      className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                    >
                      <UsersIcon className="w-4 h-4" />
                      <span>View Matches</span>
                    </button>
                  </div>
                </div>
              </div>
              
              {/* Divider */}
              <div className="my-6 border-t border-gray-200"></div>
              
              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 bg-red-50 rounded-lg">
                  <p className="text-2xl font-bold text-red-600">{stats.messageCount}</p>
                  <p className="text-sm text-gray-600">Messages</p>
                </div>
                <div className="text-center p-3 bg-red-50 rounded-lg">
                  <p className="text-2xl font-bold text-red-600">{stats.matchCount}</p>
                  <p className="text-sm text-gray-600">Matches</p>
                </div>
                <div className="text-center p-3 bg-red-50 rounded-lg">
                  <p className="text-2xl font-bold text-red-600">{stats.pendingRequests}</p>
                  <p className="text-sm text-gray-600">Pending</p>
                </div>
              </div>
            </div>

            {/* Quick Actions Card */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200 flex items-center space-x-2">
                <Calendar className="w-5 h-5" />
                <span>Quick Actions</span>
              </h2>
              
              <div className="space-y-3">
                <button 
                  onClick={() => router.push('/peer-tutoring')}
                  className="w-full flex items-center space-x-3 p-3 bg-red-50 rounded-lg hover:bg-red-100 transition-colors text-left"
                >
                  <Search className="w-5 h-5 text-red-600" />
                  <div>
                    <p className="font-medium text-gray-900">Find Study Partners</p>
                    <p className="text-sm text-gray-600">Connect with peers</p>
                  </div>
                </button>
                
                <button 
                  onClick={() => router.push('/study-groups')}
                  className="w-full flex items-center space-x-3 p-3 bg-red-50 rounded-lg hover:bg-red-100 transition-colors text-left"
                >
                  <Plus className="w-5 h-5 text-red-600" />
                  <div>
                    <p className="font-medium text-gray-900">Create Study Group</p>
                    <p className="text-sm text-gray-600">Start collaborating</p>
                  </div>
                </button>
                
                <button 
                  onClick={() => router.push('/chat')}
                  className="w-full flex items-center space-x-3 p-3 bg-red-50 rounded-lg hover:bg-red-100 transition-colors text-left"
                >
                  <MessageSquare className="w-5 h-5 text-red-600" />
                  <div>
                    <p className="font-medium text-gray-900">Start Chat</p>
                    <p className="text-sm text-gray-600">Message your matches</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Modules Card - Updated Design */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200 flex items-center space-x-2">
                <BookOpen className="w-5 h-5" />
                <span>Your Modules</span>
              </h2>
              
              {userData?.modules && userData.modules.length > 0 ? (
                <div className="space-y-3">
                  {userData.modules.slice(0, 4).map((module, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                          <span className="text-red-600 text-sm font-bold">
                            {module.code.split(' ')[0]?.substring(0, 3) || 'MOD'}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 break-words whitespace-normal">{module.name}</p>
                          <p className="text-sm text-gray-600 break-all whitespace-normal">{module.code}</p>
                        </div>
                      </div>
                      <span className="text-green-600 text-xs font-medium px-2 py-1 bg-green-50 rounded">Enrolled</span>
                    </div>
                  ))}
                  {userData.modules.length > 4 && (
                    <button 
                      onClick={() => router.push('/Profile-setup?edit=true')}
                      className="w-full text-center text-red-600 hover:text-red-700 text-sm font-medium py-2"
                    >
                      View all {userData.modules.length} modules
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600">No modules added yet.</p>
                  <button 
                    onClick={() => router.push('/Profile-setup?edit=true')}
                    className="mt-3 text-red-600 hover:text-red-700 text-sm font-medium"
                  >
                    Add modules to your profile
                  </button>
                </div>
              )}
            </div>

            {/* Statistics Card - Compact Version */}
            <div className="lg:col-span-3 bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200 flex items-center space-x-2">
                <LayoutDashboard className="w-5 h-5" />
                <span>Study Overview</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-100">
                  <div className="flex items-center space-x-3">
                    <MessageSquare className="w-8 h-8 text-red-600" />
                    <div>
                      <span className="text-gray-700 font-medium">Active Conversations</span>
                      <p className="text-sm text-gray-600">Keep the discussion going</p>
                    </div>
                  </div>
                  <span className="bg-red-600 text-white px-3 py-1 rounded-full text-lg font-bold">
                    {stats.messageCount}
                  </span>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-100">
                  <div className="flex items-center space-x-3">
                    <Handshake className="w-8 h-8 text-red-600" />
                    <div>
                      <span className="text-gray-700 font-medium">Study Matches</span>
                      <p className="text-sm text-gray-600">Your learning partners</p>
                    </div>
                  </div>
                  <span className="bg-red-600 text-white px-3 py-1 rounded-full text-lg font-bold">
                    {stats.matchCount}
                  </span>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-100">
                  <div className="flex items-center space-x-3">
                    <Mail className="w-8 h-8 text-red-600" />
                    <div>
                      <span className="text-gray-700 font-medium">Pending Requests</span>
                      <p className="text-sm text-gray-600">Awaiting responses</p>
                    </div>
                  </div>
                  <span className="bg-red-600 text-white px-3 py-1 rounded-full text-lg font-bold">
                    {stats.pendingRequests}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}