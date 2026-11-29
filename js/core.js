'use strict';
const C = window.APP_CONFIG;
const configured = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);
const sb = configured ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY,
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }) : null;

// status waterfall 0 → 5
const STATUSES = ['to_approve', 'approved', 'in_process', 'done', 'wishlist', 'irrelevant'];
const OPEN = ['to_approve', 'approved', 'in_process'];

const S = {
  user: null, profile: null, tasks: [], loaded: false, team: [], grants: [],
  lang: localStorage.getItem('lang') || 'en',
  f: { q: '', status: 'open', domain: '', sort: 'prio' },
  auth: { step: 'form', email: '', name: '', phone: '', relation: 'tenant' },
  files: [], modal: null, flash: null
};

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const roleOf  = () => S.profile?.role || 'guest';
// staff = god_admin | admin | viewer
const isStaff = () => ['god_admin', 'admin', 'viewer'].includes(roleOf());
// can write / approve = god_admin | admin
const canWrite  = () => ['god_admin', 'admin'].includes(roleOf());
const canApprove = () => ['god_admin', 'admin'].includes(roleOf());
// god_admin is the top role
const isGodAdmin = () => roleOf() === 'god_admin';
// everyone who is logged in can report (reporter, viewer, admin, god_admin)
const canReport  = () => !!S.user;

// priority: weighted score (urgent×3 + important×2 + profit + ease, max 21) → P1..P4
function prio(x) {
  if (x.score == null) return null;
  return x.score >= 17 ? 1 : x.score >= 13 ? 2 : x.score >= 9 ? 3 : 4;
}
const fmtDate = d => d ? new Date(d).toLocaleDateString(S.lang === 'pt' ? 'pt-PT' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
const personName = id => (S.team.find(p => p.id === id)?.full_name) || (S.team.find(p => p.id === id)?.email) || '';

function toast(msg, bad) {
  const el = $('#toast'); el.textContent = msg; el.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.className = '', 4200);
}
const fail = e => { console.error(e); toast(e?.message || String(e), true); };

// ---------------- auth ----------------
async function loadProfile() {
  if (!S.user) { S.profile = null; return; }
  const get = () => sb.from('profiles').select('*').eq('id', S.user.id).maybeSingle();
  let { data } = await get();
  if (!data) { await new Promise(r => setTimeout(r, 900)); ({ data } = await get()); }
  S.profile = data;
}
async function sendCode() {
  const a = S.auth;
  const { error } = await sb.auth.signInWithOtp({
    email: a.email,
    options: {
      shouldCreateUser: true,
      data: { full_name: a.name },
      emailRedirectTo: undefined   // OTP flow, not magic link
    }
  });
  if (error) throw error;
  a.step = 'otp';
}
async function verifyCode(code) {
  const a = S.auth;
  const { data, error } = await sb.auth.verifyOtp({ email: a.email, token: code.replace(/\s/g, ''), type: 'email' });
  if (error) throw error;
  S.user = data.user;
  await loadProfile();
  await sb.from('profiles').update({
    full_name: a.name || S.profile?.full_name || null,
    phone: a.phone || S.profile?.phone || null,
    relation: a.relation || S.profile?.relation || null
  }).eq('id', S.user.id);
  await loadProfile();
  a.step = 'form';
}
async function signOut() { await sb.auth.signOut(); }

// ---------------- data ----------------
async function loadTasks() {
  const { data, error } = await sb.from('tasks').select('*').order('num', { ascending: true }).limit(2000);
  if (error) throw error;
  S.tasks = data || []; S.loaded = true;
}
async function loadTeam() {
  const [p, g] = await Promise.all([
    sb.from('profiles').select('*').order('created_at'),
    sb.from('role_grants').select('*')
  ]);
  if (p.error) throw p.error;
  S.team = p.data || []; S.grants = g.data || [];
}
async function setStatus(id, status) {
  const { error } = await sb.from('tasks').update({ status }).eq('id', id);
  if (error) throw error;
  await loadTasks();
}

// shrink phone photos before upload (max 1600px, JPEG)
async function shrink(file) {
  try {
    if (!file.type.startsWith('image/') || file.type === 'image/heic') return file;
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch { return file; }
}

async function createReport(d, files) {
  const row = {
    title: d.title.trim(), description: d.description?.trim() || null, domain: d.domain || null,
    category: d.category || null, reported_urgency: d.urgency || 'normal',
    // admins/god_admin open directly approved; everyone else goes to review queue
    status: canWrite() ? 'approved' : 'to_approve'
  };
  const { data, error } = await sb.from('tasks').insert(row).select('id,num').single();
  if (error) throw error;
  let failed = 0;
  for (let i = 0; i < files.length; i++) {
    try {
      const f = await shrink(files[i]);
      const path = `${S.user.id}/${data.id}/${Date.now()}-${i}-${f.name.replace(/[^\w.\-]+/g, '_')}`;
      const up = await sb.storage.from('evidence').upload(path, f, { contentType: f.type });
      if (up.error) throw up.error;
      const at = await sb.from('task_attachments').insert({ task_id: data.id, path, filename: f.name, mime: f.type, size: f.size });
      if (at.error) throw at.error;
    } catch (e) { failed++; console.error(e); }
  }
  return { ...data, failed };
}
