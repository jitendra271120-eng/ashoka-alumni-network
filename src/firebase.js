import {initializeApp} from 'firebase/app';
import {getAuth} from 'firebase/auth';import {getFirestore} from 'firebase/firestore';import {getFunctions,httpsCallable} from 'firebase/functions';import {getStorage} from 'firebase/storage';
const e=import.meta.env;
export const app=initializeApp({apiKey:e.VITE_FIREBASE_API_KEY,authDomain:e.VITE_FIREBASE_AUTH_DOMAIN,projectId:e.VITE_FIREBASE_PROJECT_ID,storageBucket:e.VITE_FIREBASE_STORAGE_BUCKET,messagingSenderId:e.VITE_FIREBASE_MESSAGING_SENDER_ID,appId:e.VITE_FIREBASE_APP_ID});
export const auth=getAuth(app),db=getFirestore(app),storage=getStorage(app),functions=getFunctions(app,'asia-south1');
export const call=async(name,data={})=>(await httpsCallable(functions,name)(data)).data;

// Safe diagnostic: never print credentials or authentication tokens.
console.info("[AAN Firebase] project:", app.options.projectId, "authDomain:", app.options.authDomain);
