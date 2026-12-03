# NexGate – Apple App Store Guideline Compliance Assessment (Phase 1)

**Date:** 2026-12-01  
**Bundle ID:** `com.nexgate.resident`  
**Current Submission Status:** `Guideline 2.1 - Information Needed - New App Submission`

---

## 1. Guideline-by-Guideline Compliance Evaluation

### Guideline 2.1 – App Completeness & Information Needed
| Requirement | Current Status | Code Evidence & Gap | Remediation Action |
|---|---|---|---|
| Demo account accessibility (`9999911111` / `123456`) | **Implemented (Backend `main`)** | `backend/src/database/mysql.ts`, `db.ts`, `auth.ts` (`1311376`) seed `res_apple_review` (`9999911111`) in active society with static OTP `123456`, bypassing SMS gateway. Live production connectivity requires verification against deployed `nexgate.co.in`. | Verify live API response; add disposable delete-test strategy in Phase 8 so primary review demo account is never locked out by Apple deleting it mid-review (or provide dedicated disposable test mobile / automated demo handling). |
| Account registration & login | **Pass (with multi-society gap)** | `LoginScreen` + `OtpVerifyScreen` + `RegisterScreen` + `/api/auth/resident/*` & `/api/auth/registration/*`. However, `RegisterScreen` binds only to `getDefaultSociety()` unless `societyId` selector is added. | Add active society selection support in `RegisterScreen` + `/api/auth/registration/societies` when multiple active societies exist. |
| Account deletion flow | **FAIL (Critical Blocker)** | `ProfileScreen` has no Delete Account option; `ApiEndpoints.deleteAccount` hits nonexistent `/auth/account` instead of `/resident/account`. | Implement full UI + backend deletion/anonymization + session invalidation in Phase 2. |
| UGC & moderation | **FAIL (Critical Blocker)** | `LostFoundTab` / `LostFoundDetailScreen` / `ReportItemScreen` allow resident-created posts visible society-wide, with zero reporting/blocking/filtering controls. | Implement Report Post, Block/Unblock User, validation/filtering, and Admin moderation workflow in Phase 3. |
| Physical-device screen recording | **BLOCKED (User/Hardware)** | Cannot record on physical iPhone from Windows workspace. | Deliver updated build + step-by-step `docs/PHYSICAL_IPHONE_RECORDING_GUIDE.md` in Phase 8. |
| Bugs, crashes & network reliability | **Medium Risk** | `submitMaintenancePayment` multipart upload lacks timeout; auth middleware accepts forged/expired tokens or leaks cross-society data; `Info.plist` declares unused `NSMicrophoneUsageDescription`. | Fix all reliability, security, and `Info.plist` issues in Phases 2–5. |

---

### Guideline 1.2 – User-Generated Content (UGC)
Because residents create Lost & Found posts (custom titles, descriptions, locations, contact info, and uploaded photos) visible to all residents in their society (`lost_found_items`), Apple classifies this under **User-Generated Content** (consistent with the Age Ratings Step 1 declaration: `User-Generated Content = Yes`):

| Required Control | Current Status | Planned Implementation |
|---|---|---|
| Terms / EULA & content standard agreement before posting | **MISSING** | Add explicit Community Content Guidelines / Zero-Tolerance notice & confirmation checkbox/acknowledgment inside `ReportItemScreen` before submitting a post. |
| Method for filtering objectionable content | **MISSING** | Add server-side validation, spam/profanity/length bounds, strict image MIME & magic-byte validation (already in `upload.ts`), and blocked-user / removed-content feed filtering. *(Note: No external AI moderation API is configured — do not claim automated AI moderation in App Review notes unless integrated.)* |
| Mechanism for users to flag / report offensive content | **MISSING** | Add Report Post UI in `LostFoundDetailScreen` & card menu (reasons: Inappropriate content, Harassment or bullying, Spam, Fraud or misleading content, Offensive images, Other), duplicate prevention, DB persistence (`content_reports`), and society isolation. |
| Mechanism for users to block abusive users (immediate hiding) | **MISSING** | Add Block User action on `LostFoundDetailScreen` persisted in `blocked_users` (`POST /api/resident/community/users/:id/block`), immediately hiding blocked author's posts across feeds and persisting across restarts, plus Manage Blocked Users / Unblock UI. |
| Timely developer moderation & contact info | **PARTIAL** | `admin/src/pages/Community.tsx` can delete posts, but lacks a dedicated reported-content queue, dismiss/remove/suspend actions, and `moderation_actions` audit trail. Support contact `helpdesk@nex-build.com` is published in Privacy Policy. |

---

### Guideline 5.1.1 & 5.1.1(v) – Privacy & Account Deletion
- **Account Deletion (`5.1.1(v)`):** Required whenever an app supports account creation (`RegisterScreen`). Must initiate deletion directly inside the app (not solely via web `delete-account.html`), display clear permanent-deletion disclosure & legal/financial retention notice, verify ownership server-side, remove/anonymize PII & push tokens, and invalidate active sessions.
- **Privacy Policy (`https://nexgate.co.in/privacy-policy`):**
  - Source file `backend/public/privacy-policy.html` accurately identifies NexGate & NexBuild Technologies, lists `helpdesk@nex-build.com`, covers visitor data, household data, camera/photos, notifications, and account deletion.
  - **Discrepancy / Check Required:** Verify live accessibility of `https://nexgate.co.in/privacy-policy` from outside the sandbox, and confirm Privacy Policy & App Store Connect **App Privacy** disclosures match actual collected data (`Physical Address` / flat unit, `Name`, `Phone Number`, `Photos or Videos` for Lost & Found, `Other User Content`, `User ID`, `Device ID` / FCM token for push notifications).
