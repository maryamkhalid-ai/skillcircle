# SkillCircle (MERN version)

**A Study Group and Skill-Swap Platform for Students**
Web Technologies semester project, Institute of Space Technology. Team: Skill Squad (CS-05-B).

Students make a profile with their courses, free time, skills they can teach and skills they want to learn. SkillCircle matches them with study partners and skill-swap partners. Every group has a live chat, shared notes and a session planner. One admin verifies users, handles reports and watches the numbers.

## Tech stack: MERN

| Letter | Technology | Used for |
|---|---|---|
| **M** | MongoDB + Mongoose | Database (users, groups, messages, notes, sessions, ratings, reports, swaps, notifications) |
| **E** | Express.js | REST API (`/api/...`) |
| **R** | React 19 + Vite | Frontend (single-page app, React Router, custom CSS design, lucide icons) |
| **N** | Node.js | Runs the server |

Also: **Socket.IO** (live chat, typing, online status, live notifications), **bcrypt** (password hashing), **Nodemailer** (emails), **express-session + connect-mongo** (login sessions saved in MongoDB), **Helmet** and **express-rate-limit** (security). The design is plain CSS in `client/src/styles.css` (no Bootstrap).

---

## How to run it on Windows (step by step)

### Step 1: Install the tools (one time only)

1. **Node.js**: download the **LTS** version from https://nodejs.org and install it (just keep clicking Next).
2. **MongoDB**: pick ONE option.
   - **Option A, on your laptop (easiest):** download **MongoDB Community Server** from https://www.mongodb.com/try/download/community and install it with the default settings. Keep the tick on **"Install MongoDB as a Service"** (so it starts by itself) and on **"Install MongoDB Compass"** (an app to look inside your database).
   - **Option B, in the cloud (free):** make a free cluster on https://www.mongodb.com/atlas, create a database user, allow your IP address, and copy the connection string. See Step 3.
3. **VS Code**: https://code.visualstudio.com

To check Node.js is installed, open a terminal and type `node -v`. You should see a version number like `v22.x.x`.

### Step 2: Open the project

