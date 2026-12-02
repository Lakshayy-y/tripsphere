const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const uid = () => crypto.randomUUID();
const cookie = (value, maxAge = 60 * 60 * 24 * 14) => `ts_session=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
const clearCookie = 'ts_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0';
const parseCookie = (header = '') => Object.fromEntries(header.split(';').map(v => v.trim().split(/=(.*)/s)).filter(v => v.length > 1));
async function passwordHash(password, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' }, key, 256);
  const b64 = btoa(String.fromCharCode(...new Uint8Array(bits)));
  return `${btoa(String.fromCharCode(...salt))}.${b64}`;
}
async function verifyPassword(password, stored) {
  const [salt64, expected] = stored.split('.');
  const salt = Uint8Array.from(atob(salt64), c => c.charCodeAt(0));
  const actual = await passwordHash(password, salt);
  return actual.split('.')[1] === expected;
}
async function currentUser(request, env) {
  const token = parseCookie(request.headers.get('cookie') || '').ts_session;
  if (!token || !env.DB) return null;
  return await env.DB.prepare('SELECT users.id, users.name, users.email FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.id=? AND sessions.expires_at > ?').bind(token, new Date().toISOString()).first();
}
async function body(request) { try { return await request.json(); } catch { return {}; } }
export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: 'Database is not configured. Create the D1 database and apply migrations first.' }, 503);
  const url = new URL(request.url); const path = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean); const resource = path[0] || ''; const id = path[1]; const method = request.method;
  if (resource === 'health') return json({ ok: true, service: 'TripSphere API' });
  if (resource === 'auth' && method === 'POST') {
    const data = await body(request);
    if (path[1] === 'register') {
      const name = String(data.name || '').trim(); const email = String(data.email || '').trim().toLowerCase(); const password = String(data.password || '');
      if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return json({ error: 'Enter a valid name, email and password (at least 8 characters).' }, 400);
      const exists = await env.DB.prepare('SELECT id FROM users WHERE email=?').bind(email).first(); if (exists) return json({ error: 'An account with this email already exists.' }, 409);
      const userId = uid(); const sessionId = uid(); const hash = await passwordHash(password); const expires = new Date(Date.now() + 14 * 86400000).toISOString();
      await env.DB.batch([env.DB.prepare('INSERT INTO users(id,name,email,password_hash) VALUES(?,?,?,?)').bind(userId,name,email,hash), env.DB.prepare('INSERT INTO sessions(id,user_id,expires_at) VALUES(?,?,?)').bind(sessionId,userId,expires)]);
      return json({ user: { id:userId,name,email } }, 201, { 'set-cookie': cookie(sessionId) });
    }
    if (path[1] === 'login') {
      const email = String(data.email || '').trim().toLowerCase(); const user = await env.DB.prepare('SELECT * FROM users WHERE email=?').bind(email).first();
      if (!user || !(await verifyPassword(String(data.password || ''), user.password_hash))) return json({ error: 'Email or password is incorrect.' }, 401);
      const sessionId = uid(); const expires = new Date(Date.now() + 14 * 86400000).toISOString(); await env.DB.prepare('INSERT INTO sessions(id,user_id,expires_at) VALUES(?,?,?)').bind(sessionId,user.id,expires).run();
      return json({ user: { id:user.id,name:user.name,email:user.email } }, 200, { 'set-cookie': cookie(sessionId) });
    }
  }
  if (resource === 'auth' && path[1] === 'logout' && method === 'POST') { const token = parseCookie(request.headers.get('cookie') || '').ts_session; if (token) await env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(token).run(); return json({ ok:true },200,{'set-cookie':clearCookie}); }
  const user = await currentUser(request, env);
  if (resource === 'auth' && path[1] === 'me' && method === 'GET') return user ? json({ user }) : json({ user:null },401);
  if (!user) return json({ error: 'Please sign in to continue.' }, 401);
  if (resource === 'trips') {
    if (method === 'GET') { const { results } = await env.DB.prepare('SELECT * FROM trips WHERE user_id=? ORDER BY start_date').bind(user.id).all(); return json(results); }
    if (method === 'POST') { const d=await body(request); if (!d.title || !d.destination || !d.start_date || !d.end_date) return json({error:'Trip title, destination and dates are required.'},400); const tripId=uid(); await env.DB.prepare('INSERT INTO trips(id,user_id,title,destination,country,start_date,end_date,travelers,budget,style,notes,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(tripId,user.id,String(d.title).slice(0,100),String(d.destination).slice(0,100),d.country||'',d.start_date,d.end_date,Math.max(1,Number(d.travelers)||1),Math.max(0,Number(d.budget)||0),d.style||'Leisure',d.notes||'','upcoming').run(); return json({id:tripId,...d},201); }
    if (id && method === 'DELETE') { const result=await env.DB.prepare('DELETE FROM trips WHERE id=? AND user_id=?').bind(id,user.id).run(); return json({ok:!!result.meta.changes}); }
    if (id && method === 'PUT') { const d=await body(request); await env.DB.prepare('UPDATE trips SET title=?,destination=?,country=?,start_date=?,end_date=?,travelers=?,budget=?,style=?,notes=? WHERE id=? AND user_id=?').bind(d.title,d.destination,d.country||'',d.start_date,d.end_date,Math.max(1,Number(d.travelers)||1),Math.max(0,Number(d.budget)||0),d.style||'Leisure',d.notes||'',id,user.id).run(); return json({ok:true}); }
  }
  const tables = { expenses: { cols:['trip_id','category','description','amount','spent_on'], sql:'SELECT e.* FROM expenses e JOIN trips t ON t.id=e.trip_id WHERE e.user_id=? ORDER BY e.spent_on DESC' }, activities:{cols:['trip_id','day_number','title','location','activity_time','cost','notes'],sql:'SELECT * FROM activities WHERE user_id=? ORDER BY day_number'}, journal:{cols:['trip_id','title','destination','entry_date','body'],sql:'SELECT * FROM journal_entries WHERE user_id=? ORDER BY entry_date DESC'}, packing:{cols:['trip_id','label','category','done'],sql:'SELECT * FROM packing_items WHERE user_id=? ORDER BY category,label'} };
  if (tables[resource]) {
    const table=tables[resource]; const tableName={journal:'journal_entries',packing:'packing_items'}[resource]||resource;
    if (method==='GET') { const {results}=await env.DB.prepare(table.sql).bind(user.id).all(); return json(results); }
    if (method==='POST') { const d=await body(request); const newId=uid(); const values=table.cols.map(k=>d[k] ?? (k==='done'||k==='cost'||k==='amount'||k==='day_number'?0:''));
      const tripId=values[0]; const owns=await env.DB.prepare('SELECT id FROM trips WHERE id=? AND user_id=?').bind(tripId,user.id).first(); if (!owns) return json({error:'Trip not found.'},404);
      const cols=['id','user_id',...table.cols]; const placeholders=cols.map(()=>'?').join(','); await env.DB.prepare(`INSERT INTO ${tableName}(${cols.join(',')}) VALUES(${placeholders})`).bind(newId,user.id,...values).run(); return json({id:newId,...d},201); }
    if (id && method==='DELETE') { await env.DB.prepare(`DELETE FROM ${tableName} WHERE id=? AND user_id=?`).bind(id,user.id).run(); return json({ok:true}); }
    if (id && method==='PATCH' && resource==='packing') { const d=await body(request); await env.DB.prepare('UPDATE packing_items SET done=? WHERE id=? AND user_id=?').bind(d.done?1:0,id,user.id).run(); return json({ok:true}); }
  }
  if (resource==='favourites' && method==='GET') { const {results}=await env.DB.prepare('SELECT destination_id FROM favourites WHERE user_id=?').bind(user.id).all(); return json(results.map(x=>x.destination_id)); }
  if (resource==='favourites' && method==='POST') { const d=await body(request); await env.DB.prepare('INSERT OR IGNORE INTO favourites(user_id,destination_id) VALUES(?,?)').bind(user.id,String(d.destination_id)).run(); return json({ok:true},201); }
  if (resource==='favourites' && id && method==='DELETE') { await env.DB.prepare('DELETE FROM favourites WHERE user_id=? AND destination_id=?').bind(user.id,id).run(); return json({ok:true}); }
  return json({error:'Not found'},404);
}
