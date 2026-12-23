import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// The AAN production site must never build against the retired Firebase project.
// These are public Firebase Web SDK configuration values, not server secrets.
const expected = {
  "VITE_FIREBASE_API_KEY": "AIzaSyBGtV89_lQ2yQgfahabXXvMsgowazvffSA",
  "VITE_FIREBASE_AUTH_DOMAIN": "ashoka-alumni-network.firebaseapp.com",
  "VITE_FIREBASE_PROJECT_ID": "ashoka-alumni-network",
  "VITE_FIREBASE_STORAGE_BUCKET": "ashoka-alumni-network.firebasestorage.app",
  "VITE_FIREBASE_MESSAGING_SENDER_ID": "431992153019",
  "VITE_FIREBASE_APP_ID": "1:431992153019:web:f770c370a4238bf2991a9e"
};
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_FIREBASE_'), ...process.env };
  const invalid = Object.keys(expected).filter(key => env[key] !== expected[key]);
  if (invalid.length) {
    throw new Error('[AAN Firebase] Missing or incorrect configuration: ' + invalid.join(', ') + '. Update local .env or Vercel Environment Variables for ashoka-alumni-network.');
  }
  return { plugins: [react()] };
});
