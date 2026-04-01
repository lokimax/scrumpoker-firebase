import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { environment } from '../environments/environment';

const firebaseApp = initializeApp(environment.firebase);
export const firestoreDb = getFirestore(firebaseApp);

if (environment.useEmulators) {
    console.log('Using Firestore Emulator (8080)');
    connectFirestoreEmulator(firestoreDb, '127.0.0.1', 8080);
}
