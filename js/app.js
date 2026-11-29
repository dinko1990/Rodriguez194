'use strict';
// ====================== small view helpers ======================
const opt = (v, label, sel) => `<option value="${esc(v)}"${String(sel) === String(v) ? ' selected' : ''}>${esc(label)}</option>`;
const badge = s => `<span class="st st-${s}">${esc(t('st_' + s))}</span>`;
const prioChip = x => { const p = prio(x); return p ? `<span class="pr pr${p}" title="${t('score')}: ${x.score}">P${p}</span>` : `<span class="pr pr0" title="—">–</span>`; };
const money = n => n == null ? '' : '€' + Number(n).toLocaleString(S.lang === 'pt' ? 'pt-PT' : 'en-GB');
const route = () => { const [r, id] = location.hash.replace(/^#\/?/, '').split('/'); return { r: r || 'home', id }; };
const domains = () => canWrite() ? C.DOMAINS_ALL : C.DOMAINS_PUBLIC;

// Friendly role label (uses i18n)
const roleLabel = () => {
  const r = roleOf();
  const map = { god_admin: t('role_god_admin'), admin: t('role_admin'), viewer: t('role_viewer'), reporter: t('role_reporter') };
  return map[r] || r;
};

function shell(r, body) {
  const a = k => r === k ? ' class="on"' : '';
  let nav = '';
  if (isStaff()) {
    nav = `<a href="#/dashboard"${a('dashboard')}>${t('nav_dash')}</a><a href="#/board"${a('board')}>${t('nav_board')}</a><a href="#/tasks"${a('tasks')}>${t('nav_tasks')}</a>` +
      (canWrite() ? `<a href="#/report"${a('report')}>${t('nav_report')}</a>` : '') +
      `<a href="#/team"${a('team')}>${t('nav_team')}</a>`;
  } else {
    nav = `<a href="#/"${a('home')}>${t('nav_home')}</a><a href="#/report"${a('report')}>${t('nav_report')}</a>` +
      (S.user ? `<a href="#/my"${a('my')}>${t('nav_my')}</a>` : '');
  }
  // After login: show name + role title in header
  const userInfo = S.user
    ? `<span class="who" title="${esc(S.profile?.email)}">${esc(S.profile?.full_name || S.profile?.email || '')} <em class="role-tag">${esc(roleLabel())}</em></span><button class="link" data-act="signout">${t('signout')}</button>`
    : `<a class="btn sm" href="#/report">${t('signin')}</a>`;
  return `<header class="top"><a class="brand" href="#/"><svg viewBox="0 0 24 28" aria-hidden="true"><path d="M3 27V11a9 9 0 0 1 18 0v16z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 27V12a4 4 0 0 1 8 0v15" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
    <span><b>${esc(C.BUILDING_NAME)}</b><small>${esc(C.CITY)}</small></span></a>
    <nav>${nav}</nav>
    <div class="tools"><button class="lang" data-act="lang" aria-label="Language">${t('lang')}</button>
    ${userInfo}</div></header>
    <main>${body}</main><footer><span>${esc(C.BUILDING_NAME)} · ${esc(C.CITY)}</span><span>${t('footer')}</span></footer>`;
}

// ====================== pages ======================
function homePage() {
  return `<section class="hero"><div class="hero-text"><h1>${esc(C.BUILDING_NAME)}</h1><p class="lead">${t('hero_lead')}</p>
    <div class="cta"><a class="btn" href="#/report">${t('hero_cta')}</a>${isStaff() ? `<a class="btn ghost" href="#/dashboard">${t('hero_staff')}</a>` : ''}</div></div>
    <figure class="arch"><img src="assets/building.jpg" alt="${esc(C.BUILDING_NAME)}, ${esc(C.CITY)}"></figure></section>
    <section class="how"><ol>${[1, 2, 3].map(i => `<li><h3>${t('how' + i + '_t')}</h3><p>${t('how' + i + '_d')}</p></li>`).join('')}</ol></section>`;
}

function loginBox(note) {
  const a = S.auth;
  if (a.step === 'otp') return `<form class="card form narrow" data-form="verify"><h2>${t('login_t')}</h2>
    <p class="muted">${t('code_sent')} <b>${esc(a.email)}</b></p>
    <p class="muted small">${t('otp_check_spam')}</p>
    <label>${t('code_lbl')}<input name="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required autofocus></label>
    <button class="btn">${t('verify')}</button>
    <p class="row-links"><button type="button" class="link" data-act="resend">${t('resend')}</button><button type="button" class="link" data-act="changeemail">${t('change_email')}</button></p></form>`;
  return `<form class="card form narrow" data-form="sendcode"><h2>${t('login_t')}</h2><p class="muted">${note || t('login_d')}</p>
    <label>${t('f_name')}<input name="name" required autocomplete="name" value="${esc(a.name)}"></label>
    <label>${t('f_email')}<input type="email" name="email" required autocomplete="email" value="${esc(a.email)}"></label>
    <div class="row2"><label>${t('f_phone')}<input name="phone" type="tel" autocomplete="tel" value="${esc(a.phone)}"></label>
    <label>${t('f_relation')}<select name="relation">${C.RELATIONS.map(r => opt(r, t('rel_' + r), a.relation)).join('')}</select></label></div>
    <button class="btn">${t('send_code')}</button></form>`;
}

function reportPage() {
  // Must be logged in to report
  if (!S.user) return `<div class="center">${loginBox()}</div>`;
  if (S.flash) {
    const f = S.flash;
    return `<div class="center"><div class="card narrow thanks"><h2>${t('thanks_t')}</h2><p>${canWrite() ? t('thanks_admin') : t('thanks_d')}</p>
      <p class="ref">#${f.num}</p>${f.failed ? `<p class="warn">${t('photos_failed')}</p>` : ''}
      <div class="cta"><button class="btn" data-act="another">${t('report_another')}</button>${canWrite() ? '' : `<a class="btn ghost" href="#/my">${t('see_mine')}</a>`}</div></div></div>`;
  }
  const p = S.profile || {};
  return `<div class="center"><form class="card form" data-form="report"><h2>${t('rep_t')}</h2>
    <p class="muted">${canWrite() ? t('rep_d_admin') : t('rep_d')}</p>
    <label>${t('f_title')}<input name="title" required maxlength="140" placeholder="${esc(t('f_title_ph'))}"></label>
    <div class="row2"><label>${t('f_domain')}<select name="domain" required><option value=""></option>${domains().map(d => opt(d, dom(d))).join('')}</select></label>
    <label>${t('f_category')}<select name="category">${C.CATEGORIES.map(c => opt(c, t('cat_' + c), 'other')).join('')}</select></label></div>
    <fieldset class="seg"><legend>${t('f_urgency')}</legend>${['low', 'normal', 'urgent'].map(u => `<label><input type="radio" name="urgency" value="${u}"${u === 'normal' ? ' checked' : ''}><span>${t('urg_' + u)}</span></label>`).join('')}</fieldset>
    <label>${t('f_desc')}<textarea name="description" rows="4" placeholder="${esc(t('f_desc_ph'))}"></textarea></label>
    <div class="photos"><div class="ph-head"><b>${t('f_photos')}</b><span class="muted">${t('f_photos_d')}</span></div>
      <div class="thumbs" id="thumbs">${thumbs()}</div>
      <label class="btn ghost sm filebtn">${t('add_photos')}<input type="file" id="files" accept="image/*,application/pdf" multiple hidden></label></div>
    <p class="muted small">${esc(p.full_name || '')} · ${esc(p.email || '')}</p>
    <button class="btn" id="sendbtn">${t('submit_report')}</button></form></div>`;
}
const thumbs = () => S.files.map((f, i) => `<div class="th">${f.type.startsWith('image/') ? `<img src="${f._u || (f._u = URL.createObjectURL(f))}" alt="">` : '<span>PDF</span>'}<button type="button" data-act="rmfile" data-i="${i}" aria-label="remove">×</button></div>`).join('');

function myPage() {
  const mine = S.tasks.filter(x => x.created_by === S.user.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return `<section class="page"><h2 class="ph">${t('my_t')}</h2>${mine.length ? `<div class="list">${mine.map(x => `<button class="card row-card" data-act="open" data-id="${x.id}"><div><b>#${x.num} ${esc(x.title)}</b><span class="muted">${esc(dom(x.domain))} · ${fmtDate(x.created_at)}</span></div>${badge(x.status)}</button>`).join('')}</div>` : `<p class="muted">${t('my_empty')}</p>`}</section>`;
}

function dashPage() {
  const T = S.tasks, cnt = s => T.filter(x => x.status === s).length;
  const wait = T.filter(x => x.status === 'to_approve');
  const active = T.filter(x => ['approved', 'in_process'].includes(x.status));
  const top = active.filter(x => x.score != null).sort((a, b) => b.score - a.score || a.num - b.num).slice(0, 10);
  const unscored = active.filter(x => x.score == null).length;
  const byDom = {}; active.forEach(x => { const d = x.domain || '—'; byDom[d] = (byDom[d] || 0) + 1; });
  const mx = Math.max(1, ...Object.values(byDom));
  return `<section class="page"><h2 class="ph">${t('dash_t')}<small>${t('hello')}, ${esc(S.profile.full_name || '')}</small></h2>
  <div class="stats">${STATUSES.map(s => `<button class="stat st-${s}" data-act="filter" data-s="${s}"><b>${cnt(s)}</b><span>${t('st_' + s)}</span></button>`).join('')}</div>
  <div class="cols"><div class="card"><h3>${t('awaiting')}</h3>${wait.length ? wait.map(x => `<div class="item"><button class="link left" data-act="open" data-id="${x.id}"><b>#${x.num} ${esc(x.title)}</b><span class="muted">${esc(dom(x.domain))} · ${esc(x.reporter_name || '')} · ${fmtDate(x.created_at)}</span></button>
      ${canApprove() ? `<span class="btns"><button class="btn sm" data-act="approve" data-id="${x.id}">${t('approve')}</button><button class="btn ghost sm" data-act="dismiss" data-id="${x.id}">${t('dismiss')}</button></span>` : ''}</div>`).join('') : `<p class="muted">${t('nothing_wait')}</p>`}</div>
  <div class="card"><h3>${t('top_prio')}</h3><p class="muted small">${t('top_prio_d')}</p>${top.map(x => `<div class="item"><button class="link left" data-act="open" data-id="${x.id}"><b>#${x.num} ${esc(x.title)}</b><span class="muted">${esc(dom(x.domain))}${x.cost_eur ? ' · ' + money(x.cost_eur) : ''}</span></button>${prioChip(x)}</div>`).join('')}
    ${unscored ? `<p class="muted small"><b>${unscored}</b> ${t('unscored')}</p>` : ''}</div></div>
  <div class="card"><h3>${t('by_domain')}</h3><div class="bars">${Object.entries(byDom).sort((a, b) => b[1] - a[1]).map(([d, n]) => `<div><span>${esc(dom(d))}</span><i style="width:${n / mx * 100}%"></i><em>${n}</em></div>`).join('')}</div></div></section>`;
}

function boardPage() {
  const list = S.tasks.filter(x => !S.f.domain || x.domain === S.f.domain);
  return `<section class="page wide"><div class="bar"><h2 class="ph">${t('board_t')}<small>${canWrite() ? t('board_d') : ''}</small></h2>
    <select data-chg="bdomain">${opt('', t('all_domains'), S.f.domain)}${C.DOMAINS_ALL.map(d => opt(d, dom(d), S.f.domain)).join('')}</select></div>
    <div class="board">${STATUSES.map(s => { const items = list.filter(x => x.status === s).sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.num - b.num);
      return `<div class="kcol st-${s}" data-col="${s}"><h3>${t('st_' + s)}<em>${items.length}</em></h3><div class="kbody">${items.map(x => `<article class="kcard" ${canWrite() ? 'draggable="true"' : ''} data-id="${x.id}">
        <button class="link left" data-act="open" data-id="${x.id}"><b>${esc(x.title)}</b></button><div class="meta"><span>#${x.num} · ${esc(dom(x.domain))}</span>${prioChip(x)}</div>
        ${x.source === 'reported' ? `<div class="meta small muted">${esc(x.reporter_name || '')}</div>` : ''}
        ${s === 'to_approve' && canApprove() ? `<div class="btns"><button class="btn sm" data-act="approve" data-id="${x.id}">${t('approve')}</button><button class="btn ghost sm" data-act="dismiss" data-id="${x.id}">${t('dismiss')}</button></div>` : ''}</article>`).join('')}</div></div>`; }).join('')}</div></section>`;
}

function filtered() {
  const f = S.f, q = f.q.toLowerCase();
  let L = S.tasks.filter(x => (f.status === 'all' || (f.status === 'open' ? OPEN.includes(x.status) : x.status === f.status))
    && (!f.domain || x.domain === f.domain)
    && (!q || (x.title + ' ' + (x.description || '') + ' ' + (x.assignee || '') + ' ' + (x.reporter_name || '')).toLowerCase().includes(q)));
  if (f.sort === 'title') {
    L.sort((a, b) => a.title.localeCompare(b.title, S.lang === 'pt' ? 'pt' : 'en', { sensitivity: 'base' }));
  } else if (f.sort === 'num') {
    L.sort((a, b) => a.num - b.num);
  } else if (f.sort === 'new') {
    L.sort((a, b) => b.created_at.localeCompare(a.created_at));
  } else { // prio (default)
    L.sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.num - b.num);
  }
  return L;
}

function tasksRows() {
  const L = filtered();
  if (!L.length) return `<p class="muted pad">${t('none')}</p>`;
  return `<table><thead><tr>
    <th data-sort="num" class="sortable${S.f.sort === 'num' ? ' sorted' : ''}">${t('c_num')}</th>
    <th data-sort="title" class="sortable${S.f.sort === 'title' ? ' sorted' : ''}">${t('c_title')} <span class="sort-icon">${S.f.sort === 'title' ? '↑' : '⇅'}</span></th>
    <th>${t('c_domain')}</th><th>${t('c_status')}</th><th>${t('c_prio')}</th><th>${t('c_cost')}</th></tr></thead>
    <tbody>${L.map(x => `<tr data-act="open" data-id="${x.id}">
    <td class="num">${x.num}</td><td><b>${esc(x.title)}</b>${x.assignee ? `<small>${esc(x.assignee)}</small>` : ''}</td><td>${esc(dom(x.domain))}</td><td>${badge(x.status)}</td><td>${prioChip(x)}</td><td>${money(x.cost_eur)}</td></tr>`).join('')}</tbody></table>`;
}

function tasksPage() {
  const f = S.f;
  return `<section class="page wide"><div class="bar"><h2 class="ph">${t('tasks_t')}</h2>${canWrite() ? `<button class="btn" data-act="newtask">${t('new_task')}</button>` : ''}</div>
  <div class="filters"><input type="search" data-in="q" placeholder="${esc(t('search'))}" value="${esc(f.q)}">
    <select data-chg="fstatus">${opt('open', t('st_open'), f.status)}${STATUSES.map(s => opt(s, t('st_' + s), f.status)).join('')}${opt('all', t('st_all'), f.status)}</select>
    <select data-chg="fdomain">${opt('', t('all_domains'), f.domain)}${C.DOMAINS_ALL.map(d => opt(d, dom(d), f.domain)).join('')}</select>
    <select data-chg="fsort">${opt('prio', t('sort_prio'), f.sort)}${opt('num', t('sort_num'), f.sort)}${opt('title', t('sort_title'), f.sort)}${opt('new', t('sort_new'), f.sort)}</select></div>
  <div class="card tablewrap" id="rows">${tasksRows()}</div></section>`;
}

function teamPage() {
  // god_admin can grant admin; admin can only grant viewer
  const rolesFor = () => isGodAdmin() ? ['admin', 'viewer', 'reporter'] : ['viewer', 'reporter'];
  const editable = p => p.role !== 'god_admin' && p.id !== S.user.id && canWrite() && (isGodAdmin() || p.role !== 'admin');
  const pend = S.grants.filter(g => !S.team.some(p => p.email === g.email));
  return `<section class="page"><h2 class="ph">${t('team_t')}<small>${t('team_d')}</small></h2>
  ${canWrite() ? `<form class="card inline" data-form="grant"><input type="email" name="email" required placeholder="${esc(t('invite_email'))}"><select name="role">${rolesFor().filter(r => r !== 'reporter').map(r => opt(r, t('role_' + r))).join('')}</select><button class="btn">${t('invite')}</button></form>` : ''}
  <div class="card tablewrap"><table><tbody>${S.team.map(p => `<tr><td><b>${esc(p.full_name || '—')}</b><small>${esc(p.email)}</small></td><td>${p.relation ? esc(t('rel_' + p.relation)) : ''}<small>${esc(p.phone || '')}</small></td>
    <td>${editable(p) ? `<select data-chg="role" data-email="${esc(p.email)}">${[...new Set([p.role, ...rolesFor()])].map(r => opt(r, t('role_' + r), p.role)).join('')}</select>` : `<span class="role">${t('role_' + p.role)}</span>`}</td></tr>`).join('')}
    ${pend.map(g => `<tr class="pending"><td><b>${esc(g.email)}</b><small>${t('invited')}</small></td><td></td><td><span class="role">${t('role_' + g.role)}</span></td></tr>`).join('')}</tbody></table></div></section>`;
}

// ====================== task modal ======================
const scoreSel = (n, v) => `<select name="${n}"><option value=""></option>${[1, 2, 3].map(i => opt(i, i, v)).join('')}</select>`;
function renderModal() {
  const m = S.modal, el = $('#modal');
  if (!m) { el.innerHTML = ''; return; }
  const x = m.task, w = canWrite();
  const head = x ? `<h2>#${x.num} ${esc(x.title)}</h2>` : `<h2>${t('new_task')}</h2>`;
  const reviewer = x?.reviewed_by ? (personName(x.reviewed_by) || '') : '';
  const info = x && x.source === 'reported' ? `<div class="reporter"><b>${t('reporter')}</b> ${esc(x.reporter_name || '')} · ${esc(t('rel_' + (x.reporter_relation || 'other')))}
      ${isStaff() ? `<br><a href="mailto:${esc(x.reporter_email)}">${esc(x.reporter_email || '')}</a>${x.reporter_phone ? ` · <a href="tel:${esc(x.reporter_phone)}">${esc(x.reporter_phone)}</a>` : ''}` : ''}
      <br><span class="muted">${t('reported_on')} ${fmtDate(x.created_at)}${x.reported_urgency ? ' · ' + t('urg_' + x.reported_urgency) : ''}</span></div>` : '';
  const stamp = x?.reviewed_at ? `<p class="muted small">${t('approved_by')} <b>${esc(reviewer)}</b> · ${fmtDate(x.reviewed_at)}</p>` : '';
  let body;
  if (w) {
    body = `<form data-form="taskform"><label>${t("c_title")}<input name="title" required value="${esc(x?.title)}"></label>
      <label>${t('f_desc')}<textarea name="description" rows="3">${esc(x?.description)}</textarea></label>
      <div class="row3"><label>${t('f_domain')}<select name="domain"><option value=""></option>${C.DOMAINS_ALL.map(d => opt(d, dom(d), x?.domain)).join('')}</select></label>
      <label>${t('f_category')}<select name="category"><option value=""></option>${C.CATEGORIES.map(c => opt(c, t('cat_' + c), x?.category)).join('')}</select></label>
      <label>${t('f_status')}<select name="status">${STATUSES.map(s => opt(s, t('st_' + s), x?.status || 'approved')).join('')}</select></label></div>
      <div class="row4"><label>${t('f_urgent')}${scoreSel('urgent', x?.urgent)}</label><label>${t('f_important')}${scoreSel('important', x?.important)}</label><label>${t('f_profit')}${scoreSel('profit', x?.profit)}</label><label>${t('f_ease')}${scoreSel('ease', x?.ease)}</label></div>
      <div class="row3"><label>${t('f_cost')}<input name="cost_eur" type="number" step="0.01" min="0" value="${x?.cost_eur ?? ''}"></label><label>${t('f_assignee')}<input name="assignee" value="${esc(x?.assignee)}"></label><label>${t('f_due')}<input name="due_date" type="date" value="${x?.due_date || ''}"></label></div>
      <div class="foot">${x ? `<span class="muted small">${t('score')}: ${x.score ?? '—'} ${prioChip(x)}</span>` : '<span></span>'}<span class="btns">${x && isGodAdmin() ? `<button type="button" class="btn ghost sm danger" data-act="delete" data-id="${x.id}">${t('delete')}</button>` : ''}<button class="btn">${t('save')}</button></span></div></form>`;
  } else {
    body = `<div class="read"><p class="mt">${badge(x.status)} <span class="muted">${esc(dom(x.domain))}${x.category ? ' · ' + esc(t('cat_' + x.category)) : ''}</span></p><p>${esc(x.description || '').replace(/\n/g, '<br>')}</p>
      ${isStaff() ? `<p class="muted small">${t('score')}: ${x.score ?? '—'} ${prioChip(x)} ${x.cost_eur ? ' · ' + money(x.cost_eur) : ''} ${x.assignee ? ' · ' + esc(x.assignee) : ''}</p>` : ''}</div>`;
  }
  const atts = x && m.atts.length ? `<h3>${t('attach')}</h3><div class="gallery">${m.atts.map(a => a.url ? (a.mime?.startsWith('image/') ? `<a href="${esc(a.url)}" target="_blank" rel="noopener"><img src="${esc(a.url)}" alt="${esc(a.filename)}" loading="lazy"></a>` : `<a class="doc" href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.filename)}</a>`) : '').join('')}</div>` : '';
  const hist = x ? `<h3>${t('history')}</h3><ul class="tl">${m.events.map(e => `<li class="ev-${e.type}"><div class="muted small"><b>${esc(e.actor_name || '')}</b> ${e.actor_role && e.actor_role !== 'reporter' ? '<em>' + esc(t('role_' + e.actor_role)) + '</em> ' : ''}· ${fmtDate(e.created_at)}${e.is_public ? '' : ' · 🔒'}</div>
      ${e.type === 'comment' ? `<p>${esc(e.body).replace(/\n/g, '<br>')}</p>` : e.type === 'created' ? `<p>${t('ev_created')}</p>` : e.type === 'status' ? `<p>${t('ev_status')}: ${e.from_status ? badge(e.from_status) + ' → ' : ''}${badge(e.to_status)}</p>` : `<p>${t('ev_edit')}</p>`}</li>`).join('')}</ul>
    ${(w || S.user?.id === x.created_by) ? `<form class="cmt" data-form="comment"><textarea name="body" rows="2" required placeholder="${esc(t('comment_ph'))}"></textarea><div class="foot">${w ? `<label class="chk"><input type="checkbox" name="pub" ${x.source === 'reported' ? 'checked' : ''}> ${t('comment_pub')}</label>` : '<span></span>'}<button class="btn sm">${t('add_comment')}</button></div></form>` : ''}` : '';
  const quick = x && x.status === 'to_approve' && canApprove() ? `<div class="approve"><button class="btn" data-act="approve" data-id="${x.id}">${t('approve')}</button><button class="btn ghost" data-act="dismiss" data-id="${x.id}">${t('dismiss')}</button></div>` : '';
  el.innerHTML = `<div class="overlay" data-act="closemodal"><div class="sheet" role="dialog" aria-modal="true" data-stop><button class="x" data-act="closemodal" aria-label="${t('close')}">×</button>${head}${info}${stamp}${quick}${body}${atts}${hist}</div></div>`;
}

