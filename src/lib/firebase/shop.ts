
import { db } from '@/lib/firebase';
import { collection, addDoc, deleteDoc, doc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';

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

export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  price?: number;
  quantity?: number;
  weight?: number;
  unit?: string;
  tag?: string;
  category?: string;
  isFeatured?: boolean;
  timestamp: Timestamp;
  purchasePrice?: number;
  itemCode?: string;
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

// Dynamically managed shop categories
export interface Category {
  id: string;
  name: string;
  timestamp?: Timestamp;
}

export const DEFAULT_CATEGORIES = [
  'Spices & Herbs',
  'Dry Fruits',
  'Apparel & Shawls',
  'Handicrafts',
  'Souvenirs & Decor',
  'Travel Essentials'
];

// Add a dynamic category
export async function addCategory(categoryName: string) {
  try {
    const categoryCollection = collection(db, 'shopCategories');
    const docRef = await addDoc(categoryCollection, {
      name: categoryName,
      timestamp: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding category: ", error);
    throw new Error('Failed to add category');
  }
}

// Delete a category
export async function deleteCategory(categoryId: string) {
  try {
    const categoryDoc = doc(db, 'shopCategories', categoryId);
    await deleteDoc(categoryDoc);
  } catch (error) {
    console.error("Error deleting category: ", error);
    throw new Error('Failed to delete category');
  }
}

// Shop Transactions ledger types and helpers
export interface ShopTransaction {
  id: string;
  type: 'sell' | 'purchase' | 'expense';
  customerName: string;
  amount: number;
  date: string; // YYYY-MM-DD
  remarks?: string;
  tags?: string[];
  timestamp?: Timestamp;
}

// Add a transaction record
export async function addShopTransaction(data: Omit<ShopTransaction, 'id' | 'timestamp'>) {
  try {
    const transactionCollection = collection(db, 'shopTransactions');
    const docRef = await addDoc(transactionCollection, {
      ...data,
      timestamp: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding transaction record: ", error);
    throw new Error('Failed to add transaction');
  }
}

// Delete a transaction record
export async function deleteShopTransaction(transactionId: string) {
  try {
    const transactionDoc = doc(db, 'shopTransactions', transactionId);
    await deleteDoc(transactionDoc);
  } catch (error) {
    console.error("Error deleting transaction record: ", error);
    throw new Error('Failed to delete transaction');
  }
}


