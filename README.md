# Alumni Referral & Mentorship Ecosystem (PT396)

React (Vite) + Node/Express + MongoDB + Socket.io. Firebase notifications and Google Meet links are optional add-ons.

## Run it (two terminals, or double-click the two .bat files on Windows)

    # Terminal 1: backend  (http://localhost:5000)
    cd server
    npm install
    npm run dev

    # Terminal 2: frontend (http://localhost:5173)
    cd client
    npm install
    npm run dev

Open http://localhost:5173. Keep both terminals open.

## Database: nothing to install
`server/.env` ships with `MONGO_URI=` empty. In that case the server starts its own MongoDB and keeps the data in `server/data`,
so accounts, requests, referrals and chats survive restarts. The very first start downloads the MongoDB program once
(a few minutes, needs internet). Demo data is added automatically the first time.

To use your own MongoDB instead, put its address in `server/.env`:

    MONGO_URI=mongodb://127.0.0.1:27017/alumni_ecosystem          # local MongoDB
    MONGO_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxx.mongodb.net/alumni_ecosystem   # Atlas

Demo data is added when the database has no users. To start clean, set `SEED_DEMO=false` in `server/.env` before the first start and add your own admin with `ADMIN_EMAIL` and `ADMIN_PASSWORD`. If demo data was already added, stop the server, delete `server/data` (built-in database) or drop the database (your own MongoDB), then start again.
Set `SEED_DEMO=false` in `.env` to turn demo data off. To start fresh with the built-in database, stop the server and delete `server/data`.

## Demo logins
| Role | Email | Password |
|---|---|---|
| Student | student@demo.com | demo123 |
| Alumni | aarav@demo.com (also nisha@, rohit@, fatima@, siddharth@, prerna@, kunal@, megha@, aditya@) | demo123 |
| Admin | admin@demo.com | admin123 |

## What is real
- Accounts, JWT login, roles, hashed passwords (bcrypt)
- Skill / interest / company matching, alumni search
- Mentorship requests, accept and schedule, referrals and applicants
- Real-time chat (Socket.io) with history saved in MongoDB
- **In-app video call (WebRTC):** a private one-to-one call between a student and an alumnus after a mentorship request is accepted. Start it from Chat (Video call button) or from the accepted request. The other person gets an "is calling you" banner. Mute, camera on/off and leave are included. Calls are refused for people without an accepted request
- Public landing page that reads alumni and openings from the database (shows sample data only while the database has no alumni)
- Admin overview and user management

## Optional integrations (work without them; features just stay off)
- **Google Meet links:** enable the Calendar API in Google Cloud, create an OAuth client, get a refresh token for the organiser account, then set
  `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` in `server/.env`. Without them, accepting a request works but no Meet link is created.
- **Push notifications:** create a Firebase project with Cloud Messaging. Put the service-account JSON on one line in `FIREBASE_SERVICE_ACCOUNT`
  (server `.env`), and the web config values in `client/.env` (see `client/.env.example`) and `client/public/firebase-messaging-sw.js`.

## Video call notes
- The browser asks for camera and microphone permission. Calls work on `localhost` and on `https` sites only.
- The server only relays the connection set-up (Socket.io). Audio and video go directly between the two browsers.
- A free public STUN server is used to find the route. On strict college or office networks a TURN relay server may also be needed; add it in `client/src/pages/VideoCall.jsx` (the `ICE` setting).
- To try it on one computer, log in as two different people in two different browsers (or one normal and one private window) and open the call from each.
- This is in addition to the Google Meet link, which stays available on accepted requests.

## Troubleshooting
- **"Cannot reach the server":** the backend is not running. Start Terminal 1 and wait for `Server running on 5000`.
- **Server says `Database error`:** your `MONGO_URI` is wrong or that MongoDB is not running. Empty it to use the built-in database.
- **Port already in use:** close old terminals (`taskkill /F /IM node.exe`) and start again.
- **Browser blocked by CORS:** set `CLIENT_URL` in `server/.env` to the exact address in your browser bar. Any localhost port is allowed by default.

## API overview
POST /api/auth/register | login, GET/PUT /api/auth/me · GET /api/public/overview (no login)
GET /api/alumni?q= · GET /api/alumni/match · POST /api/requests · GET /api/requests/mine · PATCH /api/requests/:id/accept|reject
GET|POST /api/referrals · POST /api/referrals/:id/apply · PATCH /api/referrals/:id/applicants/:studentId
GET /api/chat/:room (+ Socket.io events join, message; video call events call:join, call:signal, call:leave) · GET /api/admin/stats|users, DELETE /api/admin/users/:id (admin only)

## What is in this repository
| Folder | What it is |
|---|---|
| `server` | Node/Express backend with MongoDB and Socket.io |
| `client` | React frontend that talks to the backend (full version) |
| `frontend-demo` | The same screens with built-in sample data, no server needed. Published on GitHub Pages |

## Put the whole project on GitHub (one go)
1. Create an empty repository on github.com (for example `alumni-ecosystem`), with no README.
2. Double-click `push-to-github.bat` (or run the commands below from this folder), paste the repository address when asked.

       git init
       git add .
       git commit -m "Alumni Referral and Mentorship Ecosystem"
       git branch -M main
       git remote add origin https://github.com/YOUR_USERNAME/alumni-ecosystem.git
       git push -u origin main

3. On GitHub open Settings, then Pages, and set Source to **GitHub Actions**.
4. Open the Actions tab and wait for "Deploy demo site to GitHub Pages" to turn green.
5. The demo site is at [(https://yodhaadarsh.github.io/Alumni-Referral-Mentorship-Ecosystem)]

The included `.gitignore` keeps `server/.env` (secrets) and `server/data` (database files) out of GitHub.
After cloning on another computer: copy `server/.env.example` to `server/.env`, then follow "Run it" above.

GitHub Pages hosts only the demo (frontend-demo). The real backend needs a Node host (for example Render or Railway) and MongoDB Atlas.
Then set `VITE_API_URL` in `client/.env` to the backend address and `CLIENT_URL` on the backend to your site address.
