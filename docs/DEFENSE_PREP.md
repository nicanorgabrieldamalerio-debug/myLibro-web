# Defense prep (CCC 181)
## Commands to know
| Task | Command |
|---|---|
| Run the project | `npm run dev` |
| Production build | `npm run build` |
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
- **How does Dark mode work?** Tailwind `darkMode: 'class'`. Colors are CSS variables in `src/index.css`; adding the `dark` class to `<html>` swaps them, so every page changes at once. The choice is saved in localStorage (`mylibro-theme:<user id>`), and a small script in `index.html` applies it before the page draws (no white flash). Login and sign-up pages are always Light (`src/theme.js` only turns Dark on when someone is signed in).
- **Sidebar collapse?** `src/Shell.jsx`: on desktop it shrinks to icons (saved as `mylibro-sidebar`); on phones it becomes a slide-in drawer.
- **Profile menu?** `ProfileMenu` in `src/Shell.jsx`. Edit Profile and Change Password call `PATCH /me` and `PATCH /me/password` in the mock API.
- **Why `node:26-alpine` and `node-version: 26`?** The handouts say to use the same Node.js major version as `node -v` on the laptop, in the Dockerfile and in ci.yml.
- **What is `overrides` in package.json?** It swaps Rollup (the bundler inside Vite) for its WebAssembly build. Windows Smart App Control blocked Rollup's unsigned native file; the WebAssembly build has no such file and works everywhere.
- **Where is the data?** `src/mock/mockApi.js` (seed data and fake API); saved in localStorage.

## Bug-fix practice (5 minutes max)
Break one thing on purpose and fix it: a wrong route in `App.jsx`, a typo in a status label in `ui.jsx`, a wrong seed value in `mockApi.js`.
Method to say out loud: reproduce → open browser console (F12) → find the file → fix → show it working → (if asked) rebuild Docker.
