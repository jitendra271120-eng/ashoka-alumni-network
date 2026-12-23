# AAN V3 – manual account approval update

Apply to Ashoka Alumni Network V3. Copy all files in this patch to the corresponding paths in your existing repository. Keep .git and functions/.env. No Firebase web configuration is changed.

Deploy the changed permissions and functions once:

```
firebase deploy --only firestore:rules,storage --project ashoka-alumni-network
firebase deploy --only functions:ashoka-alumni --project ashoka-alumni-network
npm run build
git add src/main.jsx src/feedback.jsx functions/index.js firestore.rules storage.rules tests/account-verification.test.mjs README.md MANUAL-VERIFICATION.md
git commit -m "Add protected manual account verification"
git push origin main
```

If prompted, grant the Storage cross-service IAM permission. Functions require your already-configured Brevo secret and sender parameters. No new dependencies were added.

## Create your first admin
1. Firebase Authentication > Users > Add user (use your own email and strong password). If the account already exists, reuse it. Copy the Authentication UID.
2. Firestore > Data > aan_users > document with that exact UID. Create if missing. Add email (string, same email as Authentication), role (string, admin), verificationStatus (string, verified). Do not overwrite other fields.
3. Open https://aan-pi.vercel.app/account and sign in. Verified admin accounts redirect to /admin. After deployment, online role/status changes are detected by the account listener; sign out/in if necessary.
4. New student registrations use role: student and verificationStatus: pending. For manual approval, edit verificationStatus to verified in the console. Students cannot change either protected field themselves. Existing verified Firebase Auth accounts still work without this new field.

Manual verification authorizes the AAN application only; it does not set Firebase Auth emailVerified or prove mailbox ownership. Only approve accounts you have independently verified. Setting verificationStatus to pending removes manual approval, but native email verification remains an alternative. Demote admin access by changing role to student. Alumni profile completion and approval remain separate. Automatic Brevo campaigns still require real Firebase email verification and opt-in, per V3 policy.

## Validation
JavaScript syntax and TypeScript JSX transpilation passed. Eleven pure validation tests passed (six previous feedback tests and five new verification tests). Full Vite build, security rules compilation/emulator, deployed functions and live email/browser testing have not been performed in this environment. Run npm run build locally and check Firebase/Vercel deployment logs.
