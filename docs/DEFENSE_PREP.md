# Defense prep (CCC 181)
## Commands to know
| Task | Command |
|---|---|
| Run the project | `npm run dev` |
| Production build | `npm run build` |
| Run the tests | `npm test` |
| Rebuild Docker after a change | `docker compose up --build -d` |
| See running containers / logs | `docker ps` · `docker logs mylibro` / `docker compose logs -f` |
| Stop Docker | `docker compose down` |
| New branch → push | `git checkout -b feat/x` · `git add .` · `git commit -m "feat: x"` · `git push -u origin feat/x` |

## Be able to explain
- **git push**: GitHub receives the commit → Actions runs CI (`npm ci`, build) → on a PR, Vercel builds a *preview*; on `main`, Vercel builds *production*.
- **CI vs CD**: CI (GitHub Actions) checks and builds; CD (Vercel) publishes.
- **Why Docker if Vercel hosts it?** Docker proves the project builds and runs the same on any computer. Vercel does not run the Dockerfile.
- **`-p 8080:80`**: laptop port 8080 → container port 80 (Nginx). `package.json` is copied first so Docker's layer cache makes rebuilds fast.
- **404 on refresh**: client-side routing → `vercel.json` rewrite (Vercel) and `try_files $uri /index.html` (nginx.conf, Docker).
- **Bad deployment**: roll back in Vercel → Deployments, then fix on a new branch + PR.
- **How does Dark mode work?** Tailwind `darkMode: 'class'`. Colors are CSS variables in `src/index.css`; adding the `dark` class to `<html>` swaps them, so every page changes at once. Light is the default; Dark is used only if it was chosen for that account. The choice is saved in localStorage (`mylibro-theme:<user id>`), and a small script in `index.html` applies it before the page draws (no white flash). Login and sign-up pages are always Light (`src/theme.js` only turns Dark on when someone is signed in).
- **Sidebar collapse?** `src/Shell.jsx`: on desktop it shrinks to icons (saved as `mylibro-sidebar`); on phones it becomes a slide-in drawer.
- **Profile menu?** `ProfileMenu` in `src/Shell.jsx`. Edit Profile and Change Password call `PATCH /me` and `PATCH /me/password` in the mock API.
- **Why `node:26-alpine` and `node-version: 26`?** The handouts say to use the same Node.js major version as `node -v` on the laptop, in the Dockerfile and in ci.yml.
- **What is `overrides` in package.json?** It swaps Rollup (the bundler inside Vite) for its WebAssembly build. Windows Smart App Control blocked Rollup's unsigned native file; the WebAssembly build has no such file and works everywhere.
- **How is the due date calculated?** `computeDue()` in `src/lib/dueDate.js`, once, when the Admin presses **Release** (the actual loan-out), never from the request date. Students: next day 9:00 AM, skipping Saturdays, Sundays and School Calendar entries until an operating day. Faculty Loan-out: 5:00 PM on the last open day of the school year (moves back if the last day is closed). School time is Asia/Manila (UTC+8). The result is stored on the loan (`due_at`). Tested in `dueDate.test.js` (Mon→Tue, Fri→Mon, holiday Monday→Tue, Christmas + weekend, end of school year on a Saturday or holiday, timezone).
- **Why does faculty choose a borrow date?** So the librarian knows when to have the book ready. It must be today or later, an open school day, and within the school year (`checkBorrowDate()` in `mockApi.js`; the form checks the same rules). The Admin is notified with the borrow date and the due date (`addAdminNotes()`).
- **What is the faculty limit?** 3 Loan-out books per school year (`loanOutUse()`): Pending, Approved, Borrowed and Returned count; Rejected and Cancelled don't. Room-use has no limit. The school year is set in School Calendar (default SY 2026–2027, June 8, 2026 to April 8, 2027, from DepEd Order No. 009, s. 2026).
- **Why a Release step?** Approval reserves a copy; the loan (and the due date) starts when the borrower actually picks up the book.
- **Where do notifications come from?** `notify()` in `mockApi.js` runs inside each event (request, approve, reject, release, cancel, return). Due reminders come from the stored due date (`sweepReminders()`); a real server runs that on a schedule. One notification per loan per kind, so no duplicates.
- **How are e-books protected?** The reader draws pages on a canvas (no text to select), has no download/print button, blocks right-click and Ctrl+P/Ctrl+S, and adds a name watermark. The file is only returned to signed-in Active accounts. Honest limit: in this frontend-only demo the files sit in the browser, and nobody can fully stop screenshots. Real protection needs the server in `docs/BACKEND_PLAN.md` (private storage, short-lived signed links).
- **Where is the data?** `src/mock/mockApi.js` (seed data and fake API); saved in localStorage.
- **Where do the sample e-books come from?** `src/mock/sampleEbooks.js`: the text is written for myLibro, and a small PDF builder turns it into real PDF pages (cover, chapters, worked examples, diagrams, review questions). They open in the same protected reader as uploaded e-books. The example reading history and pending requests are added by `addExamples()` in `mockApi.js`, only for accounts that have none of their own.

## Bug-fix practice (5 minutes max)
Break one thing on purpose and fix it: a wrong route in `App.jsx`, a typo in a status label in `ui.jsx`, a wrong seed value in `mockApi.js`.
Method to say out loud: reproduce → open browser console (F12) → find the file → fix → show it working → (if asked) rebuild Docker.