1. Unzip `skillcircle-mern.zip` (right-click, **Extract All**).
2. Open VS Code, then **File > Open Folder** and choose the `skillcircle-mern` folder.
3. Open the terminal inside VS Code: **Terminal > New Terminal** (or press ``Ctrl + ` ``).

### Step 3: Only if you use MongoDB Atlas (Option B)

In the `server` folder, copy `.env.example` and name the copy `.env`. Open `.env` and change the `MONGO_URI` line to your Atlas connection string, for example:

```
MONGO_URI=mongodb+srv://myuser:mypassword@cluster0.abcde.mongodb.net/skillcircle
```

If you installed MongoDB on your laptop (Option A), skip this step. The app already knows how to find it.

### Step 4: Run these 3 commands in the VS Code terminal

```bash
npm run setup     # installs everything (takes 1-3 minutes the first time)
npm run seed      # creates the admin account and demo data
npm run dev       # starts the backend and the frontend together
```

When you see `SkillCircle API running` and `Local: http://localhost:5173`, open **http://localhost:5173** in your browser.

To stop the app, click in the terminal and press **Ctrl + C**. Next time you only need `npm run dev`.

### Logins

| Who | Email | Password |
|---|---|---|
| Admin | admin@skillcircle.local | admin123 |
| Main demo student (has the most data) | maryam@st.ist.edu.pk | Password123 |
| Other demo students | ali@, ayesha@, bilal@, fatima@, sara@, hamza@st.ist.edu.pk (usman@gmail.com is unverified) | Password123 |

**To see live chat working:** open the site in two browsers (for example Chrome and Edge, or one normal window and one Incognito window), log in as two different students and open the same group.

**Careful:** `npm run seed` deletes all SkillCircle data and creates the demo data again. Run it only when you want a fresh start.

### If something goes wrong

| Message | Fix |
|---|---|
| `'npm' is not recognized` | Node.js is not installed, or VS Code was open while you installed it. Close and reopen VS Code. |
| `Cannot connect to MongoDB` | MongoDB is not running. Press Windows key, type **Services**, find **MongoDB Server**, click **Start**. If you use Atlas, check `MONGO_URI` in `server/.env` and that your IP is allowed in Atlas. |
| `running scripts is disabled on this system` (PowerShell) | In the VS Code terminal, click the **v** next to **+** and choose **Command Prompt**, then run the commands again. |
| `Port 5000 is already in use` | Another program uses port 5000. In `server/.env` set `PORT=5001`, and in `client/vite.config.js` change both `5000` to `5001`. |
| `Too many attempts` when logging in | The login limit (10 tries per 15 minutes) kicked in. Wait, or stop and start the server again. |

### Emails

If `SMTP_HOST` in `server/.env` is empty, emails (verification link, password reset, session invites, reminders) are **printed in the terminal** instead of being sent, so you can copy the link from there. To send real emails with Gmail: turn on 2-Step Verification in your Google account, create an **App Password**, and fill in the `SMTP_*` values in `server/.env`.

**Verification:** anyone who signs up with an email ending in `ist.edu.pk` (sub-domains like `st.ist.edu.pk` count too) gets a verification link. Everyone else waits for the admin to press **Verify**. Change it with `UNI_EMAIL_DOMAIN` in `server/.env`.

---

## Modules and where the code is

| # | Module (owner) | Backend (`server/`) | Frontend (`client/src/`) |
|---|---|---|---|
| 1 | Authentication & Verification (Sara) | `routes/auth.js`, `middleware/auth.js`, `models/User.js` | `pages/Auth.jsx`, `context/AuthContext.jsx`, `components/ProtectedRoute.jsx` |
| 2 | User Profile & Skills (Maryam) | `routes/users.js`, `models/User.js` | `pages/Profile.jsx` |
| 3 | Study Group Management (Maryam) | `routes/groups.js`, `models/Group.js` | `pages/Groups.jsx`, `pages/GroupPage.jsx` |
| 4 | Smart Matching (Sara) | `routes/matches.js` | `pages/Matches.jsx`, `pages/Dashboard.jsx` |
| 5 | Group Chat & Shared Notes (Hamza) | `socket.js`, `routes/groups.js`, `models/Message.js`, `models/Note.js` | `pages/GroupPage.jsx` (Chat and Notes tabs) |
| 6 | Session Scheduling & Notifications (Hamza) | `routes/sessions.js`, `utils/reminders.js`, `utils/notify.js`, `routes/notifications.js` | `pages/Sessions.jsx`, `components/SessionCard.jsx`, bell in `components/NavBar.jsx` |
| 7 | Ratings & Reviews (Maryam) | `routes/ratings.js`, `models/Rating.js` | `pages/Sessions.jsx` (Rate card), `pages/Profile.jsx` (reviews) |
| 8 | Admin Dashboard & Reports (Sara) | `routes/admin.js`, `models/Report.js` | `pages/Admin.jsx` |

## Features

**From the proposal**
- Sign up and log in for students and admin; passwords hashed with bcrypt; login sessions stored in MongoDB
- Verification by university email link, or by admin approval. Unverified students can look around but cannot create or join groups
- Profile with courses, free time, and skills to teach or learn (add, change, delete)
- Create, search, join and leave study groups; the creator can edit, delete and remove members
- Smart matching for study partners and skill-swap partners
- Live group chat (Socket.IO) and shared notes that all members can add, edit and read
- Sessions with date, time, topic and place; members accept or decline; reminder notification and email 1 hour before
- 1 to 5 star ratings and reviews after a completed session; the average shows on the profile
- Admin: verify, block and delete users, handle reports, and see totals for users, active groups and completed sessions

**Added on top**
- Match score (0 to 100%) with reasons, like "Free together 2 h/week (Mon)" or "Perfect two-way swap"
- Skill-swap requests (send, accept, decline, cancel). Accepting opens a private 2-person swap room with chat, notes and sessions
- Live notification bell (Socket.IO) for invites, swap requests, ratings, new notes and joins
- Report a user, which goes to the admin's Reports tab ("Block user & resolve" in one click)
- Online status and "is typing..." indicator in chat
- Forgot password / reset by email link (valid for 1 hour)
- Calendar month view, "Add to Google Calendar" and `.ics` download
- Badges (Verified, First Session, 10 Sessions, Top Mentor, Multi-skilled) and a leaderboard
- Dark mode, and a layout that works on phones
- Security: Helmet headers with a Content Security Policy, rate-limited login, sign-up and reset, server-side checks on every input, search text escaped before it goes into a MongoDB regex, React escapes all output (no XSS), session cookie is `httpOnly`
- Admin charts for sign-ups and the most popular skills

## How matching works (`server/routes/matches.js`)

For every other active student it checks:
1. **Same courses**: courses in both profiles
2. **They teach what you want**: their "offer" skills that match your "want" skills
3. **You teach what they want**: the other way round
4. **Free time overlap**: minutes per week where both are free on the same day

Study score = shared courses (up to 60) + shared free time (up to 40).
Swap score = they can teach you (45) + you can teach them (35) + shared free time (up to 20). Unverified students get 10 points less.

The leaderboard and the admin statistics use **MongoDB aggregation pipelines** (`$group`, `$lookup`, `$unwind`).

## Database design (MongoDB collections)

| Collection | What it stores |
|---|---|
| `users` | Account, profile, and **embedded** arrays `courses`, `skills [{name, type, level}]` and `availability [{day, start, end}]` |
| `groups` | Group info and **embedded** `members [{user, role, joinedAt}]` |
| `messages` | Chat messages (`group`, `user`, `content`) |
| `notes` | Shared notes (`group`, `author`, `updatedBy`, `title`, `content`) |
| `studysessions` | Sessions with **embedded** `responses [{user, response}]` |
| `ratings` | `session`, `rater`, `ratee`, `stars`, `review` (unique per session + rater + ratee) |
| `reports`, `swaprequests`, `notifications` | Reports, skill-swap requests, bell notifications |
| `login_sessions` | Created automatically for login sessions |

Data that is always read together with its parent (skills, members, responses) is **embedded**. Data that grows without limit (messages, notes, ratings) is in its **own collection** and **referenced** by id, then joined with Mongoose `populate()`.

## API overview

All routes return JSON. Routes marked * need a login.

| Method | Route | What it does |
|---|---|---|
| POST | `/api/auth/register`, `/login`, `/logout`, `/forgot`, `/reset` | Accounts |
| GET | `/api/auth/me`, `/api/auth/verify/:token` | Current user, email verification |
| GET/PUT | `/api/users/me` * | My profile |
| POST/PUT/DELETE | `/api/users/me/skills[/:id]`, `/me/courses`, `/me/availability[/:id]` * | Profile items |
| GET | `/api/users/:id` *, POST `/api/users/:id/report` * | View a profile, report a user |
| GET/POST | `/api/groups` * | Search and create groups |
| GET/PUT/DELETE | `/api/groups/:id` * | One group |
| POST | `/api/groups/:id/join`, `/leave`; DELETE `/:id/members/:userId` * | Membership |
| GET | `/api/groups/:id/messages` * | Chat history (new messages go through Socket.IO) |
| GET/POST/PUT/DELETE | `/api/groups/:id/notes[/:noteId]` * | Shared notes |
| GET | `/api/matches`, `/api/matches/leaderboard` * | Matching, leaderboard |
| GET/POST | `/api/sessions`, `/api/sessions/group/:groupId` * | Sessions |
| POST | `/api/sessions/:id/respond`, `/complete`, `/cancel`; GET `/:id/ics` * | Session actions |
| GET/POST | `/api/ratings/pending`, `/api/ratings` * | Ratings |
| GET/POST | `/api/swaps`, `/api/swaps/:id/accept`, `/decline`, `/cancel` * | Skill swaps |
| GET/POST | `/api/notifications`, `/read-all`, `/:id/read` * | Notification bell |
| GET/POST/DELETE | `/api/admin/stats`, `/users`, `/users/:id/verify`, `/users/:id/status`, `/reports`, `/reports/:id`, `/groups` * (admin only) | Admin |

Socket.IO events: `join-group`, `leave-group`, `chat`, `typing`, `presence`, `notification`, `removed`.

## Running it as one server (for the demo or for hosting)

```bash
npm run build     # builds the React app into client/dist
npm start         # Express serves the API and the React app together
```

Then open **http://localhost:5000**.

### Deploying to Vercel (free)

`vercel.json` and `api/index.js` are ready: Vercel serves the React app and runs Express and Socket.IO as one function.

1. Import the GitHub repo on https://vercel.com/new.
2. Connect a **MongoDB Atlas** database (Vercel's Storage tab can create a free one and sets `MONGODB_URI`).
3. Add the environment variables `ADMIN_PASSWORD` and `DEMO_PASSWORD` (your own private values) and deploy. If the database has no users yet, the deploy adds the admin account and the demo data. It never changes a database that already has users.

Limits on Vercel: session reminders are only sent while someone is using the site, and live chat reaches people on the same server instance (a page refresh always shows every message).

### Deploying to Render (free)

1. Push the project to GitHub (the `.gitignore` already leaves out `node_modules` and `.env`).
2. Create a free **MongoDB Atlas** cluster and copy its connection string.
3. On https://render.com create a **Web Service** from your repo with:
   - Build command: `npm run setup && npm run build`
   - Start command: `npm start`
   - Environment variables: `MONGO_URI` (Atlas string), `SESSION_SECRET` (any long random text), `NODE_ENV=production`, `CLIENT_URL=https://your-app.onrender.com`
4. Run `npm run seed` once from your laptop with `MONGO_URI` pointing at Atlas to create the admin account.

## Folder structure

```
skillcircle-mern/
├── package.json             One-command scripts: setup, seed, dev, build, start
├── server/                  BACKEND (Node + Express + MongoDB)
│   ├── server.js            Express app, sessions, Socket.IO, serves React build
│   ├── socket.js            Live chat, typing, online status
│   ├── config/db.js         Mongoose connection
│   ├── models/              9 Mongoose schemas
│   ├── middleware/auth.js   requireLogin / requireAdmin / requireVerified
│   ├── routes/              One file per module (REST API)
│   ├── utils/               Mailer, notifications, reminder job, stats, helpers
│   ├── seed/seed.js         Admin account + demo data
│   └── .env.example         Settings template
└── client/                  FRONTEND (React + Vite)
    ├── vite.config.js       Dev server on 5173, forwards /api and /socket.io to 5000
    └── src/
        ├── main.jsx, App.jsx    Entry point and routes
        ├── api.js               fetch() helper
        ├── context/             AuthContext (user + socket), ToastContext
        ├── components/          NavBar, SessionCard, ProtectedRoute, small UI parts
        └── pages/               One file per page
```

## Design (v3, approved website design)

- **Look**: sand background `#EFE9E2`, white rounded cards, pill buttons, dotted progress rings, font **Outfit** (bundled, works offline). Accents: orange `#E9703F`, slate `#8FA4B8`, green `#5CC46A`, pink `#E26BD0`, lilac `#C9BCF4`, beige `#DDD3C2`. Dark mode included (button in the profile menu).
- **Logo**: orange + pink "S" arcs. Files in `client/public/brand/`; in React use `<Logo />` / `<LogoMark />` from `components/ui.jsx`.
- All colours are CSS variables at the top of `client/src/styles.css`.

### Profile pictures (avatars)

- When you sign up or edit your profile you can **pick one of 16 built-in avatars** or **upload your own photo** (JPG, PNG or WebP). "Use my initials" goes back to coloured initials.
- The browser crops the photo to a square and shrinks it to 256 x 256 before sending it, so it stays small.
- Saved in MongoDB on the user: `avatar` is `''`, `preset:<name>` or `photo:<time>`, and the photo itself is stored in `photo` (binary). It is served by `GET /api/users/:id/photo` (logged-in users only).
- API: `PUT /api/users/me/avatar` with `{ "preset": "fox" }` or `{ "photo": "data:image/jpeg;base64,..." }`. Avatars show everywhere: header, chat, groups, matches, swaps, leaderboard, admin.

### New in v3

- Points and badges (20 points per session taught, 10 per session joined, 5 per review) and a monthly / all-time leaderboard with a podium.
- Groups can be open or "ask to join" (the creator approves requests); invite a match to a group.
- Swap rooms with progress ring (e.g. 3 of 8 sessions), plan session, rate and report buttons.
- Sessions calendar with coloured dots, "Export all (.ics)", reminder on/off.
- Notifications page with filters and "Send me" switches (saved per user); block users; search people and groups from the header.
- Admin: verify students, reports (suspend / warn / dismiss), manage users, groups, export CSV.

## Old design (v2.1, replaced by v3)

- **Logo**: two people (teal + coral arcs) passing a spark of knowledge (amber) around a circle. Files in `client/public/brand/` (SVG + PNG, light and dark). Favicon: `client/public/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`. In React use `<Logo />` or `<LogoMark />` from `components/ui.jsx`.
- **Palette (complementary + highlight)**: Teal `#0F766E` (primary: trust, growth), Coral `#F2694F` (accent, teal's complement: warmth, calls to action), Amber `#F5B53D` (spark: ratings, badges). Neutrals are tinted teal. Dark mode uses lighter tints (`#2DD4BF`, `#FF8A73`). All text pairs meet WCAG AA.
- **Typography**: Plus Jakarta Sans (bundled via `@fontsource-variable/plus-jakarta-sans`, works offline).
- All colours live as CSS variables at the top of `client/src/styles.css`.
