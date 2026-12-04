# Part 3: Why Don't the Numbers Match?

*Summary: The database's 52 new accounts is the source of truth. Google Ads (120) is heavily inflated by more than 2x, while GA4 (45) looks deceptively close to 52 only because major undercounting is partially masked by duplicate events.*

---

## 1. Causes of the Mismatch, Affected Numbers, and Fixes

### 1. Google Ads triggers on CTA click instead of completed signup
- **Affected number:** Google Ads (120) — heavily overcounted (up)
- **Why:** The `Google Ads - Signup conversion` tag fires on `Click - All Elements` where Click Text equals `"Start free trial"`. This happens *before* the user even completes the form on `conveythis.com/signup`, so every visitor who clicks the CTA and abandons the form (typically 50–70%+) is counted as a conversion—along with clicks from existing/returning users on other pages.
- **Fix:** Remove the click trigger. Fire the Google Ads conversion tag only on a custom `dataLayer` event (e.g., `sign_up_success`) pushed **exclusively after the backend confirms account creation** (either in the successful `POST /signup` API callback before redirect, or once on initial load of `app.conveythis.com/welcome`).

### 2. Form validation errors and repeated clicks
- **Affected number:** Google Ads (120) — overcounted (up)
- **Why:** Invalid form submissions keep the user on `conveythis.com/signup` with error messages. Repeated submission attempts (if the submit button shares the same text) or double-clicks on the CTA fire the tag multiple times—especially if Google Ads conversion counting is set to **Every** instead of **One**.
- **Fix:** Moving the trigger to the post-validation `sign_up_success` event eliminates failed-form fires. Additionally, set Google Ads conversion counting to **One** per ad click and pass a unique `transaction_id` (registration/account ID) for deduplication.

### 3. GA4 `sign_up` fires on `/thanks`, which is optional in the flow
- **Affected number:** GA4 (45) — undercounted (down)
- **Why:** After account creation, users land on `app.conveythis.com/welcome`, which only *links* to `conveythis.com/thanks` rather than automatically redirecting there. Users who start using the app directly and never click that link never trigger `GA4 - sign_up`.
- **Fix:** Remove the `Page View (/thanks)` trigger and fire `GA4 - sign_up` on the same backend-confirmed `sign_up_success` event.