async function openTask(id) {
  try {
    let task = id ? S.tasks.find(x => x.id === id) : null;
    if (id && !task) task = (await sb.from('tasks').select('*').eq('id', id).maybeSingle()).data;
    let events = [], atts = [];
    if (task) {
      const [e, a] = await Promise.all([sb.from('task_events').select('*').eq('task_id', task.id).order('created_at'), sb.from('task_attachments').select('*').eq('task_id', task.id).order('created_at')]);
      events = e.data || []; atts = a.data || [];
      if (atts.length) { const { data } = await sb.storage.from('evidence').createSignedUrls(atts.map(a => a.path), 3600); atts.forEach((a, i) => a.url = data?.[i]?.signedUrl); }
    }
    S.modal = { task, events, atts }; renderModal();
  } catch (e) { fail(e); }
}
const closeModal = () => { S.modal = null; renderModal(); if (route().r === 'task') location.hash = '#/tasks'; };

// ====================== render / router ======================
async function render() {
  const { r, id } = route(); let body = '', key = r;
  if (!configured) { $('#app').innerHTML = `<div class="center"><div class="card narrow"><p>${t('setup')}</p></div></div>`; return; }
  try {
    const staffPage = ['dashboard', 'board', 'tasks', 'task', 'team'].includes(r);
    if (S.user && !S.loaded && (staffPage || r === 'my' || r === 'report')) await loadTasks();
    if (S.user && isStaff() && !S.team.length) await loadTeam();
    if (staffPage && !S.user) body = `<div class="center">${loginBox(t('gate_staff'))}</div>`;
    else if (staffPage && !isStaff()) body = `<div class="center"><div class="card narrow"><p>${t('no_access')}</p></div></div>`;
    else switch (r) {
      case 'report': body = reportPage(); break;
      case 'my': body = S.user ? myPage() : `<div class="center">${loginBox()}</div>`; break;
      case 'dashboard': body = dashPage(); break;
      case 'board': body = boardPage(); break;
      case 'tasks': case 'task': body = tasksPage(); key = 'tasks'; break;
      case 'team': await loadTeam(); body = teamPage(); break;
      default: body = homePage(); key = 'home';
    }
  } catch (e) { fail(e); body = `<div class="center"><div class="card narrow"><p>${esc(e.message)}</p></div></div>`; }
  document.documentElement.lang = S.lang;
  $('#app').innerHTML = shell(key, body);
  if (r === 'task' && id && S.user && isStaff() && (!S.modal || S.modal.task?.id !== id)) openTask(id);
}

