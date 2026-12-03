# NexGate Resident iOS – Regression Test Plan & Execution Record

**Application:** NexGate Resident (`com.nexgate.resident`)  
**Scope:** End-to-end backend & Flutter client regression across Authentication, Multi-Society Registration, Visitors, Digital Invites, Maintenance, Services, Community UGC Moderation, Household, Profile, and Account Deletion.

---

## 1. Automated Verification Summary

| Suite | Command | Scope Covered | Result | Environment / Constraints |
| :--- | :--- | :--- | :--- | :--- |
| Backend Phase 2 Security & Deletion | `node backend/dist/test_phase2_account_deletion.js` | Rejecting forged/legacy tokens, `401 SESSION_REVOKED`, transactional `DELETE /api/resident/account`, financial ledger anonymization (`resident_id = NULL`), rollback on DB error | **PASS** | Mocked MySQL pool & connection in Node.js |
| Backend Phase 3 UGC & Isolation | `node backend/dist/test_phase3_ugc_moderation.js` | Content filtering, cross-society DB isolation (`society_id`), `POST /api/community/reports`, 3-report auto-hide, block/unblock, admin queue (`DISMISS`, `REMOVE_CONTENT`, `SUSPEND_USER`), `403 SOCIETY_CONTEXT_REQUIRED` | **PASS** | Loopback HTTP Express + in-memory moderation/DB stores |
| Backend Phase 4 Regression | `node backend/dist/test_phase4_regression.js` | Production OTP secrecy (`NODE_ENV=production`), Demo login (`9999911111`/`123456`), `/registration/societies`, `/registration/flats?societyId=`, cross-society visitor directory isolation, role guards, `/auth/logout` revocation | **PASS** | Loopback HTTP Express + mocked MySQL pool |
| Admin Dashboard Build | `npm --prefix admin run build` | TypeScript compilation & Vite production bundle including Community Moderation Queue & socket token hardening | **PASS** | Local workspace build (`vite build`) |
| Flutter Account Deletion Widget Suite | `flutter test --no-pub --suppress-analytics test/account_deletion_test.dart` | `'DELETE'` confirmation gate, 500 server error session retention, 401 eviction, confirmed `DELETE /api/resident/account`, full local storage & auth cleanup, routing to `LoginScreen` (`3` tests) | **PASS** | Widget tests with `ApiService.clientOverride = MockClient` |
| Flutter UGC Moderation Widget Suite | `flutter test --no-pub --suppress-analytics test/ugc_moderation_test.dart` | Guidelines checkbox & URL spam blocking on `ReportItemScreen`, Report & Block UI (hidden on own post) on `LostFoundDetailScreen`, persistent blocked-user filtering & unblock flow on `LostFoundTab` (`3` tests) | **PASS** | Widget tests with `ApiService.clientOverride = MockClient` |
| Flutter Core Flows Regression Suite | `flutter test --no-pub --suppress-analytics test/regression_flows_test.dart` | Multi-society `RegisterScreen` selector -> society-scoped flat lookup -> submission, `LoginScreen` OTP dispatch -> `OtpVerifyScreen`, plus `ApiService` Visitor/Invite/Service/Maintenance/Family/Vehicle/Notification contracts (`3` tests) | **PASS** | Widget/unit tests with `ApiService.clientOverride = MockClient` |

---

## 2. Functional Regression Matrix

| Area | Flow Verified | Status | Notes |
| :--- | :--- | :--- | :--- |
| **Auth & Demo Login** | Enter `9999911111` -> send OTP -> verify `123456` -> store JWT & navigate to home; `POST /auth/logout` revokes active token | **PASS (Automated)** | Production server stops echoing `otpTest`/`devOtpHint` when `NODE_ENV=production` |
| **Multi-Society Registration** | `GET /auth/registration/societies` -> select society -> `GET /auth/registration/flats?societyId=...` -> select wing/floor/flat -> `POST /auth/registration/submit` with `societyId` -> pending status | **PASS (Automated)** | Society selector dropdown added to `RegisterScreen` |
| **Visitors & Passes** | Fetch visitor requests, approve/reject, create QR/pass invite, list invites, cancel invite, society-scoped directory lookup | **PASS (Automated)** | Unfiltered cross-society fallback removed from `/api/visitor-requests/directory` |
| **Society Services** | Fetch society-scoped vendors/utilities, view detail, call vendor via native dialer intent | **PASS (Automated)** | Removed `'soc_01'` cross-society query leak; physical dialer tap requires iPhone |
| **Maintenance (Non-IAP)** | Fetch current bill, display direct society UPI / bank receipt details, fetch payment history, guard role blocked from resident endpoints | **PASS (Automated)** | Direct physical property society dues settlement (no digital goods unlocked in-app) |
| **Community & UGC Safety** | Guidelines agreement, server/client text filtering, Report Post (`6` reasons), 3-report auto-hide, Block/Unblock neighbor, persistent feed filtering, Admin Moderator Queue | **PASS (Automated)** | Verified on backend, resident Flutter UI, and admin Vite build |
| **Household & Notifications** | Add/list family members, add/list vehicles, fetch notifications | **PASS (Automated)** | APNs push delivery requires physical iPhone & live APNs environment |
| **Account Deletion** | Profile -> Delete Account -> typed `DELETE` confirmation -> `DELETE /api/resident/account` -> transactional DB cleanup + ledger anonymization -> clear keychain/prefs -> `LoginScreen` | **PASS (Automated)** | Verified in both mocked Node transaction suite and Flutter widget suite |
| **Physical iPhone Hardware & Live Production API** | Real iPhone camera/photo picker upload, APNs background push, WebSocket foreground doorbell, physical-device screen recording against live `https://nexgate.co.in` | **BLOCKED (Environment)** | Windows development machine without macOS/Xcode/physical iPhone or live production network access in sandbox |
