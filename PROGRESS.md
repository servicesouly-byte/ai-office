# PROGRESS

## Where we are
Phase 1 has not started yet. Waiting for the owner to approve the departments and employee names.

## Owner's details (answers to the bracketed lines in SPEC.md)
- Company name: سولي للخدمات (Souly Service)
- What it does: getting civil-status paperwork done easily and quickly, saving clients time, effort and travel.
  Services: proof of single status, criminal record (fiche et signalement), birth certificate statement and extraction, family book, marriage contract statement and attestation, registering a marriage from Yemen, statement of multiple marriages, proof of kinship, passport-match statement, proof of nationality for the land registry (tapu), family statement for residence or citizenship, attesting documents and powers of attorney at the embassy in Ankara, proof-of-marriage statement for citizenship or residence, family register entry from civil status, bank account statement.
  Service sections: Yemeni passport transactions, educational transactions, attestations and translation, aviation transactions, insurance.
- Office look: a modern virtual office with a clear hierarchy: the CEO's office, then the executive assistant, then the departments.
- Interface language: Arabic, right to left
- Language to talk to the owner in: Arabic
- Programming experience: none. Explain everything simply.
- Departments: the four in the spec (Engineering, Design, Marketing, Sales) do not fit. The owner asked for four departments that fit Souly Service, to be shown to them before they are adopted.

## Proposed departments and employees (pending approval)
| id | Department | Manager | Specialists |
|---|---|---|---|
| civil | الأحوال المدنية | أحمد العريقي | فاطمة (الميلاد والقيد العائلي)، خالد (عقود الزواج وتصديقها)، مريم (الإثباتات) |
| docs | الجوازات والتصديقات والترجمة | عبدالله الحمادي | نورة (الجواز اليمني)، يوسف (تصديقات السفارة بأنقرة)، هدى (الترجمة) |
| general | الخدمات العامة | أمل الصبري | عمر (التعليمية)، ريم (الطيران)، سامي (التأمينات والكشوف البنكية) |
| clients | العملاء والتسويق | محمد الشرعبي | ليلى (واتساب)، ماجد (المحتوى والتصميم)، سلمى (التسويق الرقمي) |

Plus the CEO (the owner, display name to be confirmed) and the executive assistant سارة.

## Decisions
- SPEC.md is kept exactly as the owner sent it; the owner's answers live here.
- Playwright tests use the preinstalled Chrome at $CHROME_PATH.
- At the end of every phase the office interface is published to the gh-pages branch for GitHub Pages (the owner works from a phone only). The repository is public.
- The spec is cut off after phase 2 item 8. Phases 3 to 6 are not to be invented.

## Left
Everything in phase 1, once the names are approved.
