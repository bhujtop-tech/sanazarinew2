
import { db } from '@/lib/firebase';
import { collection, addDoc, deleteDoc, doc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';

// Define the Notification type for the App
export interface AppNotification {
  id: string;
  title: string;
  description: string;
  timestamp: Date;
}

// Type for data being added (without ID and with server timestamp)
export type NewNotificationData = {
  title: string;
  description: string;
  timestamp: ReturnType<typeof serverTimestamp>;
};

const notificationsCollection = collection(db, 'notifications');

// Add a new notification
export async function addNotification(notificationData: Omit<NewNotificationData, 'timestamp'>) {
  try {
    const dataToSave: NewNotificationData = {
      ...notificationData,
      timestamp: serverTimestamp(),
    };
    const docRef = await addDoc(notificationsCollection, dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("Error adding notification: ", error);
    throw new Error('Failed to add notification');
  }
}

// Update an existing notification
export async function updateNotification(notificationId: string, notificationData: Partial<Omit<AppNotification, 'id' | 'timestamp'>>) {
  try {
    const notificationDoc = doc(db, 'notifications', notificationId);
    await updateDoc(notificationDoc, notificationData);
  } catch (error) {
    console.error("Error updating notification: ", error);
    throw new Error('Failed to update notification');
  }
}

// Delete a notification
export async function deleteNotification(notificationId: string) {
  try {
    const notificationDoc = doc(db, 'notifications', notificationId);
    await deleteDoc(notificationDoc);
  } catch (error) {
    console.error("Error deleting notification: ", error);
    throw new Error('Failed to delete notification');
  }
}
