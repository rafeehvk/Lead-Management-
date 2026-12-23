import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  RequestModuleType,
  TransportationRequest,
  MaintenanceRequest,
  AssetRequest,
  ItSupportTicket,
} from '../types/requests';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(errInfo.error);
}

const COLLECTION_MAP: Record<RequestModuleType, string> = {
  transportation: 'transportation_requests',
  maintenance: 'maintenance_requests',
  asset: 'asset_requests',
};

const CODE_PREFIX_MAP: Record<RequestModuleType, string> = {
  transportation: 'TRN',
  maintenance: 'MNT',
  asset: 'ARQ',
};

export function generateRequestCode(
  type: RequestModuleType,
  existingCodes: string[]
): string {
  const year = new Date().getFullYear();
  const prefix = `${CODE_PREFIX_MAP[type]}-${year}-`;
  let maxNum = 0;
  for (const code of existingCodes) {
    if (code && code.startsWith(prefix)) {
      const n = parseInt(code.slice(prefix.length), 10);
      if (!Number.isNaN(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}

export function subscribeRequests<
  T extends TransportationRequest | MaintenanceRequest | AssetRequest
>(
  type: RequestModuleType,
  onData: (items: T[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const colName = COLLECTION_MAP[type];
  const q = query(collection(db, colName), orderBy('createdAt', 'desc'), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => ({
        ...(d.data() as T),
        id: d.id,
      }));
      onData(rows);
    },
    (error) => {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(
        'Firestore Error:',
        JSON.stringify({
          error: msg,
          operationType: OperationType.LIST,
          path: colName,
        })
      );
      if (onError) onError(msg);
    }
  );
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const cleaned: Partial<T> = {};
  for (const key of Object.keys(obj) as Array<keyof T>) {
    if (obj[key] !== undefined) {
      cleaned[key] = obj[key];
    }
  }
  return cleaned;
}

export async function createRequest<
  T extends TransportationRequest | MaintenanceRequest | AssetRequest
>(type: RequestModuleType, item: T): Promise<void> {
  const colName = COLLECTION_MAP[type];
  const docPath = `${colName}/${item.id}`;
  try {
    await setDoc(doc(db, colName, item.id), stripUndefined(item as unknown as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateRequest<
  T extends TransportationRequest | MaintenanceRequest | AssetRequest
>(type: RequestModuleType, id: string, updates: Partial<T>): Promise<void> {
  const colName = COLLECTION_MAP[type];
  const docPath = `${colName}/${id}`;
  try {
    await updateDoc(
      doc(db, colName, id),
      stripUndefined({
        ...updates,
        updatedAt: new Date().toISOString(),
      } as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteRequest(
  type: RequestModuleType,
  id: string
): Promise<void> {
  const colName = COLLECTION_MAP[type];
  const docPath = `${colName}/${id}`;
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

const IT_SUPPORT_COLLECTION = 'it_support_tickets';

export function generateItSupportRef(prefix: string, existingRefs: string[]): string {
  const year = new Date().getFullYear();
  const fullPrefix = `${prefix}-${year}-`;
  let maxNum = 0;
  for (const ref of existingRefs) {
    if (ref && ref.startsWith(fullPrefix)) {
      const n = parseInt(ref.slice(fullPrefix.length), 10);
      if (!Number.isNaN(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return `${fullPrefix}${String(maxNum + 1).padStart(3, '0')}`;
}

export function subscribeItSupportTickets(
  onData: (items: ItSupportTicket[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const q = query(collection(db, IT_SUPPORT_COLLECTION), orderBy('createdAt', 'desc'), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => ({
        ...(d.data() as ItSupportTicket),
        id: d.id,
      }));
      onData(rows);
    },
    (error) => {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(
        'Firestore Error:',
        JSON.stringify({
          error: msg,
          operationType: OperationType.LIST,
          path: IT_SUPPORT_COLLECTION,
        })
      );
      if (onError) onError(msg);
    }
  );
}

export async function createItSupportTicket(ticket: ItSupportTicket): Promise<void> {
  const docPath = `${IT_SUPPORT_COLLECTION}/${ticket.id}`;
  try {
    await setDoc(
      doc(db, IT_SUPPORT_COLLECTION, ticket.id),
      stripUndefined(ticket as unknown as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateItSupportTicket(
  id: string,
  updates: Partial<ItSupportTicket>
): Promise<void> {
  const docPath = `${IT_SUPPORT_COLLECTION}/${id}`;
  try {
    await updateDoc(
      doc(db, IT_SUPPORT_COLLECTION, id),
      stripUndefined({
        ...updates,
        updatedAt: new Date().toISOString(),
      } as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteItSupportTicket(id: string): Promise<void> {
  const docPath = `${IT_SUPPORT_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, IT_SUPPORT_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
