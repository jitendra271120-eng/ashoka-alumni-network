// Optional trusted-terminal helper. Firebase Console role editing is sufficient.
import {initializeApp,applicationDefault} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
const [email,action='grant']=process.argv.slice(2);
if(!email||!['grant','revoke'].includes(action)){console.error('Usage: node set-admin.mjs email grant|revoke');process.exit(1)}
initializeApp({credential:applicationDefault(),projectId:'ashoka-alumni-network'});
const user=await getAuth().getUserByEmail(email);const db=getFirestore();
await db.collection('aan_users').doc(user.uid).set({email:user.email.toLowerCase(),role:action==='grant'?'admin':'student',updatedAt:FieldValue.serverTimestamp()},{merge:true});
console.log('AAN Firestore role updated. Verify email and open /admin/login.');
