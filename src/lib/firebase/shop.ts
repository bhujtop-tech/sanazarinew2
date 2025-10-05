
import { db } from '@/lib/firebase';
import { collection, addDoc, deleteDoc, doc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';
import { transformGoogleDriveUrl } from '../utils';

export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  timestamp: Timestamp;
}

export type NewProductData = Omit<Product, 'id' | 'timestamp'> & {
  timestamp: ReturnType<typeof serverTimestamp>;
};

const shopCollection = collection(db, 'shopProducts');

// Add a new product
export async function addProduct(productData: Omit<NewProductData, 'timestamp'>) {
  try {
    const dataToSave: NewProductData = {
      ...productData,
      imageUrl: transformGoogleDriveUrl(productData.imageUrl),
      timestamp: serverTimestamp(),
    };
    const docRef = await addDoc(shopCollection, dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("Error adding product: ", error);
    throw new Error('Failed to add product');
  }
}

// Update an existing product
export async function updateProduct(productId: string, productData: Partial<Omit<Product, 'id' | 'timestamp'>>) {
  try {
    const dataToUpdate = { ...productData };
    if (dataToUpdate.imageUrl) {
        dataToUpdate.imageUrl = transformGoogleDriveUrl(dataToUpdate.imageUrl);
    }
    const productDoc = doc(db, 'shopProducts', productId);
    await updateDoc(productDoc, dataToUpdate);
  } catch (error) {
    console.error("Error updating product: ", error);
    throw new Error('Failed to update product');
  }
}

// Delete a product
export async function deleteProduct(productId: string) {
  try {
    const productDoc = doc(db, 'shopProducts', productId);
    await deleteDoc(productDoc);
  } catch (error) {
    console.error("Error deleting product: ", error);
    throw new Error('Failed to delete product');
  }
}
