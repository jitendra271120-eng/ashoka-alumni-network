# Ashoka Alumni Network (AAN)

React/Vite + Firebase Authentication, Firestore, Storage and Cloud Functions (asia-south1) + Brevo. Red/black/white design, Archivo typography, supplied AAN logo. This is source code, not a deployed website. No real emails have been sent.

## 1. Start locally

Prerequisites: Node.js 22, npm, Firebase CLI, and access to the Firebase project `universal-9b6da`. The ZIP includes `.env` with your Firebase WEB configuration, plus `.env.example` for deployment. This browser configuration is not an admin credential. Never put Brevo or service account credentials in a `VITE_` variable.

```bash
npm install
npm run dev
```

Open the localhost URL printed by Vite. The public homepage has sourced starter content and photos loaded from Ashoka's official sites, with a neutral fallback if remote images fail. Backend actions require deployed functions and rules. To build: `npm run build`.

## 2. Firebase console setup

1. Select project `universal-9b6da` in https://console.firebase.google.com/ .
2. Authentication > Sign-in method: enable Email/Password. Under Settings > Authorized domains, add `localhost` for testing if needed and your exact Vercel hostname for production. Configure the verification/reset email templates as appropriate for the shared project. Firebase sends these verification emails, not Brevo.
3. Ensure default Firestore and the supplied Storage bucket exist. Blaze is required for Functions and Storage. Enable the necessary APIs as prompted during deployment, including Cloud Scheduler and Secret Manager. Set billing budget alerts (alerts are not spending caps).
4. Install the CLI: `npm install -g firebase-tools`, then `firebase login`, `firebase use universal-9b6da`.

### IMPORTANT: existing Firebase project

This app uses `aan_` collections, `aan_media/` Storage paths, `aan_users/{UID}.role` Firestore role, and `aan*` functions under codebase `ashoka-alumni`. It does not intentionally change existing collections or role claims of other applications. However, Firestore and Storage rules are project-wide. **Do not blindly deploy the provided standalone rules to a project that has other apps.**

Replace the OLD AAN-specific rule function and match blocks with the NEW AAN function and match blocks in the supplied rules. Keep unrelated rules for other apps. Do not leave the old custom-claim AAN rules in place alongside the new rules. When publishing Storage rules, enable Storage-to-Firestore permissions if Firebase prompts you. Back up old rules first. Ensure no broad wildcard rule grants AAN private reads or writes, since overlapping allows are ORed. Test with a non-admin account and existing applications. Deploy merged rules in the Firebase Console or from the CLI after merging. Only for a new isolated project, or after merging into the supplied files:

```bash
firebase deploy --only firestore:rules,storage --project universal-9b6da
```

Do not grant public write access. All application database writes use validated callable functions.

## 3. Brevo and cloud functions

1. Create a Brevo account at https://www.brevo.com/ . Verify an approved sender email/domain; configure DKIM/SPF/DMARC as directed. Obtain a Brevo API key. Confirm that your account permits the intended opted-in alumni notifications and sending quota. The implementation uses the transactional send endpoint for individual opted-in post alerts. If Brevo requires a marketing campaign product for your use case, switch the sending integration before bulk use.
2. From project root:

```bash
firebase functions:secrets:set AAN_BREVO_API_KEY --project universal-9b6da
cd functions
npm install
cd ..
```

Paste the real key only into the CLI prompt. Copy `functions/.env.example` to `functions/.env` and replace the sender and site values. Example:

```dotenv
AAN_SENDER_EMAIL=your-verified-sender@your-college-domain.example
AAN_SENDER_NAME=Ashoka Alumni Network
AAN_SITE_URL=https://your-real-alumni-domain.vercel.app
AAN_DAILY_EMAIL_LIMIT=250
```

Do not leave example values in production. If the final domain is unknown, deploy the frontend first, then set the actual domain and deploy functions. Deploy only this project's codebase:

```bash
firebase deploy --only functions:ashoka-alumni --project universal-9b6da
```

