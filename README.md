# 3280 E 5th Avenue – Roommate Application

Static form (`public/`) + one Vercel serverless function (`api/apply.js`) that emails each submission from `3280fifthave@gmail.com` to `3280fifthave@gmail.com` with the subject `5 - Roommate Application - <Applicant Name>`.

## Updating available rooms
Edit `public/rooms.json` and set `"available": true/false` per room (optionally add `"rent": 1000` to show a price). Commit and push – Vercel redeploys in about a minute. You can simply ask Claude, e.g. *"Make rooms 2 and A available and 1 unavailable"*, and it will make that edit and push it.
The server also re-checks availability on submit, so a stale page can't book an unavailable room.

Room photos live in `public/rooms/room-<id>.jpg` (ids: 1–6, A, B).

## Deploy on Vercel
1. Turn on 2-Step Verification for `3280fifthave@gmail.com`, then create a Google **App Password** (Google Account → Security → App passwords).
2. Import this GitHub repo into Vercel (framework preset: *Other*; `vercel.json` already sets the output directory).
3. Add environment variables in Vercel → Project → Settings → Environment Variables:
   - `GMAIL_USER` = `3280fifthave@gmail.com`
   - `GMAIL_APP_PASSWORD` = the 16-character app password
4. Deploy, submit a test application, and confirm the email arrives.

## Local
```
npm install
npm test          # validation tests
npx vercel dev    # run site + API locally (needs the env vars above)
```

## Validation notes
- Every field is required; conditional blocks (school, employment, references) become required when selected. Validation runs in the browser and again on the server (`public/validate.js` is shared).
- Employer phone check: rejects toll-free numbers (800/888/877/866/855/844/833) and numbers with an extension, and requires the applicant to tick a box confirming it is the employer's personal number. A phone number alone can't prove whether a line is personal or business, so this is a best-effort check.
