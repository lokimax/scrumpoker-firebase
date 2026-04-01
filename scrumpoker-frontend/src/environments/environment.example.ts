// Copy this to environment.ts and environment.development.ts 
// and fill with your own Firebase Project details.

export const environment = {
  production: true, // set to false for development
  firebase: {
    projectId: 'your-project-id',
    appId: 'your-app-id',
    storageBucket: 'your-storage-bucket.firebasestorage.app',
    apiKey: 'your-api-key',
    authDomain: 'your-auth-domain.firebaseapp.com',
    messagingSenderId: 'your-sender-id'
  },
  useEmulators: false, // set to true for development
  apiUrl: '/api' // Use '/api' for production (Rewrite in firebase.json) 
                // or http://127.0.0.1:5001/[project]/europe-west3/api for dev
};
