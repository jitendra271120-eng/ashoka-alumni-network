# V4 update — Poppins and admin deletion

This version combines V3 manual verification and the employer-section redesign. The font is loaded via Google Fonts; sans-serif is the fallback if the font network is blocked. All existing Firebase collections and web configuration are preserved. No secrets or node_modules are bundled.

## Upgrade
Copy the contents over the existing repository (keep `.git`, your local `.env` and `functions/.env`). Back up Firestore records before using permanent Delete actions. Run `npm ci`, `npm run build`, then `cd functions`, `npm ci`, `cd ..`. Deploy Firestore and Storage rules with `firebase deploy --only firestore:rules,storage --project ashoka-alumni-network`, and functions with `firebase deploy --only functions:ashoka-alumni --project ashoka-alumni-network`. Commit/push to the connected GitHub main branch. Retain the existing Brevo secret.

## Delete safeguards
- Academic records cannot be deleted while child options or student references exist. Deactivate instead.
- Admin deletion of a member submission also removes its linked published post, if approved, and cancels its active campaign. Email already sent cannot be recalled.
- User deletion is for students only; admin accounts are managed in Firebase Console. Auth account and private profile, requests, submissions, feedback answers and rate limits are removed. Published posts and email logs are retained. A minimal deleted-UID marker in aan_users prevents stale sessions from recreating the account. If cleanup fails, retry via Users.
- Close feedback forms before deleting them. Deleting a form deletes its responses; campaign history stays available. Individual response deletion allows resubmission while the form is open.
- Active email campaigns must be canceled before deletion; in-flight sends/logs cannot be deleted. Retain logs for audit as needed.
- The overview is a statistics/initialization page, not a record list.

# Ashoka Alumni Network — V3

Updated from the supplied `ashoka-alumni(1).zip`. Existing public website, Poppins font, red/black/white design, Firebase role switching, member posts, moderation and Brevo alerts are retained. New features: admin-managed academic hierarchy, registration dropdowns, required profile completion, filtered student CSV exports, feedback builder, secure submissions and feedback email invitations.

## 1. Install and test on your computer

Node.js 22 recommended. Make a backup of the existing repository (especially its `functions/.env`). Copy the contents of this ZIP's `ashoka-alumni` folder into your existing repository, preserving its `.git` folder and your private backend environment. Do not copy old `node_modules` or `dist` from another OS.

```powershell
npm ci
npm run build
node --test tests/validation.test.mjs
npm run dev
```

If your existing dependency directory is damaged, delete `node_modules` first. `npm ci` installs from the lockfile. The archive excludes `node_modules`, `dist`, `.git`, service-account credentials and private environment files. A new repository is unnecessary.

### Firebase web configuration and Vercel

This release intentionally uses the six **public Firebase web SDK values** from `src/firebase-config.js`. The file is versioned with the frontend. It always targets `ashoka-alumni-network`, including on Vercel. The old build-time environment comparison has been removed, so stale Vercel `VITE_FIREBASE_*` settings cannot cause a failed build or override this project's values. Update this single file if changing Firebase projects in the future. `.env.example` is retained for reference; no frontend `.env` is required by this version. Never put a Brevo key or service account private key in this file or the frontend.

The screenshot showed only `npm run build exited with 1`, not the detailed fatal error. The old strict Vite environment comparison was a possible cause, not a confirmed diagnosis. The uploaded project also contained Windows-specific native dependencies, so this archive requires a clean install. Its lockfiles include Linux optional dependency entries for Rollup and esbuild.

## 2. Deploy Firebase backend (required before using the new modules)

Use the dedicated Firebase project `ashoka-alumni-network`. Enable Email/Password Authentication, Firestore, Blaze billing, Cloud Storage and the Vercel authorized domain `aan-pi.vercel.app`. Add `localhost` as an authorized domain if required for your local auth flow.

```powershell
firebase login
firebase use ashoka-alumni-network
firebase deploy --only firestore:rules,storage --project ashoka-alumni-network
```

Allow the cross-service Storage IAM role if prompted. The rules protect admin-only academic edits and server-side writes, permit public reads of published website posts and academic choices, and permit users to read their own role, profile and feedback responses. The only client writes permitted are creation of one's own student role and updating one's own valid registration academic choices, never role changes.

Configure Brevo in this Firebase project if not done already:

```powershell
firebase functions:secrets:set AAN_BREVO_API_KEY --project ashoka-alumni-network
```

Keep your existing `functions/.env` if it contains the correct settings, or copy `functions/.env.example` to `functions/.env`. Set `AAN_SENDER_EMAIL` to your verified Brevo sender and `AAN_SITE_URL=https://aan-pi.vercel.app` (or the actual production URL). Do not commit the private file. Deploy:

```powershell
cd functions
npm ci
cd ..
firebase deploy --only functions:ashoka-alumni --project ashoka-alumni-network
firebase functions:list --project ashoka-alumni-network
```

The scheduled `aanProcessEmails` worker is shared by post alerts and feedback invitations. It runs every 15 minutes and retains the existing daily quota (default 250 attempts/day; capped at 300) and individual send records. Verify that the scheduler, sender and API secret are working in the actual project. Blaze services may incur charges.

## 3. First admin

