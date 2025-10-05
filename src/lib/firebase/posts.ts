
import { db } from '@/lib/firebase';
import { collection, addDoc, deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';

function transformGoogleDriveUrl(url: string): string {
  if (!url || !url.includes('drive.google.com')) {
    return url;
  }
  const regex = /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/;
  const match = url.match(regex);
  if (match && match[1]) {
    const fileId = match[1];
    return `https://lh3.googleusercontent.com/d/${fileId}`;
  }
  return url;
}

// Define the Post type for the App
export interface Post {
  id: string;
  username: string;
  userAvatar: string;
  location: string;
  caption: string;
  imageUrl?: string;
  youtubeUrl?: string;
  imageHint?: string;
  timestamp: Date;
  isPinned?: boolean;
  poll?: {
    question: string;
    options: { text: string; votes: number }[];
  };
  likes: number;
  loves: number;
  dislikes: number;
  comments?: number;
}

// Type for data being added (without ID and with server timestamp)
export type NewPostData = Omit<Post, 'id' | 'timestamp'> & {
  timestamp: ReturnType<typeof serverTimestamp>;
};

const postsCollection = collection(db, 'posts');

// Add a new post
export async function addPost(postData: Omit<NewPostData, 'timestamp' | 'likes' | 'loves' | 'dislikes' | 'comments'>) {
  try {
    const dataToSave: NewPostData = {
      ...postData,
      imageUrl: postData.imageUrl ? transformGoogleDriveUrl(postData.imageUrl) : undefined,
      likes: 20,
      loves: 0,
      dislikes: 0,
      comments: 0,
      isPinned: false,
      timestamp: serverTimestamp(),
    };
    const docRef = await addDoc(postsCollection, dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("Error adding post: ", error);
    throw new Error('Failed to add post');
  }
}

// Update a post (e.g., for poll votes or reactions)
export async function updatePost(postId: string, dataToUpdate: Partial<Post>) {
  try {
    const postDoc = doc(db, 'posts', postId);
    const updateData = { ...dataToUpdate };
    if (updateData.imageUrl) {
        updateData.imageUrl = transformGoogleDriveUrl(updateData.imageUrl);
    }
    await updateDoc(postDoc, updateData);
  } catch (error) {
    console.error("Error updating post: ", error);
    throw new Error('Failed to update post');
  }
}

// Delete a post
export async function deletePost(postId: string) {
  try {
    const postDoc = doc(db, 'posts', postId);
    await deleteDoc(postDoc);
  } catch (error) {
    console.error("Error deleting post: ", error);
    throw new Error('Failed to delete post');
  }
}
