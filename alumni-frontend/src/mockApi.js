const KEY = 'alumni_demo_db';
const uid = () => Math.random().toString(36).slice(2, 10);
const ago = d => new Date(Date.now() - d * 864e5).toISOString();

const seed = () => ({
  users: [
    { _id: 'a1', name: 'Riya Sharma', email: 'riya@demo.com', password: 'demo123', role: 'alumni', company: 'Google', designation: 'Software Engineer', branch: 'CSE', skills: ['react', 'node', 'dsa'], interests: ['web development', 'ai'], openToMentor: true, createdAt: ago(20) },
    { _id: 'a2', name: 'Aman Verma', email: 'aman@demo.com', password: 'demo123', role: 'alumni', company: 'Microsoft', designation: 'Cloud Engineer', branch: 'CSE', skills: ['aws', 'azure', 'docker', 'kubernetes'], interests: ['cloud computing', 'devops'], openToMentor: true, createdAt: ago(18) },
    { _id: 'a3', name: 'Neha Gupta', email: 'neha@demo.com', password: 'demo123', role: 'alumni', company: 'Amazon', designation: 'Data Scientist', branch: 'CSE', skills: ['python', 'machine learning', 'sql'], interests: ['ai', 'data science'], openToMentor: true, createdAt: ago(15) },
    { _id: 'a4', name: 'Karan Singh', email: 'karan@demo.com', password: 'demo123', role: 'alumni', company: 'Zerodha', designation: 'Backend Engineer', branch: 'CSE', skills: ['node', 'mongodb', 'python', 'aws'], interests: ['fintech', 'cloud computing'], openToMentor: true, createdAt: ago(10) },
    { _id: 's1', name: 'Demo Student', email: 'student@demo.com', password: 'demo123', role: 'student', company: 'Google', branch: 'CSE', skills: ['react', 'node', 'aws'], interests: ['web development', 'cloud computing'], createdAt: ago(5) },
    { _id: 'adm', name: 'Placement Cell', email: 'admin@demo.com', password: 'admin123', role: 'admin', createdAt: ago(30) },
  ],
  requests: [],
  referrals: [
    { _id: 'r1', alumni: 'a1', title: 'SDE Intern', company: 'Google', description: 'Summer internship referral for strong DSA and web skills.', requiredSkills: ['dsa', 'react'], applicants: [], createdAt: ago(2) },
    { _id: 'r2', alumni: 'a2', title: 'Cloud Support Associate', company: 'Microsoft', description: 'Entry-level role on the Azure support team.', requiredSkills: ['azure', 'linux'], applicants: [], createdAt: ago(1) },
  ],
  messages: [],
});

const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return d; } catch {} const d = seed(); save(d); return d; };
const save = d => localStorage.setItem(KEY, JSON.stringify(d));

const norm = a => (a || []).map(s => s.trim().toLowerCase()).filter(Boolean);
const overlap = (a, b) => { const A = new Set(norm(a)), B = new Set(norm(b)); if (!A.size || !B.size) return 0; let c = 0; A.forEach(x => B.has(x) && c++); return c / new Set([...A, ...B]).size; };
const score = (s, a) => Math.round((0.5 * overlap(s.skills, a.skills) + 0.3 * overlap(s.interests, a.interests) +
  0.2 * (s.company && a.company && s.company.toLowerCase() === a.company.toLowerCase() ? 1 : 0)) * 100);

const pub = u => { if (!u) return u; const { password, ...rest } = u; return rest; };
const brief = u => u && ({ _id: u._id, name: u.name, email: u.email, company: u.company, designation: u.designation });
const fail = (status, error) => Promise.reject({ response: { status, data: { error } } });
const ok = data => Promise.resolve({ data });
const REPLIES = ['Happy to help! What would you like to focus on first?', 'Great question. Send me your resume and I will take a look.', 'Sure, let us discuss it in our session.', 'Sounds good. Keep practising DSA and build one solid project.'];

