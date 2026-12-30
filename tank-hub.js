/* 🛢️ ขอรถโอนถังในโรงงาน · 2026-12-30 (คุณน้อง: "ส่งเรื่องขอรถ ไปที่ Bulk แล้วงานนั้นจะแอดเข้าแผน เพื่อทำค่าแรงให้คนขับ" · "ให้ขึ้น FAB ขวาล่าง")
 * คำขอมาจากเว็บสต็อกน้ำมัน (ssb-lab.pages.dev/stock) → Edge bulk-tank → ปุ่มลอยขวาล่างหน้าแผน Bulk
 * จัดรถ = ลงตารางแผนของวันนั้นเป็นเที่ยวรถบริษัท (admin_key TF:เลขที่คำขอ) → แจกงานทางเดิม → คนขับกดรับ → เกิดออเดอร์ไว้คิดค่าแรง
 * ไฟล์แยก · ใช้ของที่ bulk.html มีอยู่แล้ว: DATA MY_UID TEST esc toast thDate thTime fmt pShow drvCar allDrv xdrvGroups askDispatch load */
(function () {
  const URL_ = 'https://abihhdjcrbvwlkzwvjio.supabase.co/functions/v1/bulk-tank';
  const TK = { rows: [], canEdit: false, loaded: false, err: '', tab: 'wait', open: false, ed: null, mode: '', busy: false, at: 0 };
  const $i = id => document.getElementById(id);
  const ton = kg => (Number(kg || 0) / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 });
  const TABS = [['wait', 'รอจัดรถ'], ['ok', 'จัดรถแล้ว'], ['no', 'ไม่มีรถ / ยกเลิก']];
  const inTab = (r, t) => t === 'no' ? r.status === 'reject' || r.status === 'cancel' : r.status === t;
  const ST_REQ = { wait: ['รอจัดรถ', 's-new'], ok: ['จัดรถแล้ว', 's-delivered'], reject: ['ไม่มีรถ', 's-cx'], cancel: ['สต็อกยกเลิก', 's-cx'] };
  const ST_TRIP = { new: 'ยังไม่แจก', sent: 'ส่งการ์ดแล้ว รอรับ', accepted: 'รับงานแล้ว', weighed: 'ชั่งแล้ว', gate_out: 'กำลังโอน', delivered: 'โอนเสร็จ' };
  const css = `
.tkfab{position:fixed;right:max(18px,env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:40;display:inline-flex;align-items:center;gap:9px;min-height:52px;padding:0 18px;border:0;border-radius:26px;
  background:linear-gradient(135deg,#dd6a14,#a84a08);color:#fff;font:700 14.5px/1 var(--f-ui);cursor:pointer;box-shadow:0 12px 26px -8px rgba(120,50,5,.65)}
.tkfab:hover{filter:brightness(1.06)}.tkfab:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.tkfab b{min-width:24px;padding:4px 7px;border-radius:12px;background:rgba(255,255,255,.2);font:700 13px/1.2 var(--f-num);text-align:center}
.tkfab b.on{background:#fff;color:#a32d10}
@media(max-width:520px){.tkfab{width:58px;height:58px;padding:0;justify-content:center;border-radius:50%}.tkfab .fl{display:none}.tkfab b{position:absolute;top:-5px;right:-5px;background:#7b6454}.tkfab b.on{background:#b42318;color:#fff}}
.main{padding-bottom:96px!important}
@media print{.tkfab,#dlgTank{display:none!important}}
.tktab{display:flex;gap:6px;flex-wrap:wrap}
.tktab button{font:600 13.5px/1.2 var(--f-ui);padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--field);color:var(--ink);cursor:pointer}
.tktab button[aria-selected=true]{background:var(--brand);border-color:var(--brand);color:#fff}
.tktab button b{margin-left:6px;font-family:var(--f-num)}
.tkc{border:1px solid var(--line);border-radius:14px;background:var(--surface2);padding:12px 14px;display:grid;gap:8px}
.tkh{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap}
.tkw{font-weight:700;color:var(--brandInk)}.tkw.late{color:var(--bad)}
.tkr{font:700 17px/1.35 var(--fhead);overflow-wrap:anywhere}
.tkq{font:700 16px/1.35 var(--f-num);white-space:nowrap}
.tkm{font-size:13px;color:var(--muted);overflow-wrap:anywhere}
.tkn{font-size:13.5px;background:var(--goldTint);color:var(--goldInk);border-radius:9px;padding:6px 10px;overflow-wrap:anywhere}
.tkt{display:flex;gap:6px 10px;flex-wrap:wrap;align-items:center;font-size:13.5px;border-top:1px dashed var(--line);padding-top:7px}
.tka{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.tkf{display:grid;gap:8px;border-top:1px solid var(--line);padding-top:10px}
.tkl{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr) 96px 36px;gap:7px;align-items:end}
.tkl label,.tkf>label{display:grid;gap:3px;font-size:12px;color:var(--muted);min-width:0}
.tkl select,.tkl input,.tkf>label input{font:inherit;font-size:15px;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:9px;padding:8px 9px;width:100%;min-width:0;height:42px}
.tkl button{height:42px;border:1px solid var(--line);border-radius:9px;background:transparent;color:var(--bad);font-size:15px;cursor:pointer}
.tkl button:disabled{opacity:.35;cursor:default}
.tks{font-size:13.5px;font-weight:600}.tks.bad{color:var(--warn)}.tks.good{color:var(--ok)}
.tke{text-align:center;color:var(--muted);padding:26px 8px}
@media(max-width:560px){.tkl{grid-template-columns:minmax(0,1fr) 84px 36px}.tkl label:first-child{grid-column:1/-1}}`;

  const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  async function fetchRows(loud) {
    if (typeof MY_UID === 'undefined' || !MY_UID) return;
    TK.at = Date.now();
    try {
      const r = await (await fetch(URL_ + '?action=list&userId=' + encodeURIComponent(MY_UID))).json();
      if (r.denied) { $i('tkFab').hidden = true; return; }
      if (!r.ok) throw new Error(r.error || 'โหลดไม่สำเร็จ');
      TK.rows = r.rows || []; TK.canEdit = !!r.canEdit; TK.loaded = true; TK.err = '';
    } catch (e) { TK.err = 'โหลดคำขอโอนถังไม่สำเร็จ — กด ↻ ลองใหม่'; if (loud) toast(TK.err, true); }
    badge(); if (TK.open && !TK.mode) draw();
  }
  function badge() {
    const n = TK.rows.filter(r => r.status === 'wait').length, b = $i('tkN'); if (!b) return;
    b.textContent = TK.loaded ? n : '–'; b.classList.toggle('on', n > 0);
    $i('tkFab').setAttribute('aria-label', 'ขอรถโอนถัง · ' + (TK.loaded ? 'รอจัดรถ ' + n + ' ใบ' : 'ยังโหลดไม่ได้'));
  }
  function openD() {
    TK.open = true; TK.mode = ''; TK.ed = null; TK.tab = 'wait';
    let m = $i('dlgTank'); if (!m) { m = document.createElement('div'); m.id = 'dlgTank'; m.className = 'dlg'; document.body.appendChild(m);
      m.addEventListener('click', onClick); m.addEventListener('change', onChange); m.addEventListener('input', onInput); }
    m.innerHTML = '<div class="dlgbox wide" role="dialog" aria-modal="true" aria-labelledby="tkT"><div class="dlghd"><div><div class="sub">คำขอจากเว็บสต็อกน้ำมัน · จัดรถแล้วลงตารางแผนของวันนั้น</div><h2 id="tkT" style="color:#fff">🛢️ ขอรถโอนถังในโรงงาน</h2></div>'
      + '<div style="white-space:nowrap"><button type="button" class="dlgx" data-a="reload" aria-label="โหลดใหม่" title="โหลดใหม่">↻</button><button type="button" class="dlgx" data-a="close" aria-label="ปิด">✕</button></div></div><div class="dlgbd" id="tkBody"></div></div>';
    m.hidden = false; document.addEventListener('keydown', onKey); draw(); m.querySelector('[data-a=close]').focus(); fetchRows(true);
  }
  function closeD() { if (TK.busy) return; TK.open = false; TK.mode = ''; const m = $i('dlgTank'); if (m) { m.hidden = true; m.innerHTML = ''; } document.removeEventListener('keydown', onKey); const f = $i('tkFab'); if (f) f.focus(); }
  function onKey(e) { if (e.key === 'Escape') { if (TK.mode && !TK.busy) { TK.mode = ''; draw(); } else closeD(); } }

  function draw() {
    const B = $i('tkBody'); if (!B) return;
    if (!TK.loaded) { B.innerHTML = '<div class="tke">' + esc(TK.err || 'กำลังโหลด…') + '</div>'; return; }
    const L = TK.rows.filter(r => inTab(r, TK.tab)).sort((a, b) => { const k = x => x.ship_date + (x.want_time || '99') + x.ref; return (k(a) < k(b) ? -1 : 1) * (TK.tab === 'wait' ? 1 : -1); });
    B.innerHTML = (TK.err ? '<div class="tkn">' + esc(TK.err) + '</div>' : '') + '<div class="tktab" role="tablist">' + TABS.map(([k, l]) => '<button type="button" role="tab" data-t="' + k + '" aria-selected="' + (TK.tab === k) + '">' + l + '<b>' + TK.rows.filter(r => inTab(r, k)).length + '</b></button>').join('') + '</div>'
      + (L.length ? L.map(card).join('') : '<div class="tke">' + (TK.tab === 'wait' ? 'ไม่มีคำขอรอจัดรถ' : 'ยังไม่มีรายการใน 30 วันที่ผ่านมา') + '</div>');
    if (TK.mode === 'ed') sum();
  }
  function card(r) {
    const late = r.status === 'wait' && r.ship_date < today(), on = TK.ed && TK.ed.ref === r.ref, sent = r.trips.reduce((a, t) => a + t.qty_kg, 0), left = r.qty_kg - sent, st = ST_REQ[r.status] || ['—', ''];
    let h = '<article class="tkc" data-ref="' + esc(r.ref) + '"><div class="tkh"><div><span class="tkw' + (late ? ' late' : '') + '">' + thDate(r.ship_date) + (r.want_time ? ' · ' + esc(r.want_time) + ' น.' : '') + (r.ship_date === today() ? ' · วันนี้' : late ? ' · เลยวันแล้ว' : '') + '</span> <span class="tkm num">' + esc(r.ref) + '</span></div><span class="chip ' + st[1] + '">' + st[0] + '</span></div>'
      + '<div class="tkh"><div class="tkr">' + esc(r.from) + ' → ' + esc(r.to) + '</div><div class="tkq">' + ton(r.qty_kg) + ' ตัน</div></div>'
      + '<div class="tkm"><b style="color:var(--ink)" title="' + esc(r.oil) + '">' + esc(pShow(r.oil)) + '</b> · ' + fmt(r.qty_kg) + ' กก. · ขอโดย ' + esc(r.by || '—') + ' · ' + thTime(r.req_at) + '</div>'
      + (r.note ? '<div class="tkn">📝 ' + esc(r.note) + '</div>' : '')
      + r.trips.map(t => '<div class="tkt"><span class="num">#' + t.line_no + '</span><b>' + esc(t.driver || '—') + '</b><span class="num">' + esc(t.plate || '—') + '</span><span class="num">' + ton(t.qty_kg) + ' ตัน</span><span class="chip s-' + esc(t.status) + '">' + (ST_TRIP[t.status] || esc(t.status)) + '</span>' + (t.net_kg ? '<span class="tkm">ชั่งสุทธิ ' + fmt(t.net_kg) + ' กก.</span>' : '') + '</div>').join('')
      + (r.status === 'ok' && left > 0 ? '<div class="tks bad">ยังขาดอีก ' + ton(left) + ' ตัน</div>' : '')
      + ((r.status === 'reject' || r.status === 'cancel') && (r.reason || r.act_by) ? '<div class="tkm">' + (r.reason ? 'เหตุผล: ' + esc(r.reason) : '') + (r.act_by ? ' — ' + esc(r.act_by) + ' · ' + thTime(r.act_at) : '') + '</div>' : '');
    if (!TK.canEdit || (typeof TEST !== 'undefined' && TEST)) return h + '</article>';
    if (on && TK.mode === 'ed') h += form(r, left);
    else if (on && TK.mode === 'no') h += '<div class="tkf"><label>เหตุผลที่ไม่มีรถ (ขึ้นที่เว็บสต็อก)<input id="tkWhy" maxlength="200" value="' + esc(TK.ed.why || '') + '"></label><div class="tka"><button type="button" class="btn" data-a="back">กลับ</button><button type="button" class="btn danger" data-a="noGo"' + dis() + '>ตอบว่าไม่มีรถ</button></div></div>';
    else { const B = (a, l, c) => '<button type="button" class="btn ' + (c || '') + '" data-a="' + a + '"' + dis() + '>' + l + '</button>';
      h += '<div class="tka">' + (r.status === 'wait' ? B('no', 'ไม่มีรถ') + B('ed', 'จัดรถ', 'pri') : r.status === 'reject' ? B('re', 'คืนเป็นรอจัดรถ') : r.status === 'ok' ? B('go', 'ดูในตารางแผน') + (left > 0 ? B('ed', 'เพิ่มเที่ยว', 'pri') : '') : '') + '</div>'; }
    return h + '</article>';
  }
  const dis = () => TK.busy ? ' disabled' : '';
  function form(r) {
    const op = c => x => '<option value="' + esc(x.code) + '"' + (x.code === c ? ' selected' : '') + (x.linked ? '' : ' disabled') + '>' + esc(x.name + ' · ' + (x.plate || 'ไม่มีทะเบียน') + (x.linked ? x.active ? '' : ' · LINE ยังไม่ Active' : ' · ยังไม่ผูก LINE')) + '</option>';
    return '<div class="tkf">' + TK.ed.trips.map((t, i) => '<div class="tkl" data-i="' + i + '"><label>เที่ยวที่ ' + (i + 1) + ' · คนขับ<select data-f="code"><option value="">— เลือกคนขับ —</option>' + ((DATA && DATA.drivers) || []).map(op(t.code)).join('') + xdrvGroups(op(t.code)) + '</select></label>'
      + '<label>ทะเบียน<input data-f="plate" value="' + esc(t.plate) + '"></label><label>ตัน<input data-f="ton" type="number" inputmode="decimal" min="0" max="100" step="0.001" value="' + esc(t.ton) + '"></label><button type="button" data-a="del" aria-label="ลบเที่ยวที่ ' + (i + 1) + '"' + (TK.ed.trips.length < 2 ? ' disabled' : '') + '>✕</button></div>').join('')
      + '<div class="tkh"><span class="tks" id="tkSum" aria-live="polite"></span><button type="button" class="btn sm" data-a="add">+ แบ่งเพิ่ม 1 เที่ยว</button></div>'
      + '<label>หมายเหตุถึงคนขับ<input id="tkNote" maxlength="200" value="' + esc(TK.ed.note) + '"></label>'
      + '<div class="tka"><button type="button" class="btn" data-a="back"' + dis() + '>กลับ</button><button type="button" class="btn pri" data-a="save"' + dis() + '>' + (TK.busy ? 'กำลังลงแผน…' : 'ลงแผน ' + thDate(r.ship_date)) + '</button></div></div>';
  }
  function sum() {
    const el = $i('tkSum'); if (!el || !TK.ed) return;
    const s = TK.ed.trips.reduce((a, t) => a + Math.round((parseFloat(t.ton) || 0) * 1000), 0), d = TK.ed.left - s;
    el.textContent = 'รวม ' + ton(s) + ' จาก ' + ton(TK.ed.left) + ' ตัน' + (d > 0 ? ' · ขาด ' + ton(d) : d < 0 ? ' · เกิน ' + ton(-d) : ' · ครบ'); el.className = 'tks ' + (d === 0 ? 'good' : 'bad');
  }
  function onInput(e) {
    if (!TK.ed) return;
    if (e.target.id === 'tkNote') TK.ed.note = e.target.value; else if (e.target.id === 'tkWhy') TK.ed.why = e.target.value;
    const w = e.target.closest('[data-i]'), f = e.target.dataset.f; if (w && f && f !== 'code') { TK.ed.trips[+w.dataset.i][f] = e.target.value; if (f === 'ton') sum(); }
  }
  function onChange(e) {
    const w = e.target.closest('[data-i]'); if (!TK.ed || !w || e.target.dataset.f !== 'code') return;
    const t = TK.ed.trips[+w.dataset.i], d = allDrv().find(x => x.code === e.target.value); t.code = e.target.value; t.plate = d ? d.plate || '' : ''; w.querySelector('[data-f=plate]').value = t.plate;
  }
  async function post(body) { return await (await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ userId: MY_UID }, body)) })).json(); }
  async function run(body, okMsg) {
    TK.busy = true; draw(); let r;
    try { r = await post(body); } catch (e) { r = { ok: false, error: 'ไม่แน่ใจว่าสำเร็จ — โหลดข้อมูลใหม่ให้ตรวจ', stale: true }; }
    TK.busy = false;
    if (r.ok) { TK.mode = ''; TK.ed = null; if (okMsg) toast(okMsg); await fetchRows(); }
    else { toast(r.error || 'ไม่สำเร็จ', true); if (r.stale || r.partial) { TK.mode = ''; TK.ed = null; await fetchRows(); } }
    draw(); return r;
  }
  async function onClick(e) {
    const tb = e.target.closest('[data-t]'); if (tb && !TK.busy) { TK.tab = tb.dataset.t; TK.mode = ''; draw(); return; }
    const b = e.target.closest('[data-a]'); if (!b || TK.busy) return;
    const a = b.dataset.a, c = b.closest('[data-ref]'), r = c && TK.rows.find(x => x.ref === c.dataset.ref);
    if (a === 'close') return closeD();
    if (a === 'reload') { TK.mode = ''; return fetchRows(true); }
    if (a === 'back') { TK.mode = ''; return draw(); }
    if (!r) return;
    if (a === 'ed') { const left = Math.max(0, r.qty_kg - r.trips.reduce((s, t) => s + t.qty_kg, 0)); TK.mode = 'ed'; TK.ed = { ref: r.ref, rev: r.rev, left, note: '', trips: [{ code: '', plate: '', ton: left && left <= 100000 ? String(left / 1000) : '' }] }; draw(); $i('dlgTank').querySelector('[data-f=code]').focus(); return; }
    if (a === 'no') { TK.mode = 'no'; TK.ed = { ref: r.ref, rev: r.rev, why: '' }; draw(); $i('tkWhy').focus(); return; }
    if (a === 'add') { const s = TK.ed.trips.reduce((x, t) => x + Math.round((parseFloat(t.ton) || 0) * 1000), 0), d = TK.ed.left - s; TK.ed.trips.push({ code: '', plate: '', ton: d > 0 && d <= 100000 ? String(d / 1000) : '' }); return draw(); }
    if (a === 'del') { TK.ed.trips.splice(+b.closest('[data-i]').dataset.i, 1); return draw(); }
    if (a === 'go') { closeD(); return load(r.ship_date); }
    if (a === 're') { await run({ action: 'reopen', ref: r.ref, rev: r.rev }, 'คืนเป็นรอจัดรถแล้ว'); return; }
    if (a === 'noGo') { const why = (TK.ed.why || '').trim(); if (!why) { toast('ใส่เหตุผลก่อน', true); $i('tkWhy').focus(); return; } await run({ action: 'reject', ref: r.ref, rev: TK.ed.rev, reason: why }, 'ตอบกลับเว็บสต็อกว่าไม่มีรถแล้ว'); return; }
    if (a === 'save') {
      const T = TK.ed.trips, i = T.findIndex(t => !t.code || !t.plate.trim() || !(parseFloat(t.ton) > 0));
      if (i >= 0) { toast('เที่ยวที่ ' + (i + 1) + ': ' + (!T[i].code ? 'เลือกคนขับ' : !T[i].plate.trim() ? 'ใส่ทะเบียน' : 'ใส่จำนวนตัน'), true); return; }
      const d = await run({ action: 'dispatch', ref: r.ref, rev: TK.ed.rev, trips: T.map(t => ({ driverCode: t.code, plate: t.plate.trim(), carrier: drvCar(t.code), kg: Math.round(parseFloat(t.ton) * 1000), note: TK.ed.note.trim() })) });
      if (!(d.trips || []).length) return;
      // แผนวันนั้นแจกแล้ว = bulk-board ส่งการ์ดให้เลย · ยังไม่แจก = เปิดหน้าแจกเฉพาะเที่ยวนี้ให้กดยืนยัน (ทางเดิม)
      const nw = d.trips.filter(t => t.status === 'new').map(t => t.id); TK.busy = false; closeD(); await load(d.ship_date);
      if (nw.length) { toast((d.ok ? 'ลงแผนแล้ว ' + d.trips.length + ' เที่ยว' : d.error) + ' · กดยืนยันแจกงาน เพื่อส่งการ์ดให้คนขับ', !d.ok); if (DATA && DATA.sendDate === d.ship_date) askDispatch(nw); }
      else { const bad = d.trips.some(t => !t.line || t.line.error || !t.line.pushed); toast(d.ok ? 'ลงแผนแล้ว ' + d.trips.length + ' เที่ยว · ' + (bad ? '⚠️ บางใบส่งการ์ดไลน์ไม่ได้' : 'ส่งการ์ดให้คนขับแล้ว') : d.error, !d.ok || bad); }
    }
  }
  function boot() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const b = document.createElement('button'); b.id = 'tkFab'; b.className = 'tkfab'; b.type = 'button'; b.title = 'คำขอรถโอนถังในโรงงาน จากเว็บสต็อกน้ำมัน';
    b.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="6" cy="6" rx="4" ry="2"/><path d="M2 6v11c0 1.1 1.8 2 4 2s4-.9 4-2V6"/><ellipse cx="18" cy="6" rx="4" ry="2"/><path d="M14 6v11c0 1.1 1.8 2 4 2s4-.9 4-2V6"/><path d="M9 12h6M13 10l2 2-2 2"/></svg><span class="fl">ขอรถโอนถัง</span><b id="tkN" aria-live="polite">–</b>';
    b.onclick = openD; document.body.appendChild(b); fetchRows();
    setInterval(() => { if (!document.hidden && !TK.busy) fetchRows(); }, 120000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !TK.busy && Date.now() - TK.at > 30000) fetchRows(); });
  }
  // รอผ่านด่าน LINE/PIN และแผนโหลดเสร็จก่อน (DATA มีค่า = เข้าได้แล้ว)
  let n = 0; const w = setInterval(() => { if (typeof DATA !== 'undefined' && DATA && MY_UID) { clearInterval(w); boot(); } else if (++n > 1200) clearInterval(w); }, 500);
})();
