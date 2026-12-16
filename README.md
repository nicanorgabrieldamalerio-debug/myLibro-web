# myLibro – Library Information System (MSU Naawan – Integrated Developmental School)

Frontend-only web app (React + Vite + Tailwind CSS). It uses **mock/sample data** that follows the SRS (no backend or database).
The mock API lives in `src/mock/mockApi.js`; data is saved in the browser's localStorage, so it survives a refresh.

**Live site (Vercel):** https://mylibro-web.vercel.app/
**GitHub:** https://github.com/nicanorgabrieldamalerio-debug/myLibro-web.git

## Roles and demo accounts
| Role | Login page | Login | Password |
|---|---|---|---|
| Admin | `/admin/login` | `admin01` | `admin123` |
| Student | `/login` | `student@email.com` | `demo123` |
| Faculty | `/faculty/login` | `faculty@institution.edu` | `demo123` |

Other sample records: a **Pending** student (`pending@email.com`) and a **Deactivated** faculty account to demonstrate Account Approvals,
a pending borrow request, an overdue book (Gen. Physics IV), returned books, and sample e-books.
To restore the original sample data, clear this site's data in the browser (F12 → Application → Storage → Clear site data), then refresh.

## SRS traceability (Table 33: Required user interface screens)
| Screen | User | Route | SRS requirements |
|---|---|---|---|
| Admin Login | Admin | `/admin/login` | FR-AUTH-001 |
| Student/Faculty Login and Sign-Up | Student, Faculty | `/login`, `/signup`, `/faculty/login`, `/faculty/signup` | FR-AUTH-002, 003, 006 |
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

## Layout and appearance (all roles)
- **Sidebar menu:** the ▯ button at the top left collapses the sidebar to icons only (hover an icon to see its name) and expands it again. The choice is remembered. On phones the same button opens the menu as a slide-in drawer (tap outside or press Esc to close).
- **Profile menu:** click your avatar at the top right for Edit Profile, Settings & Privacy, Appearance, Help & Support, and Sign out. Works with the keyboard too (Enter to open, ↑ ↓ to move, Esc to close).
- **Appearance (Light / Dark):** Profile menu → Appearance, or Settings & Privacy → Appearance. Saved per account in the browser; the first time, it follows the computer's own Light/Dark setting. The login and sign-up pages (student, faculty, admin) always use Light.

## Run locally
Requires Node.js 26 (check with `node -v`) and npm.
```bash
npm ci             # install the exact versions in package-lock.json
npm run dev        # http://localhost:5173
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
                     Account (Edit Profile, Settings & Privacy, Help & Support)
src/mock/mockApi.js  mock API + sample data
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