- **Camera / Photo / Microphone Permissions:**
  - `NSCameraUsageDescription` & `NSPhotoLibraryUsageDescription` match `ReportItemScreen` photo picking & `MaintenanceScreen` payment screenshot upload. `NSPhotoLibraryAddUsageDescription` supports saving QR passes/receipts if used.
  - `NSMicrophoneUsageDescription` in `ios/Runner/Info.plist` is **unused** by any Dart/native code and must be removed to avoid unnecessary sensitive permission scrutiny.

---

### Guideline 3.1.1 – In-App Purchase (Payment Model Audit)
Let's examine how money flows in `nexgate_resident_app` (`lib/features/maintenance/maintenance_screen.dart` & `backend/src/modules/maintenance/maintenance.service.ts`):
- **What is paid?** Monthly residential **housing society maintenance dues** (`Monthly Maintenance`, `Sinking Fund`, `Water & Parking` stored in `maintenance_invoices`).
- **Who receives the money?** Directly the **Co-operative Housing Society's registered bank account / Merchant VPA** (`society_payment_configs.merchant_vpa`, configured by the society admin). NexGate collects **₹0 platform fee / zero commission**.
- **Payment mechanism:** Launches an external NPCI `upi://pay?...` deep link via `url_launcher` into the user's banking/UPI app (e.g., Google Pay) or shows the society's bank details (`NEFT/IMPS`) & QR code; the resident then enters their 12-digit UTR reference number (`POST /api/resident/maintenance/submit-payment`) for manual/bank-statement verification by the Housing Society Admin.
- **Are digital goods, features, or in-app subscriptions unlocked?** **NO.** Resident app functionality is completely free for residents; there are no in-app digital unlocks, subscriptions, credits, or virtual goods for residents.
- **Guideline 3.1.3(e) Classification Assessment:** Under Apple's **Guideline 3.1.3(e) ("Goods and Services Outside of the App")**, payments for real-world physical goods or services consumed outside the app (such as monthly apartment/housing society maintenance charges owed to an external housing society) **must NOT use In-App Purchase** and are permitted to use external payment methods.
- **Important Caveat to Document:** In **App Store Review Notes**, explicitly clarify *both*:
  1. Maintenance dues are physical property/real-estate housing society maintenance charges paid directly to the housing society's bank/UPI account (`₹0` app fee), unlocking zero digital app features.
  2. The `Society Management SaaS subscription` visible in `backend/src/routes/superAdmin.ts` is an administrative B2B society platform plan billed to housing society committees on the admin web portal — **never** sold or displayed for purchase inside the iOS Resident App (`nexgate_resident_app`). (Let's verify `nexgate_resident_app` does not show subscription purchase UI — confirmed earlier; resident login only checks `subInfo.isSuspended` error if society is deactivated).

---

### Guideline 3.2 – Business Model & Distribution Assessment
Apple warns under Guideline 3.2:
> *"If your app is intended to be used by specific businesses, organizations or employees then use one of the other distribution options..."*

Let's examine the actual evidence in `nexgate_resident_app` & `backend`:
1. **Multi-society architecture:** `societies` table and `SuperAdminOnboard` (`superAdmin.ts`) allow **any independent residential housing society** across cities/states to onboard onto NexGate (`societies` has `id`, `name`, `address`, `city`, `state`, `subdomain`).
2. **End users:** General apartment **consumers/residents** (homeowners & tenants across unrelated residential societies), NOT employees of NexBuild Technologies or one single enterprise.
3. **Self-service onboarding (`RegisterScreen`):** Any resident can download the app from the public App Store, tap **Register your flat**, select their unit (`Wing -> Floor -> Flat`), and submit verification for their Society Management Committee Admin to approve (preventing strangers from arbitrarily viewing a building's private visitor logs without flat verification — identical to standard consumer gated-community apps like MyGate / NoBrokerHood).
4. **Verified Gap (`NXG-009`):** Currently `RegisterScreen` queries `GET /api/auth/registration/flats` without letting users pick among multiple active societies (`getDefaultSociety()` always selects the first society). Adding a Society Selector endpoint/UI makes true multi-society public App Store onboarding work cleanly across all onboarded housing societies!
5. **Conclusion:** Public App Store distribution **IS appropriate** for NexGate Society (a consumer-facing multi-community residential platform comparable to MyGate / ADDA / NoBrokerHood), provided Review Notes accurately explain that **any housing society resident can register independently by selecting their residential society & flat unit**, subject to residential flat-ownership verification (security gate safety), rather than restricting usage to employees of a single corporation.

---

## 2. Phase 1 Summary Verdict

- **PASS:** Core resident domain architecture, real-world maintenance UPI exemption rationale (`3.1.3(e)`), consumer multi-society App Store eligibility (`3.2`, once Society selector is supported).
- **FAIL (Must Implement Before Resubmission):**
  - Account Deletion UI + Endpoint & PII-safe Financial Retention (`5.1.1(v)`, Phase 2).
  - UGC Report, Block, Validation & Admin Moderation (`1.2`, Phase 3).
  - Auth Middleware & Cross-Society Isolation Security Fixes (Phases 2–3).
- **BLOCKED (Requires User / macOS / Live Env):**
  - Live `https://nexgate.co.in/privacy-policy` network check from sandbox.
  - Physical iPhone screen recording (`2.1`) and signed macOS Archive/IPA upload (`Phase 10`).