Functions use Node 22 and region asia-south1. The scheduler runs every 15 minutes. First publication of a post (with notifications enabled) atomically creates an email campaign. The worker pages through approved members and checks verified Firebase Auth, opt-in, current email and audience before reserving a send. A Firestore transaction reserves daily attempts and a deterministic recipient job. Default 250 attempts per UTC day (max 300, leave margin for other sends), max 25 per invocation, one recipient per message. Adjust to your actual provider allowance and reset time, especially if Brevo is shared. 401/403/429 are deferred for the next execution; ambiguous responses are marked uncertain and not resent automatically. A canceled campaign stops subsequent reservations, not sends already in progress. Campaign membership is evaluated as the worker progresses, not a frozen snapshot. A completed campaign means processing finished, not inbox delivery. Brevo accepted status is not delivery confirmation. Check provider logs for bounces, complaints, unsubscribes and uncertain sends; webhook-based inbox delivery and suppression synchronization are not implemented. The account preference page allows users to opt out; review whether institutional/legal requirements demand a one-click unsubscribe endpoint before launch. No alerts are sent for seed posts.

## 4. Separate administrator account (no custom claims or private key required)

1. Firebase Console → Authentication → Users → Add user. Create a separate institution-controlled administrator email with a strong unique password. Do not use the existing alumni account.
2. Copy that Authentication user's UID. In Firestore → Data → Start collection, create `aan_users` (or open it if it already exists). Add a document with **Document ID = the exact Auth UID**. Add field `role` (string) = `admin`, and optionally field `email` (string) = the administrator email. Save. If a document already exists, simply edit its role. Do not use an auto-generated document ID or the email address as document ID.
3. Open `/admin/login`. Sign out of any existing alumni session, then sign in as the separate administrator. If the email is not verified, click Send verification email, open the link in the inbox, then click I have verified my email. The dashboard opens at `/admin` after role recognition.
4. To revoke admin access, edit the role in Firestore to `student` or delete the role document. Existing sessions subscribe to the role document and admin server calls/rules check it. A missing role document can be recreated as `student` on the next verified sign-in. No self-service role writes are allowed. Do not change unrelated account claims. Old `aanAdmin` custom claims are no longer consulted by AAN; the old claim helper has been replaced with an optional Firestore role helper. No custom claims or service-account JSON are needed for console setup.
5. New verified users automatically receive an `aan_users/{UID}` record with `role: student` through `aanEnsureUser`. Existing verified alumni get this role record on sign-in; their `aan_alumni` profiles are retained without migration. Existing administrators need a new role document or role update in Firestore; old claims alone no longer grant AAN access. Admins do not need an alumni profile.

Import official starter content in Admin > Overview only if it was not previously initialized.

### Member contributions

- Approved alumni with verified email and role `student` or `alumni` can open `/submit-post` or My Account → My posts; the stories page links to this form.
- Supported categories: stories, news, events, jobs/internships, gallery. A post has a title, text, optional subtitle/date/venue, optional public HTTPS image link and related link. Member direct image file upload is not included; admins retain file upload capability for published posts.
- Pending/rejected submissions can be edited or deleted by their own author; rejected posts include the reason. Resubmission returns a post to pending. Approved posts appear publicly with the contributor name, department and batch. Admins can edit/delete the resulting published post via Posts. Deleting/unpublishing a public post does not remove the historic submission approval record.
- Admin → Member submissions: review text/links, reject with a reason or approve & publish. Email alerts default on, can be unchecked. Publication and optional campaign creation are transactional. No email is queued when a student submits or edits a pending post. The existing Brevo worker sends to eligible approved opted-in members, not all Firebase Auth accounts.
- Admin → Users displays registered role records. Role changes are reserved for project owners via the console. Admin and alumni accounts share the same Firebase Authentication tenant/session on a browser; use a separate browser profile if both must stay signed in simultaneously.
- New collections `aan_users` and `aan_submissions` are automatically populated when features are used. Existing `aan_*` records are not renamed or removed.

## 5. Vercel deployment

Create a GitHub repository, then from root (after configuring git identity if needed):

```bash
git init
git add .
git commit -m "Initial Ashoka Alumni Network"
git branch -M main
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPO.git
git push -u origin main
```

Import repository at https://vercel.com/new ; framework Vite, build command `npm run build`, output `dist`. Set all six VITE_FIREBASE variables from `.env.example` under Project > Settings > Environment Variables. Deploy. The included SPA rewrite supports direct page URLs. Add hostname in Firebase Auth authorized domains. Set `AAN_SITE_URL` to real deployment and deploy functions as in section 3. Check Vercel plan eligibility for institutional use and use a suitable plan if required.

