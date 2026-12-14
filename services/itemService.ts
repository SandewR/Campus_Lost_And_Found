import {
  deleteDoc,
  doc,
  updateDoc,
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import { getDb } from '../config/firebaseConfig';

export type ItemStatus = 'Lost' | 'Found';

export interface ItemInput {
  title: string;
  location: string;
  contact: string;
  status: ItemStatus;
}
export interface LostFoundItem extends ItemInput {
  id: string;
  createdAt?: Timestamp | null;
}

export function subscribeToItems(
  onData: (items: LostFoundItem[]) => void,
  onError: (error: Error) => void
) {
  const itemsQuery = query(
    collection(getDb(), 'lost_items'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    itemsQuery,
    (snapshot) => {
      const items = snapshot.docs.map((record) => ({
        ...(record.data() as Omit<LostFoundItem, 'id'>),
        id: record.id,
      }));

      onData(items);
    },
    onError
  );
}

export async function addItem({
  title,
  location,
  contact,
  status,
}: ItemInput): Promise<string> {
  const itemsCollection = collection(getDb(), 'lost_items');
  const newItem = await addDoc(itemsCollection, {
    title: title.trim(),
    location: location.trim(),
    contact: contact.trim(),
    status,
    createdAt: serverTimestamp(),
  });

  return newItem.id;
}
export async function updateItem(
  id: string,
  { title, location, contact, status }: ItemInput
): Promise<void> {
  const itemRef = doc(getDb(), 'lost_items', id);

  await updateDoc(itemRef, {
    title: title.trim(),
    location: location.trim(),
    contact: contact.trim(),
    status,
  });
}

export async function toggleItemStatus(
  id: string,
  currentStatus: ItemStatus
): Promise<void> {
  const itemRef = doc(getDb(), 'lost_items', id);

  const nextStatus: ItemStatus =
    currentStatus === 'Lost' ? 'Found' : 'Lost';

  await updateDoc(itemRef, {
    status: nextStatus,
  });
}
export async function deleteItem(id: string): Promise<void> {
  const itemRef = doc(getDb(), 'lost_items', id);

  await deleteDoc(itemRef);
}