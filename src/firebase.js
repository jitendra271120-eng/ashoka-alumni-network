import {initializeApp} from 'firebase/app';
import {getAuth} from 'firebase/auth';import {getFirestore} from 'firebase/firestore';import {getFunctions,httpsCallable} from 'firebase/functions';import {getStorage} from 'firebase/storage';
import firebaseConfig from './firebase-config.js';
export const app=initializeApp(firebaseConfig);
export const auth=getAuth(app),db=getFirestore(app),storage=getStorage(app),functions=getFunctions(app,'asia-south1');
export const call=async(name,data={})=>(await httpsCallable(functions,name)(data)).data;

// Safe diagnostic: never print credentials or authentication tokens.
console.info("[AAN Firebase] project:", app.options.projectId, "authDomain:", app.options.authDomain);
