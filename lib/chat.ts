import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  updateDoc,
  doc,
  getDocs,
  setDoc,
  serverTimestamp,
  increment  // Add this import
} from 'firebase/firestore';
import { db } from './firebase';
import { getDoc } from 'firebase/firestore/lite';

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  receiverName: string;
  text: string;
  timestamp: Date;
  read: boolean;
  conversationId: string;  // Add this field to match your structure
  unreadCount: number | { [userId: string]: number }; // Fixed: allow both types
}

export interface Conversation {
  id: string;
  participantIds: string[];
  participantNames: { [key: string]: string };
  lastMessage?: string;
  lastMessageTime?: Date;
  unreadCount: number;
}

export const getOrCreateConversation = async (
  user1Id: string, 
  user1Name: string, 
  user2Id: string, 
  user2Name: string
): Promise<string> => {
  const conversationId = [user1Id, user2Id].sort().join('_');
  
  try {
    // Check if conversation document exists
    const conversationRef = doc(db, 'conversations', conversationId);
    const conversationSnap = await getDoc(conversationRef);
    
    if (!conversationSnap.exists()) {
      // Create conversation document
      await setDoc(conversationRef, {
        participantIds: [user1Id, user2Id],
        participantNames: {
          [user1Id]: user1Name,
          [user2Id]: user2Name
        },
        createdAt: serverTimestamp(),
        lastMessage: '',
        lastMessageTime: serverTimestamp(),
        unreadCount: 0
      });
    }
    
    return conversationId;
  } catch (error) {
    console.error('Error creating conversation:', error);
    throw error;
  }
};

export const sendMessage = async (
  senderId: string, 
  senderName: string,
  receiverId: string, 
  receiverName: string,
  text: string
) => {
  try {
    const conversationId = [senderId, receiverId].sort().join('_');
    
    const messageData = {
      senderId,
      senderName,
      receiverId,
      receiverName,
      text,
      conversationId, // Add this field
      timestamp: serverTimestamp(),
      read: false
    };

    // Add to chats collection
    await addDoc(collection(db, 'chats'), messageData);
    
    // Update conversation last message
    const conversationRef = doc(db, 'conversations', conversationId);
    await updateDoc(conversationRef, {
      lastMessage: text,
      lastMessageTime: serverTimestamp(),
      [`unreadCount.${receiverId}`]: increment(1)
    });
    
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
};

export const subscribeToChat = (
  userId: string, 
  otherUserId: string, 
  callback: (messages: Message[]) => void
) => {
  const conversationId = [userId, otherUserId].sort().join('_');
  
  const q = query(
    collection(db, 'chats'),
    where('conversationId', '==', conversationId),
    orderBy('timestamp', 'asc')
  );
  
  return onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        timestamp: data.timestamp?.toDate() || new Date()
      } as Message;
    });
    callback(messages);
  });
};

export const markMessagesAsRead = async (userId: string, otherUserId: string) => {
  try {
    const conversationId = [userId, otherUserId].sort().join('_');
    const q = query(
      collection(db, 'chats'),
      where('conversationId', '==', conversationId),
      where('receiverId', '==', userId),
      where('read', '==', false)
    );

    const querySnapshot = await getDocs(q); // Fixed: getDocs instead of getDoc
    
    // Update all unread messages
    const updatePromises = querySnapshot.docs.map(async (messageDoc) => { // Fixed: docs instead of dgc
      const messageRef = doc(db, 'chats', messageDoc.id);
      await updateDoc(messageRef, { read: true });
    });

    await Promise.all(updatePromises);

    // Reset unread count for this user in conversation
    const conversationRef = doc(db, 'conversations', conversationId);
    await updateDoc(conversationRef, {
      [`unreadCount.${userId}`]: 0 // Fixed: template literal syntax
    });
    
  } catch (error) {
    console.error('Error marking messages as read:', error);
  }
};

// Additional utility function to get user's conversations
export const subscribeToUserConversations = (
  userId: string, 
  callback: (conversations: Conversation[]) => void
) => {
  const q = query(
    collection(db, 'conversations'),
    where('participantIds', 'array-contains', userId)
  );
  
  return onSnapshot(q, (snapshot) => {
    const conversations = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        lastMessageTime: data.lastMessageTime?.toDate() || new Date()
      } as Conversation;
    });
    callback(conversations);
  });
};