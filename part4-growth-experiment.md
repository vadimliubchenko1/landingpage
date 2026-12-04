# Part 4: Growth Experiment — DocTranslator (`doctranslator.com`)

## 1. What I saw (as a first-time visitor)

Landing on `https://www.doctranslator.com` with a document ready to translate, there is a clear **bait-and-drop** in the primary hero funnel:

1. **The hero widget looks like a real uploader, but it is a facade.** You can drag-and-drop a file and pick source/target languages (`English -> Spanish` by default). The box turns green ("File ready") and the CTA switches to **Translate a Document**.
2. **Clicking the CTA discards everything you just did.** Instead of uploading, previewing, or quoting the file, `UploadWidget` simply redirects to `https://dashboard.doctranslator.com/register`—dropping both the file and the selected language pair. Small print underneath admits it: *"The button opens a free sign-up. The translation itself runs in your dashboard, where you choose the file again."*
3. **You hit a cold, high-friction registration wall.** `/register` shows no memory of your document or languages and asks for 5 fields (Name, Email, optional Phone, Password, Repeat Password) plus a Terms checkbox (or Google/Apple SSO).
4. **Price and value are hidden until after sign-up—even though the site already has the client-side pieces.** DocTranslator advertises a free Page 1 preview and `$0.005/word` (`$1/page` for scans, `$0.99` minimum), and already ships client-side `FileInspector` and `CostCalculator` scripts on secondary tool pages (`/pdf-word-count-online`, `/document-translation-cost`). None of that is surfaced when a visitor drops a file in the hero.

For a first-time visitor—especially paid search traffic (the site tracks `gclid`/`gbraid`/`wbraid`)—being asked to register and re-upload their file before seeing either a price estimate or a preview is a major activation drop-off.

---

## 2. Hypothesis

**If** we turn the homepage dropzone into a real **Instant File Quote + Stateful Handoff**—immediately showing client-side page/word count, estimated price, and "Free Page 1 preview ready" in the hero, staging the file temporarily, and carrying both the file and language pair seamlessly through sign-up straight into the Page 1 preview—**then** visitor-to-signup and visitor-to-first-translation activation will increase meaningfully, **because**:

- **Reciprocity & price clarity before the wall:** Seeing exact word/page counts and a concrete estimate (e.g., *"4 pages · 1,240 words · Est. $6.20 — Page 1 preview free"*) removes pricing anxiety before asking for an email.
- **Sunk-cost continuity instead of reset friction:** Keeping the file and language pair alive across `/register` eliminates the "why do I have to upload this twice?" drop-off and carries momentum directly into the aha moment (seeing their own document translated in its original layout).

---

## 3. What I would build (50/50 A/B test)

- **Control (50%):** Current homepage hero widget -> plain redirect to `dashboard.doctranslator.com/register`.
- **Treatment (50%):** Sticky cookie/flag assignment (`dt_exp_handoff=v1`) synced across `doctranslator.com` and `dashboard.doctranslator.com`, with three focused changes:
  1. **Instant client-side analysis in the hero widget:** Reuse the existing `FileInspector` + `CostCalculator` modules so dropping a PDF/DOCX/XLSX/PPTX/etc. immediately renders a compact summary card inside the widget: filename, page & word count, plan fit (e.g., *"Fits Free tier <=20 MB / 20 pages"*), estimated cost, and a badge: *"Free Page 1 preview unlocks right after sign-up."*
  2. **Ephemeral pre-auth file staging:** On CTA click (**Preview Page 1 Free ->**), upload the file to a short-lived staging endpoint on `dashboard.doctranslator.com` (rate-limited, MIME/size-validated, 30–60 min TTL auto-delete, capped at the Free-tier 20 MB limit for unauth uploads) returning an opaque `draft_id`, then redirect to `/register?draft=<id>&src=<lang>&tgt=<lang>`.
  3. **Contextualized sign-up + automatic post-auth resume:**
     - On `/register`, render a compact top context banner: *"Ready to translate: `filename.pdf` (4 pages, EN -> ES) — sign up free to view your Page 1 preview."*
     - Persist `draft_id`, `src`, and `tgt` across session and OAuth `state` so it works identically for **Email, Google, and Apple** sign-up.
     - Right after account creation, attach the staged file to the new user's workspace and route straight into the pre-configured translation/preview job—no second file picker.

