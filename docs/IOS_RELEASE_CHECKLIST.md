# NexGate Resident iOS – Release Checklist & Git Branch Sync Plan

**Target Bundle ID:** `com.nexgate.resident`  
**Flutter App Package:** `nexgate_resident_app/` (`version: 1.0.1+22` — bump `+buildNumber` cleanly before archiving if `19`/`22` was already uploaded to App Store Connect!)

---

## 1. Pre-Archive Technical Checklist (Local Workspace Verified)
- [x] **In-App Account Deletion (`Guideline 5.1.1(v)`):** `ProfileScreen -> Delete Account` wired to `DELETE /api/resident/account` with transactional cleanup + ledger anonymization + token revocation (`DELETE` confirmation gate).
- [x] **Authentication & Session Hardening:** Zero hardcoded bypass tokens in backend or admin; `POST /api/auth/logout` revokes active JWTs; production `NODE_ENV=production` masks `otpTest`/`devOtpHint`; Demo account (`9999911111` / `123456`) works cleanly when `APP_REVIEW_DEMO_MOBILE` & `APP_REVIEW_DEMO_OTP` are enabled.
- [x] **UGC Moderation (`Guideline 1.2`):** Guidelines agreement on `ReportItemScreen`, profanity/URL/spam filtering, Report Post (`6` categories), Block/Unblock neighbor (persisted on server + `StorageService`, immediate feed exclusion), 3-report auto-hide threshold, Admin Moderation Queue (`Dismiss`, `Remove Content`, `Suspend User`).
- [x] **Multi-Tenant Society Isolation:** Removed all `'soc_01'` cross-society query fallbacks; enforced `requireSocietyId`; locked Socket.IO `join`/`join_registration` to verified JWT identity; added multi-society dropdown selector in `RegisterScreen`.
- [x] **iOS Manifest & Privacy Alignment:** Removed unused `NSMicrophoneUsageDescription` & `NSPhotoLibraryAddUsageDescription` from `Info.plist`; kept only `NSCameraUsageDescription` & `NSPhotoLibraryUsageDescription`; verified `PrivacyInfo.xcprivacy` (`NSPrivacyTracking = false`, `UserDefaults CA92.1`); updated `backend/public/privacy-policy.html` & `backend/public/delete-account.html` for Apple App Store + iOS disclosures.

---

## 2. Manual & Hardware Gates Required Before Submitting (`BLOCKED` in Windows Sandbox)
1. **Backend Production Deployment (User Approval Required):**
   - Deploy `backend/` (`npm run build` + restart Node process + run MySQL migrations cleanly via `runMysqlMigrations()`) to `https://nexgate.co.in` so `DELETE /api/resident/account`, `/api/community/reports`, `/api/community/users/:id/block`, `/api/auth/logout`, `/api/admin/community/reports`, and updated `/privacy-policy` & `/delete-account` HTML pages are live.
   - Verify live `GET https://nexgate.co.in/api/health`, `GET https://nexgate.co.in/privacy-policy`, `GET https://nexgate.co.in/api/auth/registration/societies`, and Demo OTP flow (`9999911111` -> `123456`).
2. **Version Bump Check:**
   - Before running `flutter build ipa`, increment build number in `nexgate_resident_app/pubspec.yaml` (e.g., `version: 1.0.2+23` or `1.1.2+23` above the previously rejected build).
3. **macOS / Xcode Build & Physical iPhone QA:**
   - Verify Xcode `Signing & Capabilities` (`Runner` target -> Automatic signing or valid App Store Distribution profile, Push Notifications entitlement, `Runner.entitlements` `aps-environment` handled appropriately for Release archive).
   - Run CocoaPods cleanly on macOS:
     ```bash
     cd nexgate_resident_app
     flutter clean
     flutter pub get
     cd ios && pod install --repo-update && cd ..
     flutter build ipa --release
     ```
   - Install via TestFlight / Xcode on a **physical iPhone (latest iOS)** and verify:
     - Cold launch & splash -> Login (`9999911111` / `123456`)
     - Multi-society Register flow
     - Camera & Photo Library permission dialogs in Community Lost & Found + Maintenance receipt picker
     - No Microphone prompt appears anywhere
     - APNs push notification delivery & tap navigation
     - Report Post, Block User, Blocked Users sheet & Unblock persistence after force-quit/relaunch
     - Delete Account on a disposable test account (confirm immediate sign-out and login rejection)
4. **Screen Recording & App Store Connect Resubmission:**
   - Capture screen recording following [PHYSICAL_IPHONE_RECORDING_GUIDE.md](file:///c:/Users/Sahil%20Arote/Desktop/app/docs/PHYSICAL_IPHONE_RECORDING_GUIDE.md).
   - Verify all App Store screenshots (`13-inch iPad` + `iPhone`) under `assets/08_app-store-ios/` match the final binary UI.
   - Paste [APP_STORE_REVIEW_NOTES.md](file:///c:/Users/Sahil%20Arote/Desktop/app/docs/APP_STORE_REVIEW_NOTES.md) into App Review Notes, attach recording, verify Demo account `9999911111` is active, and submit for Review.

---

## 3. Safe Git Branch Synchronization Workflow (Run Only After Reviewing Local Changes)
**Current Workspace Policy:** Local changes have NOT been committed or pushed automatically. After inspecting `git status` and `git diff`:

```bash
# 1. Inspect every modified and new file on main
git status
git diff --stat

# 2. Commit audited changes on main (excluding any accidental temp artifacts)
git add backend/ admin/ nexgate_resident_app/ docs/
git commit -m "feat(ios-compliance): account deletion, UGC moderation, multi-tenant isolation & App Store prep"

# 3. Sync nexgate_resident_app updates onto resident-ios branch if resident-ios mirrors Flutter root
# Check branch layout first (`git log --oneline -n 5 resident-ios`) before subtree/checkout merge:
# git checkout resident-ios
# git checkout main -- nexgate_resident_app/
# (Only after verifying branch structure & without discarding branch-specific root files!)
```