function handle(method, url, body = {}, params = {}) {
  const db = load();
  const meId = sessionStorage.getItem('token');
  const me = db.users.find(u => u._id === meId);
  const need = (...roles) => !me ? fail(401, 'Unauthorized') : roles.length && !roles.includes(me.role) ? fail(403, 'Forbidden') : null;
  let m;

  if (method === 'post' && url === '/auth/register') {
    const { name, email, password, role } = body;
    if (db.users.some(u => u.email === email.toLowerCase())) return fail(400, 'Email already registered');
    const user = { _id: uid(), name, email: email.toLowerCase(), password, role, skills: [], interests: [], openToMentor: true, createdAt: new Date().toISOString() };
    db.users.push(user); save(db); return ok({ token: user._id, user: pub(user) });
  }
  if (method === 'post' && url === '/auth/login') {
    const user = db.users.find(u => u.email === body.email.toLowerCase() && u.password === body.password);
    return user ? ok({ token: user._id, user: pub(user) }) : fail(400, 'Invalid credentials');
  }
  if (url === '/auth/me') {
    if (!me) return fail(401, 'Unauthorized');
    if (method === 'get') return ok(pub(me));
    if (method === 'put') { ['company', 'designation', 'branch', 'skills', 'interests', 'openToMentor', 'batch', 'course', 'location', 'domain', 'linkedin', 'careerPath'].forEach(k => body[k] !== undefined && (me[k] = body[k])); save(db); return ok(pub(me)); }
  }
  if (method === 'get' && url === '/public/overview') return ok({ alumni: [], opportunities: [] }); // frontend-only build uses sample data on the landing page
  if (method === 'get' && url === '/alumni') {
    const e = need(); if (e) return e;
    const q = (params.q || '').toLowerCase();
    return ok(db.users.filter(u => u.role === 'alumni' && u.openToMentor &&
      `${u.name} ${u.company} ${u.designation} ${(u.skills || []).join(' ')}`.toLowerCase().includes(q)).map(pub));
  }
  if (method === 'get' && url === '/alumni/match') {
    const e = need('student'); if (e) return e;
    return ok(db.users.filter(u => u.role === 'alumni' && u.openToMentor).map(a => ({ alumni: pub(a), score: score(me, a) }))
      .sort((x, y) => y.score - x.score).slice(0, 5));
  }
  if (url === '/requests' && method === 'post') {
    const e = need('student'); if (e) return e;
    const r = { _id: uid(), student: me._id, alumni: body.alumni, message: body.message, status: 'pending', createdAt: new Date().toISOString() };
    db.requests.push(r); save(db); return ok(r);
  }
  if (url === '/requests/mine' && method === 'get') {
    const e = need(); if (e) return e;
    const f = me.role === 'alumni' ? 'alumni' : 'student';
    return ok(db.requests.filter(r => r[f] === me._id).map(r => ({ ...r, student: brief(db.users.find(u => u._id === r.student)), alumni: brief(db.users.find(u => u._id === r.alumni)) })).reverse());
  }
  if ((m = url.match(/^\/requests\/(\w+)\/(accept|reject)$/)) && method === 'patch') {
    const e = need('alumni'); if (e) return e;
    const r = db.requests.find(x => x._id === m[1] && x.alumni === me._id); if (!r) return fail(404, 'Not found');
    if (m[2] === 'accept') { r.status = 'accepted'; r.scheduledAt = body.scheduledAt; const c = () => 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]; r.meetLink = `https://meet.google.com/${c()}${c()}${c()}-${c()}${c()}${c()}${c()}-${c()}${c()}${c()}`; }
    else r.status = 'rejected';
    save(db); return ok(r);
  }
  if (url === '/referrals' && method === 'get') {
    const e = need(); if (e) return e;
    return ok(db.referrals.map(r => ({ ...r, alumni: brief(db.users.find(u => u._id === r.alumni)), applicants: r.applicants.map(a => ({ ...a, studentName: db.users.find(u => u._id === a.student)?.name })) })).reverse());
  }
  if (url === '/referrals' && method === 'post') {
    const e = need('alumni'); if (e) return e;
    const r = { _id: uid(), ...body, alumni: me._id, applicants: [], createdAt: new Date().toISOString() };
    db.referrals.push(r); save(db); return ok(r);
  }
  if ((m = url.match(/^\/referrals\/(\w+)\/apply$/)) && method === 'post') {
    const e = need('student'); if (e) return e;
    const r = db.referrals.find(x => x._id === m[1]); if (!r) return fail(404, 'Not found');
    if (r.applicants.some(a => a.student === me._id)) return fail(400, 'Already applied');
    r.applicants.push({ student: me._id, resumeUrl: body.resumeUrl, status: 'applied' }); save(db); return ok(r);
  }
  if ((m = url.match(/^\/referrals\/(\w+)\/applicants\/(\w+)$/)) && method === 'patch') {
    const e = need('alumni'); if (e) return e;
    const a = db.referrals.find(x => x._id === m[1] && x.alumni === me._id)?.applicants.find(x => x.student === m[2]);
    if (!a) return fail(404, 'Not found'); a.status = body.status; save(db); return ok({});
  }
  if ((m = url.match(/^\/chat\/([\w_]+)$/))) {
    const e = need(); if (e) return e;
    if (!m[1].split('_').includes(me._id)) return fail(403, 'Forbidden');
    if (method === 'get') return ok(db.messages.filter(x => x.room === m[1]));
    if (method === 'post') {
      const msg = { _id: uid(), room: m[1], sender: me._id, text: body.text };
      db.messages.push(msg); save(db);
      const other = m[1].split('_').find(id => id !== me._id);
      setTimeout(() => { const d = load(); d.messages.push({ _id: uid(), room: m[1], sender: other, text: REPLIES[Math.floor(Math.random() * REPLIES.length)] }); save(d); }, 1200);
      return ok(msg);
    }
  }
  if (url === '/admin/stats' && method === 'get') {
    const e = need('admin'); if (e) return e;
    const apps = db.referrals.flatMap(r => r.applicants);
    return ok({ students: db.users.filter(u => u.role === 'student').length, alumni: db.users.filter(u => u.role === 'alumni').length,
      pending: db.requests.filter(r => r.status === 'pending').length, accepted: db.requests.filter(r => r.status === 'accepted').length,
      referrals: db.referrals.length, applications: apps.length, referred: apps.filter(a => a.status === 'referred').length, messages: db.messages.length });
  }
  if (url === '/admin/users' && method === 'get') { const e = need('admin'); if (e) return e; return ok(db.users.filter(u => u.role !== 'admin').map(pub).reverse()); }
  if ((m = url.match(/^\/admin\/users\/(\w+)$/)) && method === 'delete') {
    const e = need('admin'); if (e) return e; db.users = db.users.filter(u => u._id !== m[1] || u.role === 'admin'); save(db); return ok({ ok: true });
  }
  return fail(404, `No mock route for ${method.toUpperCase()} ${url}`);
}

export const mockApi = {
  get: (url, cfg = {}) => handle('get', url, {}, cfg.params),
  post: (url, body) => handle('post', url, body),
  put: (url, body) => handle('put', url, body),
  patch: (url, body) => handle('patch', url, body),
  delete: url => handle('delete', url),
};