---

## 4. Events to track & measurement plan

Send all events through the existing GTM/analytics pipeline with cross-domain linking (`doctranslator.com` -> `dashboard.doctranslator.com`) and shared properties (`exp_variant`, `file_ext`, `file_size_kb`, `page_count`, `src_lang`, `tgt_lang`, `traffic_source`):

| Funnel Step | Event Name | What it measures |
|---|---|---|
| 1. Exposure | `exp_assigned` | User lands on homepage and is bucketed (`control` vs `treatment`). |
| 2. File drop | `hero_file_selected` | Visitor selects/drops a file in the hero widget (`file_ext`, `file_size_kb`). |
| 3. Quote shown *(treatment)* | `hero_quote_rendered` | Client-side parse result (`page_count`, `word_count`, `est_price_usd`, `parse_ms`, `parse_fallback`). |
| 4. Handoff start | `hero_cta_clicked` | Click on primary CTA after selecting a file. |
| 5. Staging result *(treatment)* | `draft_upload_completed` / `draft_upload_failed` | Upload latency (`upload_ms`) and error rate (`error_code`: size limit, timeout, network). |
| 6. Registration wall | `register_page_viewed` | Arrival on `/register` (`has_draft`, `src_lang`, `tgt_lang`). |
| 7. Account created | `signup_completed` | Registration succeeds (`auth_method`: `email` / `google` / `apple`, `has_draft`). |
| 8. Product activation | `first_preview_generated` | User generates their first Page 1 preview / job (`auto_resumed`: true/false, `time_from_hero_sec`). |
| 9. Monetization | `first_purchase_completed` | First paid translation or subscription (`revenue_usd`, `plan_type`: `payg` / `basic` / `pro`, `days_since_signup`). |

**Decision criteria:**
- **Primary metric:** **Visitor-with-file -> `first_preview_generated` rate** (within 24 hours of `hero_file_selected`). Measures real product activation rather than empty sign-ups.
- **Secondary metrics:** `hero_file_selected -> signup_completed` rate, median `time_from_hero_sec`, and 7-day `first_purchase_completed` conversion & revenue per exposed user.
- **Guardrails:** `draft_upload_failed` rate (<2%), homepage LCP / JS bundle impact, unauth upload abuse/error rate, and paid conversion per signup (ensuring incremental sign-ups maintain quality).
- **Run length:** At least 2 full weekly cycles (14 days) to cover weekday B2B vs. weekend personal-document mix, and until powered to detect a ~10–15% relative lift in activation.

---

## 5. Estimated time with AI

**Total: ~12–16 hours** (1.5–2 focused days for one engineer with AI coding tools), assuming access to both the Astro marketing repo and the Laravel dashboard repo:

- **Hero widget upgrade + client-side quote card (2–3 hrs):** Reuse existing `FileInspector` / `CostCalculator` modules inside `UploadWidget`, add fallback copy for scanned/unparseable files (file size + `$1/page` scan note), and wire experiment bucketing.
- **Ephemeral staging endpoint & security/cleanup (3–4 hrs):** Unauthenticated upload endpoint with strict MIME & 20 MB cap, IP rate-limiting + bot check, temporary object storage prefix, and a scheduled 60-minute TTL purge job.
- **Contextual `/register` UI + Auth/OAuth resume flow (3–4 hrs):** Render staged file banner on `/register`, persist `draft_id` + languages safely across email signup and Google/Apple OAuth callbacks, attach draft to the newly created user, and auto-route into the Page 1 preview job.
- **Analytics instrumentation & end-to-end QA (3–4 hrs):** Implement funnel events via GTM/backend, verify cross-domain attribution, and test edge cases (expired drafts, >20 MB files, mobile Safari uploads, existing users clicking "Sign in").
- **Optional faster MVP cut (~4–5 hrs total):** If backend changes to `dashboard.doctranslator.com` are blocked in sprint 1, a lighter v1 can ship the **client-side quote card + language-pair query-param handoff** without server-side file staging—validating the first half of the hypothesis in half a day before adding pre-auth file storage.
