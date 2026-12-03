# Physical iPhone Screen Recording Guide (Apple Guideline 2.1)

**Purpose:** Capture a continuous, unedited screen recording on a **physical iPhone running the latest iOS** demonstrating NexGate Resident (`com.nexgate.resident`) end-to-end for Apple App Review **Guideline 2.1 (Information Needed)**.

> [!CAUTION]
> **Protect the Live App Review Demo Account (`+91-9999911111`):**
> **NEVER** execute the **Delete Account** step using the demo number `9999911111` while App Review is pending! Deleting `9999911111` removes the user row until the backend restarts (`ensureAppReviewDemoAccount`). Record the **Account Deletion** segment using a **disposable test resident account** created via Society Admin specifically for recording (or register/approve a disposable phone number first), while recording Login/Main Features using `9999911111` + OTP `123456`.

---

## 1. Before You Record (Checklist)
1. **Deploy Updated Backend:** Ensure latest backend (`DELETE /api/resident/account`, `POST /api/auth/logout`, `/api/community/reports`, `/api/community/users/:id/block`, `/api/auth/registration/societies`) is live at `https://nexgate.co.in` and `ensureAppReviewDemoAccount` has initialized `9999911111` (`OTP: 123456`).
2. **Pre-seed Test Data in Same Society:**
   - Ensure at least **1 Lost & Found post authored by a different neighbor** exists in the demo account's society so `Report Post` and `Block Author` buttons appear during the recording.
   - Ensure the demo flat has **1 sample UNPAID Maintenance Bill** (created automatically by `ensureAppReviewDemoAccount`).
   - Provision a **separate disposable resident account** (e.g., `9999900001` or any secondary test user in your Admin panel) if you plan to demonstrate real-time **Delete Account** on camera without touching `9999911111`.
3. **Physical iPhone Preparation:**
   - Update iPhone to the latest stable iOS version.
   - Install the Release/TestFlight build of **NexGate Resident** (`com.nexgate.resident`).
   - Turn on **Screen Recording** in `Settings -> Control Center`.
   - Disable sensitive personal notifications (`Do Not Disturb`) during recording.

---

## 2. Recommended Recording Script (~90–120 Seconds)

Start Screen Recording from **Control Center** while still on the iOS Home Screen so the video **begins with launching the app**:

1. **0:00 – 0:08 | App Launch & Registration Screen:**
   - Tap the **NexGate Resident** icon on the iPhone Home Screen.
   - On Login screen, tap **"New Resident? Register Flat"** -> show **Step 1 (Resident Details)** -> navigate to **Step 2 (Residential Society dropdown + Wing / Floor / Flat picker)** -> tap Back to Login.
2. **0:08 – 0:20 | Demo Account Sign-In:**
   - Enter Demo Mobile **`9999911111`**.
   - Tap **"Send Verification Code"**.
   - Enter static demo OTP **`123456`** and tap **"Verify & Continue"**.
   - Land on **Home Dashboard** showing society name, flat badge (`DEMO-101`), Visitor quick actions, and Maintenance Due card.
3. **0:20 – 0:38 | Core Visitor Pass & Society Services Flows:**
   - Tap **Invite** -> create or view a digital **Visitor Pass** (QR code pass).
   - Tap **Visitors** tab -> show pending/history visitor cards (and approve/deny flow if a pending request is staged from Guard/Admin).
   - Tap **Services** tab -> scroll verified society vendors/utilities.
4. **0:38 – 1:05 | UGC Moderation (`Community -> Lost & Found`, Guideline 1.2):**
   - Tap **Community** tab -> **Lost & Found**.
   - Tap `+ Report Item`: show the required **"I agree to NexGate Community Guidelines"** checkbox & photo/camera picker -> close back to feed.
   - Open a Lost & Found post **created by another resident**.
   - Tap **Report Post** -> choose a reason category (e.g., *Spam* or *Inappropriate content*) -> add optional note -> tap **Submit Report** -> show confirmation *"Report submitted for moderator review"*.
   - Tap **Block Author** -> confirm **"Block \<Name\>?"** -> show the author's posts immediately removed from the feed!
   - Tap **Blocked (1)** chip (or **Profile -> Blocked Community Users**) -> demonstrate viewing & **Unblocking** the neighbor.
5. **1:05 – 1:25 | Maintenance Dues (`Guideline 3.1.1` Verification):**
   - Tap **Maintenance -> Pay Now** -> display itemized flat maintenance bill (₹2,500), **₹0 NexGate Fee**, **Scan UPI QR Code**, and **Bank Transfer (NEFT / IMPS)** instructions -> enter sample/back cleanly without external payment crash.
6. **1:25 – 1:50 | Permanent Account Deletion (`Guideline 5.1.1(v)`):**
   - Sign out (`Profile -> Sign Out`) of `9999911111`.
   - Sign into the **disposable test resident account** (DO NOT delete `9999911111`).
   - Go to **Profile -> Delete Account** -> read the permanent deletion warning dialog -> type **`DELETE`** -> tap **Permanently Delete**.
   - Confirm immediate eviction back to `LoginScreen`, then attempt logging back in or close cleanly to prove session termination.

---

## 3. Export & Upload to App Store Connect
1. Stop Screen Recording -> open Photos app -> trim only trailing Control Center swipe if needed (**do not splice or fake transitions**).
2. AirDrop/transfer `.MOV`/`.MP4` to Mac.
3. Open **App Store Connect -> NexGate Resident -> App Review Information -> Notes & Attachments**, attach the video file (or host unlisted download link if file size exceeds attachment limit, though App Store Connect supports direct video attachments under Notes).
