
import { db } from '@/lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';

export interface CrmFolder {
  id: string;
  name: string;
  color: string;
  createdAt: Timestamp;
}

const FOLDERS_COLLECTION = 'crm_folders';

export async function addCrmFolder(name: string, color: string = 'bg-blue-500') {
    try {
        const docRef = await addDoc(collection(db, FOLDERS_COLLECTION), {
            name,
            color,
            createdAt: serverTimestamp()
        });
        return docRef.id;
    } catch (error) {
        console.error("Error adding folder:", error);
        throw error;
    }
}

export async function updateCrmFolder(folderId: string, data: Partial<Omit<CrmFolder, 'id' | 'createdAt'>>) {
    try {
        const folderRef = doc(db, FOLDERS_COLLECTION, folderId);
        await updateDoc(folderRef, data);
    } catch (error) {
        console.error("Error updating folder:", error);
        throw error;
    }
}

export async function deleteCrmFolder(folderId: string) {
    try {
        const folderRef = doc(db, FOLDERS_COLLECTION, folderId);
        await deleteDoc(folderRef);
        // Note: You should also update all leads in this folder to have folderId: null
    } catch (error) {
        console.error("Error deleting folder:", error);
        throw error;
    }
}
