# myLibro – Library Information System (MSU Naawan – Integrated Developmental School)

Frontend-only web app (React + Vite + Tailwind CSS). It uses **mock/sample data** that follows the SRS (no backend or database).
The mock API lives in `src/mock/mockApi.js`; data is saved in the browser's localStorage, so it survives a refresh.

> **Demo limits:** because there is no server, each browser keeps its own copy of the data. A request sent from one device does not reach
> another device, and protections enforced in the browser can be bypassed with developer tools. The real server design
> (database tables, access rules, private e-book storage, scheduled reminders) is in [`docs/BACKEND_PLAN.md`](docs/BACKEND_PLAN.md).

**Live site (Vercel):** https://mylibro-web.vercel.app/
**GitHub:** https://github.com/nicanorgabrieldamalerio-debug/myLibro-web.git

## Roles and demo accounts
| Role | Login page | Login | Password |
|---|---|---|---|
| Head Librarian | `/admin` | `admin01` | `head123` |
| Librarian | `/admin` | `LIB-01` | `lib123` |
| Student | `/login` | `student@email.com` | `demo123` |
| Faculty | `/login` | `faculty@institution.edu` | `demo123` |

Other sample records: a **Pending** student (`pending@email.com`) and a **Deactivated** faculty account to demonstrate Account Management,
pending borrow requests, an approved request waiting for release (Earth Science, Room-use), an overdue book (Gen. Physics IV), returned books,
and sample School Calendar holidays (Bonifacio Day, Immaculate Conception, Christmas Day, Rizal Day, New Year's Day).

**Sample e-books (ready to read):** *Intro to Physics*, *Basic Algebra*, *Earth Science Guide* and *myLibro Library Guide*. Each has a cover,
5 or 6 chapters with worked examples, diagrams and review questions with answers. They are original sample content, generated inside the app
(`src/mock/sampleEbooks.js`), so nothing needs to be hosted. *Study Skills Handbook* is the same kind of PDF but is **not** in the library:
use it to try uploading an e-book as Admin.

**Example data for the E-Book page:**

| Account | Reading history | Pending requests |
|---|---|---|
| `student@email.com` | Intro to Physics, page 3 of 7, Reading; Basic Algebra, 7 of 7, Completed | Gen. Physics I (Room-use) |
| `faculty@institution.edu` | Earth Science Guide, page 4 of 7, Reading; myLibro Library Guide, 6 of 6, Completed | Earth Science (Room-use), Gen. Chemistry I (Loan-out, borrow date: the next school day) |

The demo faculty account has used **2 of 3** Loan-out books this school year (Gen. Physics III on loan + the Gen. Chemistry I request),
so one more Loan-out request can be tried. Its returned books are from the previous school year.

Data saved by an older version of the app is upgraded automatically: the placeholder e-books get the real chapters, and the examples are added
only for an account that has no reading history or pending request of its own (nothing is duplicated or overwritten).
To restore the original sample data, clear this site's data in the browser (F12 → Application → Storage → Clear site data), then refresh.

## SRS traceability (Table 33: Required user interface screens)
| Screen | User | Route | SRS requirements |
|---|---|---|---|
| Admin Login | Admin | `/admin-login` | FR-AUTH-001 |
| Student/Faculty Login and Sign-Up | Student, Faculty | `/login`, `/register` | FR-AUTH-002, 003, 006 |
| Admin Dashboard | Admin | `/admin` | FR-DASH-001, FR-REP-001, 002 |
| Student/Faculty Dashboard | Student, Faculty | `/app` | FR-DASH-002 |
| Account verification and management | Admin | `/admin/accounts` | FR-AUTH-005, FR-USER-001 |
| Accession | Admin | `/admin/accession` | FR-ACC-001 to 008 |
| Disposal reason | Admin | `/admin/disposal` | FR-DISP-001, 002 |
| Book list and availability | All | `/admin/catalog`, `/app/catalog` | FR-CIRC-001 |
| Request to borrow | Student, Faculty | `/app/catalog` (select a book) | FR-CIRC-002 to 004 |
| Request approval and returns | Admin | `/admin/circulation` | FR-CIRC-005 to 010 |
| Clearance visibility and history | Admin, Faculty, Student | `/app/mine`, `/admin/circulation` | FR-CIRC-011, 012 |
| Inventory | Admin | `/admin/inventory` | FR-INV-001 to 003 |
| Reports and analytics | Admin | `/admin/reports` | FR-REP-001 to 010 |
| E-book management and viewer | Admin | `/admin/ebooks` | FR-EBK-001 to 005 |
| Log History | Admin | `/admin/logs` | FR-LOG-001, 002 |
| Edit Profile | Admin, Student, Faculty | `/admin/profile`, `/app/profile` | Profile menu |
| Settings & Privacy (Appearance, password) | Admin, Student, Faculty | `/admin/settings`, `/app/settings` | Profile menu |
| Help & Support | Admin, Student, Faculty | `/admin/help`, `/app/help` | Profile menu |
| E-Book (catalog, reader, reading history) | Student, Faculty | `/app/ebooks`, `/app/ebooks/:id` | E-Book module |
| Notifications (bell + history) | Admin, Student, Faculty | header bell, `/app/notifications`, `/admin/notifications` | Borrowing notifications |
| School Calendar (school year, holidays, closed days, due date check) | Admin | `/admin/calendar` | Due date automation |

## Borrowing, due dates and notifications
- **Flow:** Student/Faculty sends a request → Admin **Approves** (a copy is reserved) → Admin **Releases** the book when the borrower picks it up → Admin **Marks Returned**.
  An approved request that is never picked up can be **Cancelled** (the copy goes back to the shelf).
- **Due date** (calculated once, at Release, in `src/lib/dueDate.js`, school time Asia/Manila):
  - Students, Loan-out: **9:00 AM the day after release**. If that day is a Saturday, Sunday, or a holiday / closed day on the
    **School Calendar**, it moves to the next operating day at 9:00 AM (back-to-back closures included).
  - Faculty, Loan-out: **end of the school year**, by **5:00 PM on its last open day**. If the last day is a weekend or a holiday,
    it moves back to the open day before it (never past the school year). The school year is set by the Admin in **School Calendar**
    (default: SY 2026–2027, June 8, 2026 to April 8, 2027, from DepEd Order No. 009, s. 2026); changing it also moves the due date
    of faculty Loan-out books already on loan in that school year.
  - Room-use: due back the same day by 5:00 PM.
  - Holiday changes apply to books released afterwards; due dates already given stay the same.
- **Faculty Loan-out requests** include the **date they want to borrow the book** (today or later, an open school day, within the school year).
  Limit: **3 Loan-out books per school year** (Pending, Approved, Borrowed and Returned count; Rejected and Cancelled don't). Students: 1 Loan-out at a time.
- **Notifications** (bell at the top right) are created by real events. Students and Faculty: request submitted, approved, rejected, released,
  cancelled, returned, plus a due reminder (within 24 hours), due today, and overdue. **Admin:** every new borrowing request; for faculty
  Loan-out it includes the borrow date and the due date. Each kind appears once per loan. Circulation also shows the **Borrow date** and **Due date** columns.
- **Clearance and History** (one page) shows Pending Borrowing Requests, Unreturned Books (with time left or overdue), and the full Borrowing History.

## E-books
- Students and Faculty open **E-Book** in the sidebar, search by title or author under **Available e-books**, and select a title: it opens in the reader beside the list.
- The page has search, category filters, Continue reading, book cards with My Shelf, and **Reading history**. Borrowing records are in **Clearance and History**.
- The reader (PDF.js) draws each page as an image: Previous/Next (or arrow keys), page number, zoom. There is **no download or print button**,
  no selectable text, right-click and Ctrl+P / Ctrl+S are blocked, and a faint name/ID watermark is drawn on each page. A browser cannot block screenshots.
- The last page read is saved; **My Reading History** lists title, author, first opened, last activity, last page, and Reading/Completed (Completed = reached the last page).

## Layout and appearance (all roles)
- **Sidebar menu:** the ▯ button at the top left collapses the sidebar to icons only (hover an icon to see its name) and expands it again. The choice is remembered. On phones the same button opens the menu as a slide-in drawer (tap outside or press Esc to close).
- **Profile menu:** click your avatar at the top right for Edit Profile, Settings & Privacy, Appearance, Help & Support, and Sign out. Works with the keyboard too (Enter to open, ↑ ↓ to move, Esc to close).
- **Appearance (Light / Dark):** Profile menu → Appearance, or Settings & Privacy → Appearance. **Light is the default**; Dark is used only when it is chosen for that account (saved per account in the browser; it does not follow the computer's dark setting). The login and sign-up pages (student, faculty, admin) always use Light.

## Run locally
Requires Node.js 26 (check with `node -v`) and npm.
```bash
npm ci             # install the exact versions in package-lock.json
npm run dev        # http://localhost:5173
npm test           # due-date rule + mock API tests (node --test)
npm run build      # production build in dist/
```
**Windows note:** `package.json` has an `overrides` entry that uses Rollup's WebAssembly build (`@rollup/wasm-node`).
Windows Smart App Control blocks Rollup's unsigned native file, so the normal build would not start on some laptops.
The WebAssembly build works the same on Windows, Linux (CI, Docker) and Vercel.

## Run with Docker
1. Install Docker Desktop and make sure it is running (Engine running).
2. Run: `docker compose up --build -d`
3. Open: http://localhost:8080
4. Stop: `docker compose down`

Without Compose:
```bash
docker build -t mylibro:1.0 .
docker run -d --name mylibro -p 8080:80 mylibro:1.0
```
After changing code, rebuild:
```bash
docker compose up --build -d
# or, without Compose:
docker build -t mylibro:1.0 .
docker rm -f mylibro
docker run -d --name mylibro -p 8080:80 mylibro:1.0
```
Files: `Dockerfile` (two stages: Node builds the app, Nginx serves `dist/`), `.dockerignore`, `nginx.conf` (sends every route to `index.html`, so refreshing an inner page works), `docker-compose.yml`.

## Deployment
- **Live link:** https://mylibro-web.vercel.app/
- Hosted on **Vercel**, connected to this GitHub repository. Every merge to `main` deploys to production automatically; every pull request gets a preview link.
- `vercel.json` rewrites all paths to `index.html`, so refreshing an inner page (for example `/admin/reports`) does not return a 404.
- No environment variables or secrets are needed (mock data only). Nothing secret is committed; `.env` is git-ignored.
- **Run locally:** see "Run locally" above.
- **Rollback:** Vercel → project → Deployments → pick an earlier *Ready* deployment → ⋯ → *Instant Rollback* / *Promote to Production*.

## CI/CD
`.github/workflows/ci.yml` (GitHub Actions) runs on every push and pull request to `main`: `npm ci` → lint (if present) → test (if present) → `npm run build`.
Flow: feature branch → Pull Request → green CI check + Vercel preview comment → merge → automatic production deployment.

## Project structure
```
src/App.jsx          routes and role guards
src/Shell.jsx        layout: collapsible sidebar, top bar, profile drop-down menu
src/theme.js         Light/Dark theme (saved per account)
src/icons.jsx        line icons used in the sidebar and menus
src/pages/           Auth, Admin (dashboard, accounts, accession, circulation, logs), User, Inventory, Disposal, Reports, EBooks,
                     Account (Edit Profile, Settings & Privacy, Help & Support), EBookReader (student/faculty e-books), Calendar (School Calendar)
src/Notifications.jsx notification bell + Notifications page
src/PdfReader.jsx    protected page-by-page PDF reader (PDF.js, loaded only when an e-book is opened)
src/lib/dueDate.js   due-date rule and school-time helpers (+ dueDate.test.js)
src/mock/mockApi.js  mock API + sample data (+ mockApi.test.js and the upgrade tests mockApi.migrate*.test.js)
src/mock/sampleEbooks.js  the sample e-books: original text and a small PDF builder (cover, chapters, examples, diagrams)
src/ui.jsx           shared components (Badge, Alert, Table, Field, Avatar)
src/index.css        theme colors (Light and Dark) + button/input/card styles
Dockerfile · nginx.conf · docker-compose.yml · .dockerignore · vercel.json
```
## Team
| Name | Role |
| --- | --- |
| Princess Beth Mendez | Project Manager |
| Nicanor Gabriel Damalerio | Developer |
| Jonathan Geronimo Jr. | System Analyst |
## Login pages and role areas

| Page | Who | Lands on |
|---|---|---|
| /login | Student, Faculty | /student/dashboard, /faculty/dashboard |
| /admin-login | Head Librarian, Librarian | /admin/dashboard, /librarian/dashboard |

Authentication still runs in the browser (mock API). A real server must enforce these rules before production use.
