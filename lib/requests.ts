
import { collection, addDoc, updateDoc, doc, getDocs, query, where, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface Request {
  id: string;
  senderId: string;
  receiverId: string;
  status: 'pending' | 'accepted' | 'rejected';
  message?: string;
  createdAt: Date;
}

export const sendRequest = async (senderId: string, receiverId: string, message?: string) => {
  try {
    const requestRef = await addDoc(collection(db, 'requests'), {
      senderId,
      receiverId,
      status: 'pending',
      message,
      createdAt: new Date()
    });
    return requestRef.id;
  } catch (error) {
    console.error('Error sending request:', error);
    throw error;
  }
};

export const respondToRequest = async (requestId: string, status: 'accepted' | 'rejected') => {
  try {
    await updateDoc(doc(db, 'requests', requestId), {
      status,
      respondedAt: new Date()
    });
  } catch (error) {
    console.error('Error responding to request:', error);
    throw error;
  }
};