## 6. Features

Public: Home, About & Contact, Alumni Stories, Chapters & Events, Get Involved, News & Announcements, Newsletter, Jobs, post detail, feedback, privacy, join and account. Search, category filtering, pagination, mobile navigation, profile registration, Firebase email verification, password reset, opt-in preferences, request submission and event interest. Public reading never requires sign-in; writing a request requires verified email to limit spam. Admin: source initialization, CRUD for all post categories including image/PDF upload, publish/draft, alumni review, CSV export, requests review, email campaign cancellation and recipient logs. File deletion on post deletion is not automatic (remove unused media from Firebase Storage after checking references). Newsletter/gallery/job categories start empty until admin adds approved content. No payment/endowment collection is implemented. Profile details are private; public stories are separate admin-published content.

Firestore collections: `aan_users`, `aan_submissions`, `aan_posts`, `aan_settings`, `aan_alumni`, `aan_requests`, `aan_limits`, `aan_campaigns`, `aan_email_jobs`, `aan_email_quota`. Storage: `aan_media/` (public read; verified AAN admin write, image/PDF max 10 MB). Do not upload private documents to this path. The shared Firebase authentication user pool is not isolated: this app does not delete existing Firebase users.

## 7. Test checklist before launch

- `npm install` and `npm run build` on your machine; open localhost and check each route and mobile layout.
- Confirm unauthenticated visitors only see published posts; confirm direct attempts to read private collections or write any AAN document fail. Check existing apps still work after merging rules.
- Create a test alumni account; verify email; submit profile with opt-in; use admin to approve. Test opt-out and request submission.
- Create a draft and verify it is private. Publish a single test post to a department/batch containing only test accounts; check campaign and recipient logs after the scheduler runs. Confirm Brevo acceptance and actual inbox delivery. Edit the same published post to ensure no second campaign. Test a canceled campaign and a user who opted out.
- Test image/PDF uploads, verify exact URLs, and verify source image rights/permission with the institute. Remote official images can change: replace with approved local photos or Storage URLs before launch. For homepage images, update `src/content.js` (campus/director), or point them to local assets. The hero uses an actual official classroom photo, not the generated building mockup.
- Approve privacy notice, sender domain, consent process, retention policy, accessibility, budgets and email configuration before sending to real alumni. Add App Check/rate-limit controls appropriate to actual traffic. Admin collection tables currently read full collections; add server-side pagination for large production datasets.

## 8. Content sources

- Reference structure: https://www.chitkara.edu.in/can (inspiration; no copied website source code).
- Ashoka institution: https://ashokainstitute.ac.in/about-us
- Alumni association, 5,000+ and historical meets, Prince Kumar: https://ashokainstitute.ac.in/placements/alumni
- Programs, placement profiles: https://ashokainstitute.ac.in/
- Director's actual profile: https://ashokainstitute.ac.in/message/director
- Contact: https://ashokainstitute.ac.in/contact-us
- Official classroom photo linked from https://ashokainstitute.ac.in/landing/ : https://ashokainstitute.com/assets/images/banners1.jpg
- Official photo gallery: https://ashokainstitute.ac.in/media/Photo%2BGallery
- Images are referenced via verified official URLs, not bundled, except your supplied logo. Editorial text is adapted in original wording. No fictional alumni, events, contacts or employment claims added.
- Firebase scheduled functions: https://firebase.google.com/docs/functions/schedule-functions
- Brevo send endpoint: https://developers.brevo.com/reference/send-transac-email

## Verification status

Revision: updated the user-supplied project, preserved the popup alert and Scroll fix, added role-based access and member moderation. No live Firebase or email changes were made. Test role revocation, member A vs member B read/write isolation, rejected/pending/public statuses, admin approval with/without alerts, and that unrelated applications continue working.

Source JavaScript syntax and JSX transpilation were checked with Node and TypeScript. The package registry and official asset downloads were unavailable from the build environment; dependency installation, full Vite build, Firebase rules emulator tests, live deployment, mail delivery, browser screenshot and integration tests have NOT been completed. The Firebase Web config is prefilled, but project administrative access, approved sender and Brevo key must be configured by the owner. This is an implementation package for deployment/testing, not a production-readiness guarantee.