// ====================== events ======================
const FORMS = {
  async sendcode(f) {
    const d = Object.fromEntries(new FormData(f));
    Object.assign(S.auth, { name: d.name.trim(), email: d.email.trim().toLowerCase(), phone: d.phone.trim(), relation: d.relation });
    await sendCode(); render();
  },
  async verify(f) {
    await verifyCode(new FormData(f).get('code'));
    S.loaded = false; S.team = [];
    if (isStaff() && ['report', 'home', 'my'].includes(route().r)) { location.hash = '#/dashboard'; return; }
    render();
  },
  async report(f) {
    const d = Object.fromEntries(new FormData(f));
    if (!d.domain) return toast(t('f_domain'), true);
    const res = await createReport(d, S.files);
    S.files = []; S.flash = res; S.loaded = false; render();
  },
  async taskform(f) {
    const d = Object.fromEntries(new FormData(f)), n = k => d[k] === '' || d[k] == null ? null : Number(d[k]);
    const row = { title: d.title.trim(), description: d.description || null, domain: d.domain || null, category: d.category || null, status: d.status,
      important: n('important'), urgent: n('urgent'), profit: n('profit'), ease: n('ease'), cost_eur: n('cost_eur'), assignee: d.assignee || null, due_date: d.due_date || null };
    const x = S.modal.task;
    const q = x ? sb.from('tasks').update(row).eq('id', x.id) : sb.from('tasks').insert({ ...row, source: 'admin' });
    const { error } = await q; if (error) throw error;
    await loadTasks(); toast(t('saved')); S.modal = null; renderModal(); if (route().r === 'task') location.hash = '#/tasks'; else render();
  },
  async comment(f) {
    const d = new FormData(f), x = S.modal.task;
    const { error } = await sb.from('task_events').insert({ task_id: x.id, type: 'comment', body: d.get('body').trim(), is_public: canWrite() ? d.get('pub') === 'on' : true });
    if (error) throw error; await openTask(x.id);
  },
  async grant(f) {
    const d = Object.fromEntries(new FormData(f));
    const { error } = await sb.rpc('grant_role', { p_email: d.email, p_role: d.role }); if (error) throw error;
    await loadTeam(); toast(t('saved')); render();
  }
};
const ACT = {
  lang() { S.lang = S.lang === 'en' ? 'pt' : 'en'; localStorage.setItem('lang', S.lang); render(); renderModal(); },
  async signout() { await signOut(); },
  async resend() { await sendCode(); toast(t('code_resent')); },
  changeemail() { S.auth.step = 'form'; render(); },
  another() { S.flash = null; render(); },
  rmfile(el) { S.files.splice(+el.dataset.i, 1); $('#thumbs').innerHTML = thumbs(); },
  async approve(el) { await setStatus(el.dataset.id, 'approved'); await refresh(el.dataset.id); },
  async dismiss(el) { await setStatus(el.dataset.id, 'irrelevant'); await refresh(el.dataset.id); },
  open(el) { openTask(el.dataset.id); },
  newtask() { S.modal = { task: null, events: [], atts: [] }; renderModal(); },
  closemodal(el, ev) { if (ev.target === el || el.classList.contains('x')) closeModal(); },
  async delete(el) { if (!confirm(t('confirm_delete'))) return; const { error } = await sb.from('tasks').delete().eq('id', el.dataset.id); if (error) throw error; await loadTasks(); closeModal(); render(); },
  filter(el) { S.f.status = el.dataset.s; location.hash = '#/tasks'; }
};
async function refresh(id) { if (S.modal?.task?.id === id) await openTask(id); render(); }

