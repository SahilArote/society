# App Store Review Notes & Responses (NexGate Resident – `com.nexgate.resident`)

Use the structured text below to respond in **App Store Connect -> Version Release -> App Review Information -> Notes** (and attach the physical iPhone screen recording documented in [PHYSICAL_IPHONE_RECORDING_GUIDE.md](file:///c:/Users/Sahil%20Arote/Desktop/app/docs/PHYSICAL_IPHONE_RECORDING_GUIDE.md)).

---

## Copy-Paste Template for App Store Connect "Notes" Field

```text
Hello App Review Team,

Thank you for reviewing NexGate Resident. Below are all requested details under Guideline 2.1, along with clarifications regarding Guidelines 1.2, 2.3.3, 3.1.1, 3.2, and 5.1.1(v):

1. SCREEN RECORDING ON PHYSICAL iOS DEVICE
Attached is a continuous screen recording captured on a physical iPhone running the latest iOS, showing:
- App launch -> New Resident Multi-Society Onboarding screen (Society selector, Wing, Floor, Flat)
- Sign in using the dedicated App Review demo account
- Home Dashboard, Digital Visitor Pass QR, Visitor Approvals, and Society Services
- Community Lost & Found UGC controls: Content Guidelines agreement, Report Post workflow (6 policy categories), Block User (immediately removes offender's content from feed & notifies moderators), and Unblock management
- Maintenance Dues screen (Direct Society UPI QR & Bank Transfer details for physical apartment dues)
- Complete in-app Account Deletion flow (Profile -> Delete Account -> typed "DELETE" confirmation -> immediate session revocation and return to Login) demonstrated on a disposable test account so the App Review demo account remains active for your testing.

2. APP PURPOSE & TARGET AUDIENCE
NexGate Resident is the companion resident mobile portal for the NexGate gated-community management platform. It enables verified apartment residents (homeowners, family members, and tenants) in residential housing societies to:
- Approve or deny arriving visitors (guests, deliveries, cabs) in real time with entrance gate verification details
- Issue pre-approved digital QR visitor passes
- Manage registered household family members and vehicles
- View verified society maintenance bills and record offline/direct-bank payment UTR references for treasurer reconciliation
- Access verified local society utility/maintenance contacts and participate in society Lost & Found / Events boards.

3. SETUP INSTRUCTIONS & DEMO CREDENTIALS
No special setup or secondary device is required to evaluate the app:
- Launch NexGate Resident on iPhone or iPad.
- Tap "Sign In" (default login screen).
- Enter Mobile Number: 9999911111 (Country code defaults to +91).
- Tap "Send Verification Code".
- Enter Static Verification Code (OTP): 123456
- Tap "Verify & Continue".
This logs directly into the dedicated App Review resident profile ("Apple Review Demo", Flat DEMO-101) with sample maintenance invoice, visitor/community data, and full in-app controls.

Optional: To test Account Deletion cleanly without disabling 9999911111 for subsequent checks, you may test Account Deletion last OR sign out and inspect the Register Flat multi-society selector first. Note that deleting 9999911111 permanently removes that session immediately via DELETE /api/resident/account.

4. EXTERNAL SERVICES & PLATFORMS USED
- NexGate Backend API & WebSocket Server (https://nexgate.co.in): Node.js/Express REST API + Socket.IO backed by relational MySQL storage for resident authentication, visitor workflows, society administration, and moderation queues.
- Apple Push Notification service (APNs) via Firebase Cloud Messaging (FCM): Delivers real-time visitor doorbell arrival alerts and society announcements to iOS devices.
- Cloudinary (HTTPS Object Storage): Stores user-uploaded Lost & Found photographs, guard-captured visitor check-in images, and optional payment proof screenshots.
- DLT SMS Gateway (MSG91 / Fast2SMS): Sends SMS verification OTPs to real resident mobile numbers during normal use (bypassed with static OTP 123456 for App Review demo number 9999911111 so reviewers do not need an Indian SIM card).

5. REGIONAL DIFFERENCES
NexGate Resident provides an identical feature set across all regions where available. Currently our partner residential communities operate primarily in India; apartment unit labels and direct-to-society maintenance payment methods reflect local housing society bank/UPI workflows. No features are geo-locked or altered by App Store storefront region.

6. REGULATORY & THIRD-PARTY AUTHORIZATION INFORMATION
NexGate is not a bank, payment aggregator, wallet, or regulated financial institution. All software source code, brand assets ("NexGate" / "NexBuild Technologies"), and backend infrastructure are wholly owned by the developer. Each housing society (Cooperative Housing Society / RWA) independently authorizes NexGate to list its society directory and displays its own society-owned bank account / merchant VPA strictly for collecting physical property maintenance assessments directly from its residents.

ADDITIONAL GUIDELINE CLARIFICATIONS
- Guideline 3.1.1 (In-App Purchase): The Maintenance section displays monthly physical residential society upkeep bills (property maintenance, sinking fund, parking assessments). Payments go directly between the resident and their Housing Society's own bank account or UPI QR (INR 0 fee to NexGate; zero digital content, features, or in-app subscriptions unlocked). Under Apple Guideline 3.1.3(e) & 3.1.5, payments for physical goods and real-world services / property maintenance do not use Apple In-App Purchase.
- Guideline 3.2 (Business Model): NexGate operates a B2B SaaS platform licensed directly to Housing Society Managing Committees and Estate Administrators via institutional agreements. Residents download NexGate Resident free of charge; access is provisioned once a resident's flat unit is verified by their Housing Society Administrator.
- Guideline 1.2 (User-Generated Content): Community Lost & Found requires explicit agreement to Community Guidelines before posting, performs automated profanity/spam/URL validation on client and server, enables 1-tap reporting (6 categories) and instant user blocking (hiding all offender content immediately and logging to moderators), auto-hides posts after 3 distinct resident reports, and provides Society Admin Moderator Queue actions (Dismiss, Remove Content, Suspend Offender).
- Guideline 5.1.1(v) (Account Deletion): Available immediately in-app under Profile -> Delete Account with confirmation prompt and transactional backend cleanup (anonymizing statutory society financial ledger rows).
```

---

## Metadata Alignment Checklist (App Store Connect)
- **Subtitle Suggestion (<= 30 chars):** `Smart Society & Gate Access` (27 chars)
- **Age Rating:** `4+` (No violence, gambling, mature themes; UGC includes built-in moderation, profanity/link filter, user report & block).
- **Content Rights:** Answer **"Yes"** or **"No"** truthfully: select **"No, it does not contain, show, or access third-party content"** (only society-authorized property data & user-uploaded photos moderated under EULA), OR **"Yes"** if referencing Unsplash sample event covers unless replaced with owned assets! Recommend replacing any third-party Unsplash URLs in seed events with first-party assets cleanly so **"No"** (first-party & user content only) holds unambiguously!
- **Screenshots (`Guideline 2.3.3`):** Refresh `assets/08_app-store-ios/` (`6.9"`/`6.3"` iPhone + `13"` iPad) using live physical device/Simulator captures of the updated build (especially Community tab & Profile with Delete Account visible). Note that `assets/08_app-store-ios/ipad_13inch/` already holds 7 `2064x2752` PNGs, and Phone PNGs are `1179x2556`.
