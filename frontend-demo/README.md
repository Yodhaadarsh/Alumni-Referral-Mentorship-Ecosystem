# Alumni Referral & Mentorship Ecosystem: Frontend only (PT396)

React (Vite) frontend with sample data built in. No server or database needed.
Data is kept in your browser's localStorage (clear site data to reset). The login is kept per browser tab, so two tabs can be two different people.

    npm install
    npm run dev      # open http://localhost:5173

Demo logins:
- Student: student@demo.com / demo123
- Alumni: riya@demo.com / demo123 (also aman@, neha@, karan@demo.com)
- Admin: admin@demo.com / admin123

Pages: Login/Register, Find Mentors (match + search), Mentorship requests (accept and schedule),
Referrals, Chat (auto-replies in demo), Admin overview.

## Deploy on GitHub Pages
1. Create an empty repository on GitHub (for example `alumni-frontend`), without a README.
2. In this folder run:

       git init
       git add .
       git commit -m "Alumni ecosystem frontend (Phase 1)"
       git branch -M main
       git remote add origin https://github.com/YOUR_USERNAME/alumni-frontend.git
       git push -u origin main

3. On GitHub open Settings, then Pages, and under Build and deployment set Source to **GitHub Actions**.
4. Open the Actions tab and wait for "Deploy to GitHub Pages" to turn green (about a minute).
5. Your site is at https://YOUR_USERNAME.github.io/alumni-frontend/

The site uses hash links (for example `/#/referrals`) so page refreshes work on GitHub Pages.

## Try the video call (demo)
1. Tab 1: log in as the Student demo, then ask a matched alumnus for mentorship.
2. Tab 2 (a new tab of the same browser): log in as the Alumni demo and accept the request.
3. Tab 1: open Mentorship and click **Video call in app** (or open Chat, choose the person and click **Video call**).
4. Tab 2: click **Join call** in the banner. Allow camera and microphone when the browser asks.
The two tabs talk to each other directly. The full build does the same between two different computers using the server.