Create an account with an email you control. If academic options do not exist, use Firebase Authentication → Users → Add user, then sign in via /account. In Firestore → aan_users/{AUTH_UID}, set email (string) to the account email, role (string) to admin, and verificationStatus (string) to verified. The document ID must exactly match the Authentication UID. If an existing document already exists, edit the two fields instead. New registrations create a student record with verificationStatus: pending. The manual status is an application-level approval alternative to native Firebase Authentication email verification; it does not alter Firebase Auth's emailVerified field. An authorized console operator must independently confirm account ownership before manual approval. Existing native-email-verified accounts keep access; changing manual status back to pending removes manual approval only, not native verification. Changing role to student removes admin access. No Cloud Shell or custom claims are required for account approval. The existing alumni profile review is separate. The email worker still requires actual Firebase email verification and opt-in before sending bulk invitations or alerts. Deploy updated frontend, Firestore rules, Storage rules and Functions once before using this field.

## 4. Academic setup and profiles

Before accepting registrations, go to Admin → Academic setup. Create a Session (e.g. 2022–2026), then its Department (e.g. B.Tech), then its Branch (e.g. CSE). Repeat for other cohorts. A department/branch belongs to its specific parent; use General if no branch specialization applies. Administrators may rename or deactivate records without deleting history. Inactive parents prevent new choices. For a new registration, the three dependent selections are required and stored against the user UID; only active options are allowed. On first verified login, a student sees a profile completion prompt with the registration selections prefilled. Required profile data: name, roll, phone, session, department, branch, passing year, current city, employment status; company/designation required if employed/self-employed, LinkedIn optional, email from Authentication. Existing profiles remain intact but must complete the new fields. A change to key academic identity fields returns the profile to pending for review. An approved completed profile is required for member posts; verified completed student profiles may respond to feedback even while pending alumni review. Students can still view public pages. The account page also provides a standalone unsubscribe action.

## 5. Feedback forms

Admin → Feedback forms. Add up to 30 questions, using short/long text, number, date, email, dropdown, radio, multiple choice, or 1–5 rating. Change the order, choices, required flags and title/description. Save drafts and edit them, or Publish & email alumni. Published forms are immutable to preserve response schemas; duplicate a form for a new version, or close it to stop submissions and cancel unsent invitations. The student dashboard shows published forms and submission status. Each user may submit once per form; the backend validates every answer and records the respondent's registered profile details. Direct URL: `https://aan-pi.vercel.app/feedback/{formId}`. A signed-out user signs in, verifies email and completes the profile if needed before returning to the form. Admin can view responses, copy links and export responses as Excel-compatible CSV.

Publishing creates a feedback email campaign in the same Firestore transaction. The existing scheduled worker sends the direct form link to verified, opted-in student/alumni accounts with completed profiles when processed, including those whose alumni review is pending. Incomplete, unverified, opted-out, disabled or admin accounts are excluded. This is not an instantaneous bulk send; monitor Email campaigns and Brevo logs. Existing normal post alerts continue to require an approved opted-in profile. No actual emails were sent during development.

## 6. Student exports

Admin → Alumni. Filter by dependent Session → Department → Branch, Passing year, profile/review status and free-text search. The export matches visible records, including registered students without submitted profiles (when no excluding filter is applied); administrators are excluded. Exports are UTF-8 BOM CSV files that open in Excel; CSV formula injection prefixes are escaped. Academic labels in exports use the current master names when IDs are available. Older profiles without IDs remain visible as legacy records until updated.

## 7. Push to existing GitHub/Vercel

Verify `npm run build` locally before pushing. In the existing Git repository:

```powershell
git status
git add src functions/index.js functions/.env.example firestore.rules storage.rules firebase.json .firebaserc vite.config.js package.json package-lock.json functions/package.json functions/package-lock.json README.md tests .gitignore .env.example vercel.json public index.html
git commit -m "AAN V3 feedback forms and academic profile management"
git push origin main
```

Do not commit backend `.env` or Brevo keys. Vercel should build the new `main` commit with Vite, `npm run build`, output `dist`, and Node 22. If needed, Redeploy the new commit without using the old build cache. Old `VITE_FIREBASE_*` variables can be removed since this version uses `src/firebase-config.js`. Verify F12 Console shows `[AAN Firebase] project: ashoka-alumni-network`. Vercel deploys only the frontend; backend deploy commands above are mandatory. No Firebase data migration is performed by this update.

## 8. Validation and production acceptance

Passed: syntax parsing, JSX transpilation, identifier and external import checks, Node backend import, six feedback validation tests. The Linux Vite build could not be completed in the development environment: the uploaded node_modules contains Windows native binaries and npm registry DNS is unavailable. Firebase rules emulator, authenticated browser flows, email sending, and Vercel live deployment were not executed. Run `npm ci` and `npm run build` locally, deploy, then verify registration, profile completion, admin promotion/demotion, admin-only academic changes, feedback draft/publish/close, emailed link, one-response-per-user, student filtering, CSV download, old post moderation, and the email queue. If Vercel fails, provide the last fatal error lines from Build Logs rather than only the summary. Do not make rules publicly writable.

All application collection names retain `aan_`. New: `aan_academics`, `aan_feedback_forms`, `aan_feedback_responses`. Existing: `aan_users`, `aan_alumni`, `aan_posts`, `aan_submissions`, `aan_requests`, `aan_campaigns`, `aan_email_jobs`, `aan_email_quota`, `aan_settings`, `aan_limits`. Storage: `aan_media/`.