document.addEventListener('click', async ev => {
  // Column header sort click
  const th = ev.target.closest('th[data-sort]');
  if (th) { S.f.sort = th.dataset.sort; $('#rows').innerHTML = tasksRows(); return; }

  const el = ev.target.closest('[data-act]'); if (!el) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  try { await fn(el, ev); } catch (e) { fail(e); }
});
document.addEventListener('submit', async ev => {
  const f = ev.target.closest('[data-form]'); if (!f) return;
  ev.preventDefault();
  const b = f.querySelector('button:not([type=button])'); if (b) b.disabled = true;
  try { await FORMS[f.dataset.form](f); } catch (e) { fail(e); } finally { if (b) b.disabled = false; }
});
document.addEventListener('change', async ev => {
  const el = ev.target;
  if (el.id === 'files') {
    const room = 5 - S.files.length; S.files.push(...[...el.files].slice(0, room)); el.value = ''; $('#thumbs').innerHTML = thumbs(); return;
  }
  const c = el.dataset.chg; if (!c) return;
  try {
    if (c === 'role') { const { error } = await sb.rpc('grant_role', { p_email: el.dataset.email, p_role: el.value }); if (error) throw error; await loadTeam(); toast(t('saved')); render(); }
    else if (c === 'bdomain') { S.f.domain = el.value; render(); }
    else { S.f[{ fstatus: 'status', fdomain: 'domain', fsort: 'sort' }[c]] = el.value; $('#rows').innerHTML = tasksRows(); }
  } catch (e) { fail(e); }
});
document.addEventListener('input', ev => { if (ev.target.dataset.in === 'q') { S.f.q = ev.target.value; $('#rows').innerHTML = tasksRows(); } });
// drag and drop on the board
document.addEventListener('dragstart', ev => { const c = ev.target.closest?.('.kcard'); if (c) { ev.dataTransfer.setData('text/plain', c.dataset.id); c.classList.add('drag'); } });
document.addEventListener('dragend', ev => ev.target.classList?.remove('drag'));
document.addEventListener('dragover', ev => { const c = ev.target.closest?.('.kcol'); if (c) { ev.preventDefault(); c.classList.add('over'); } });
document.addEventListener('dragleave', ev => ev.target.closest?.('.kcol')?.classList.remove('over'));
document.addEventListener('drop', async ev => {
  const c = ev.target.closest?.('.kcol'); if (!c) return; ev.preventDefault();
  const id = ev.dataTransfer.getData('text/plain'), x = S.tasks.find(t => t.id === id);
  if (!x || x.status === c.dataset.col || !canWrite()) return render();
  try { await setStatus(id, c.dataset.col); } catch (e) { fail(e); } render();
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && S.modal) closeModal(); });
window.addEventListener('hashchange', () => { if (route().r !== 'report') S.flash = null; if (route().r !== 'task' && S.modal) { S.modal = null; renderModal(); } render(); window.scrollTo(0, 0); });

// ====================== boot ======================
(async function boot() {
  if (configured) {
    const { data } = await sb.auth.getSession();
    S.user = data.session?.user || null; await loadProfile();
    sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') { Object.assign(S, { user: null, profile: null, tasks: [], loaded: false, team: [], modal: null }); S.auth.step = 'form'; renderModal(); location.hash = '#/'; render(); } });
  }
  render();
})();
