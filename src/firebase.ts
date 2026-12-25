import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const communityFirebaseConfig = {
  apiKey: 'AIzaSyB0fmfjqC8aPyOEZxLjk1TfQal_s5xZFAM', authDomain: 'philippusgemeindebie.firebaseapp.com',
  databaseURL: 'https://philippusgemeindebie-default-rtdb.europe-west1.firebasedatabase.app', projectId: 'philippusgemeindebie',
  storageBucket: 'philippusgemeindebie.firebasestorage.app', messagingSenderId: '429968461937', appId: '1:429968461937:web:3c0f654404ec5d0e24cbd0'
};
// The renderer only needs the community realtime database and its anonymous LiveQuiz sign-in.
const namedApp = (name:string, config:object) => getApps().some(a => a.name === name) ? getApp(name) : initializeApp(config, name);
export const communityApp = namedApp('community', communityFirebaseConfig);
export const communityAuth = getAuth(communityApp);
export const communityDatabase = getDatabase(communityApp);
