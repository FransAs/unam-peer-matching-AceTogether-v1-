import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export interface GroupMessage {
  id: string;
  groupId: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: Date;
}

export const sendGroupMessage = async (
  groupId: string,
  senderId: string,
  senderName: string,
  text: string
) => {
  await addDoc(collection(db, 'groups', groupId, 'groupMessages'), {
    senderId,
    senderName,
    text,
    timestamp: serverTimestamp()
  });
};

export const subscribeToGroupChat = (
  groupId: string,
  callback: (messages: GroupMessage[]) => void
) => {
  const q = query(
    collection(db, 'groups', groupId, 'groupMessages'),
    orderBy('timestamp', 'asc')
  );

  return onSnapshot(q, (snapshot) => {
    const msgs = snapshot.docs.map(d => {
      const data = d.data() as any;
      return {
        id: d.id,
        groupId,
        senderId: data.senderId,
        senderName: data.senderName,
        text: data.text,
        timestamp: data.timestamp?.toDate() || new Date()
      } as GroupMessage;
    });
    callback(msgs);
  });
};