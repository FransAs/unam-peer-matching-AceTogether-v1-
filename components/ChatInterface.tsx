// components/ChatInterface.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  subscribeToUserConversations, 
  subscribeToChat, 
  sendMessage,
  markMessagesAsRead,
  getOrCreateConversation,
  type Conversation,
  type Message
} from '../lib/chat';

export default function ChatInterface() {
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<{id: string, name: string} | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { currentUser } = useAuth();

  // Fetch user's conversations
  useEffect(() => {
    if (!currentUser) return;

    const unsubscribe = subscribeToUserConversations(currentUser.uid, (conversationsData) => {
      setConversations(conversationsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Fetch messages for active conversation
  useEffect(() => {
    if (!activeConversation || !currentUser || !selectedUser) return;

    const unsubscribe = subscribeToChat(currentUser.uid, selectedUser.id, (messagesData) => {
      setMessages(messagesData);
      markMessagesAsRead(currentUser.uid, selectedUser.id);
      
      // Scroll to bottom
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });

    return () => unsubscribe();
  }, [activeConversation, currentUser, selectedUser]);

  // Send a new message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentUser || !selectedUser) return;

    try {
      // Ensure conversation exists
      await getOrCreateConversation(
        currentUser.uid, 
        currentUser.displayName || 'User', 
        selectedUser.id, 
        selectedUser.name
      );

      // Send the message
      await sendMessage(
        currentUser.uid,
        currentUser.displayName || 'User',
        selectedUser.id,
        selectedUser.name,
        newMessage.trim()
      );

      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  // Select a conversation
  const handleSelectConversation = (conversation: Conversation) => {
    const otherParticipantId = conversation.participantIds.find(id => id !== currentUser?.uid);
    const otherParticipantName = otherParticipantId 
      ? conversation.participantNames[otherParticipantId] 
      : 'Unknown User';
    
    setActiveConversation(conversation.id);
    setSelectedUser({ id: otherParticipantId || '', name: otherParticipantName });
  };

  // Format timestamp
  const formatTime = (timestamp: Date) => {
    return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Format date for conversation list
  const formatDate = (timestamp: Date) => {
    const now = new Date();
    const messageDate = new Date(timestamp);
    
    if (messageDate.toDateString() === now.toDateString()) {
      return formatTime(timestamp);
    } else if (messageDate.getFullYear() === now.getFullYear()) {
      return messageDate.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } else {
      return messageDate.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Conversations sidebar */}
      <div className="w-full md:w-1/3 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold">Messages</h2>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-4 text-center">
              <p className="text-gray-500">No conversations yet.</p>
              <p className="text-sm text-gray-400 mt-2">Match with someone to start chatting!</p>
            </div>
          ) : (
            conversations.map((conversation) => {
              const otherParticipantId = conversation.participantIds.find(id => id !== currentUser?.uid);
              const otherParticipantName = otherParticipantId 
                ? conversation.participantNames[otherParticipantId] 
                : 'Unknown User';
              
              const unreadCount = typeof conversation.unreadCount === 'object' 
                ? conversation.unreadCount[currentUser?.uid || ''] || 0
                : conversation.unreadCount || 0;
              
              return (
                <div
                  key={conversation.id}
                  className={`p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 ${
                    activeConversation === conversation.id ? 'bg-blue-50' : ''
                  }`}
                  onClick={() => handleSelectConversation(conversation)}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">{otherParticipantName}</h3>
                      {conversation.lastMessage && (
                        <p className="text-sm text-gray-600 truncate mt-1">
                          {conversation.lastMessage}
                        </p>
                      )}
                    </div>
                    
                    <div className="flex flex-col items-end gap-1 ml-2">
                      {conversation.lastMessageTime && (
                        <span className="text-xs text-gray-500 whitespace-nowrap">
                          {formatDate(conversation.lastMessageTime)}
                        </span>
                      )}
                      {unreadCount > 0 && (
                        <span className="bg-red-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                          {unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Chat area - Hidden on mobile when no conversation selected */}
      <div className={`flex-1 flex-col bg-white ${!activeConversation ? 'hidden md:flex' : 'flex'}`}>
        {activeConversation && selectedUser ? (
          <>
            {/* Chat header */}
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center mr-3">
                  <span className="text-red-600 font-semibold">
                    {selectedUser.name.split(' ').map(n => n[0]).join('')}
                  </span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{selectedUser.name}</h3>
                  <p className="text-sm text-gray-500">Online</p>
                </div>
              </div>
            </div>

            {/* Messages area */}
            <div className="flex-1 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <div className="flex justify-center items-center h-full">
                  <div className="text-center">
                    <div className="text-6xl mb-4">💬</div>
                    <p className="text-gray-500">No messages yet. Start a conversation!</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.senderId === currentUser?.uid ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          message.senderId === currentUser?.uid
                            ? 'bg-red-500 text-white'
                            : 'bg-gray-200 text-gray-800'
                        }`}
                      >
                        <p className="break-words">{message.text}</p>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-xs opacity-75">
                            {formatTime(message.timestamp)}
                          </span>
                          {message.senderId === currentUser?.uid && (
                            <span className="text-xs opacity-75 ml-2">
                              {message.read ? '✓✓' : '✓'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Message input */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message..."
                  className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="bg-red-500 text-white px-6 py-2 rounded-lg hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Send
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8">
            <div className="text-center max-w-md">
              <div className="text-6xl mb-6">💬</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Welcome to Messages</h3>
              <p className="text-gray-600 mb-6">
                {conversations.length === 0 
                  ? "Match with other students to start chatting about your modules and study goals."
                  : "Select a conversation from the list to start messaging."
                }
              </p>
              {conversations.length === 0 && (
                <button 
                  onClick={() => window.location.href = '/matches'}
                  className="bg-red-500 text-white px-6 py-2 rounded-lg hover:bg-red-600 transition-colors"
                >
                  Find Study Partners
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}