### 4. Page reloads and welcome email revisits to `/thanks`
- **Affected number:** GA4 (45) — overcounted (up) *(partially masking losses from Causes #3 and #5)*
- **Why:** Because the GA4 trigger is a plain `Page View` on `/thanks` with no deduplication, every reload and every click back to `/thanks` from the welcome email fires a duplicate `sign_up` event (and often starts a new session attributed to `Email` or `Direct`).
- **Fix:** Ensure `sign_up_success` fires **strictly once per account** (e.g., triggered only on the successful signup API response, or controlled by a one-time server/DB flag such as `signup_tracked = true` that is cleared after the first render of `app.conveythis.com/welcome`).

### 5. Basic Consent Mode without modeling (~20% cookie opt-out)
- **Affected number:** GA4 (45) — undercounted by ~20% (down) *(40% EU traffic x 50% decline rate = 20% of all users, or ~10–11 of the 52 signups; also suppresses Google Ads conversions for opted-out EU users, though currently masked by Cause #1)*
- **Why:** `GA4 - Config` only runs when `analytics_storage = granted`, and Basic Consent Mode blocks tags completely without sending cookieless pings or enabling modeling.
- **Fix:** Upgrade from Basic to **Consent Mode v2 (Advanced)** (subject to legal/GDPR sign-off) so cookieless pings enable behavioral and conversion modeling in GA4 and Google Ads. If legal policy mandates Basic Consent Mode, document the expected ~20% gap vs. the database as baseline behavior rather than a tracking bug.

### 6. Unverified subdomain tracking between `conveythis.com` and `app.conveythis.com`
- **Affected number:** Channel attribution & Ads-attributed conversions (down); minor/no effect on raw totals
- **Why:** *Important nuance:* `app.conveythis.com` is a **subdomain** of `conveythis.com`, not a separate root domain. With default `cookie_domain: 'auto'`, `_ga` and `_gcl_aw` cookies are written to `.conveythis.com` and shared automatically—so traditional `_gl` cross-domain linking isn't strictly required. However, if the same GTM container / GA4 config / Conversion Linker isn't installed on `app.conveythis.com` (or `cookie_domain` is restricted), the redirect `conveythis.com/signup` -> `app.conveythis.com/welcome` -> `conveythis.com/thanks` can trigger self-referrals, break sessions, and drop `gclid` attribution.
- **Fix:** Verify the **same GTM container** (with `GA4 - Config` set to `cookie_domain: 'auto'` and **Google Ads Conversion Linker** on all pages) is deployed on both `conveythis.com` and `app.conveythis.com`, and verify `app.conveythis.com` does not appear as a referral in GA4.

### 7. Secondary factors: ad blockers / browser privacy (ITP) and Ads attribution timing
- **Affected number:** GA4 & Google Ads — slight undercount (~5–15% down); Google Ads — slight week-to-week shift (Google Ads reports conversions by *ad click date*, not conversion date)
- **Fix:** Always reconcile Google Ads against the database using **Conversions (by conv. time)**. Longer term, consider **Server-Side GTM** or server-to-server reporting (Enhanced Conversions / Measurement Protocol respecting consent state) to recover ad-blocker losses.

---

## 2. How I Would Check That the Fix Worked

I would validate the fix in **two stages**: immediate technical QA before/at launch, followed by live data reconciliation over 7–14 days.

### Stage 1: Technical QA (GTM Preview / Tag Assistant, GA4 DebugView, Browser DevTools)
Run 6 end-to-end test cases in a clean Incognito profile:

1. **CTA click + form abandonment:** Click `"Start free trial"`, land on `/signup`, and leave without submitting.
   - *Pass criteria:* 0 `Google Ads - Signup conversion` fires and 0 `GA4 - sign_up` events.
2. **Invalid form submission:** Submit invalid/empty fields on `/signup` 3 times.
   - *Pass criteria:* 0 `sign_up_success` dataLayer pushes, 0 GA4/Ads network hits.
3. **Valid signup (Consent = `granted`, landing with `?gclid=test_123`):** Complete the form and redirect to `app.conveythis.com/welcome`.
   - *Pass criteria:*
     - Exactly 1 `sign_up_success` event in `dataLayer` containing a unique `transaction_id`.
     - Exactly 1 `sign_up` event in GA4 DebugView, within the same session (no duplicate `session_start`).
     - Exactly 1 Google Ads conversion request in DevTools Network (`googleadservices.com/pagead/conversion/...`) containing the `oid` (`transaction_id`) and `gclid`.
4. **Deduplication check (reloads + `/thanks` + email):** Reload `app.conveythis.com/welcome` (F5), click through to `conveythis.com/thanks`, reload `/thanks`, and click the link from the welcome email.
   - *Pass criteria:* 0 additional `sign_up` events and 0 additional Google Ads conversion hits.
5. **Consent Mode check (EU / `denied` state):** Decline cookies (via EU VPN or consent banner) and complete signup.
   - *Pass criteria:* `_ga` and `_gcl_aw` cookies are not set. Network requests show `gcs=G100` (cookieless pings for Advanced Consent Mode) or tags completely blocked (if Basic Mode). Accepting consent updates to `gcs=G111`.
6. **Subdomain cookie continuity:** In DevTools -> Application -> Cookies, confirm `_ga` and `_gcl_aw` are set on `.conveythis.com` with identical values on `conveythis.com/signup` and `app.conveythis.com/welcome`.

### Stage 2: Live Data Reconciliation (after 24–72 hours, then a full 7–14 day window)
1. **Check for duplicate elimination in GA4:**
   - Verify `Event count (sign_up) / Total users (sign_up)` is ~1.00–1.02 (confirming reload/email duplicates are gone).
2. **Reconcile Google Ads vs. Database (same 7-day window & timezone):**
   - Use **Conversions (by conv. time)** in Google Ads.
   - Total Google Ads conversions must now be strictly <= total DB signups and align with paid search signups tracked in the DB (e.g., via `utm_source=google` / stored `gclid`).
   - In Google Ads -> Goals -> Conversions -> Diagnostics, confirm status is **Active**, counting is **One**, and there are no Consent Mode warnings.
3. **Reconcile GA4 vs. Database:**
   - With **Advanced Consent Mode** (once modeling thresholds are met), GA4 `sign_up` should track within ~5–10% of DB signups (typical client-side AdBlock/ITP gap).
   - With **Basic Consent Mode**, GA4 should sit consistently ~20–25% below the DB (matching the ~20% EU opt-out + AdBlock rate), without erratic spikes.
   - If `transaction_id` / hashed registration ID is sent to GA4 (or BigQuery), join unique IDs against the DB: confirm 0 duplicates and ~90–95%+ match rate among consented users.
4. **Check attribution health in GA4:**
   - In *Traffic acquisition* filtered to `sign_up`, confirm `app.conveythis.com` does not appear as a referral source and there is no abnormal spike in `Direct` or `(not set)`.
