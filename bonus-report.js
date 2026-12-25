/* bonus-report.js — ปุ่ม "รายงาน" หน้าโบนัสหัวหน้าคนขับ (Excel / PDF / JPEG) · 25 ธ.ค. 2569
   แพทเทิร์นจากสกิล webapp-report-export: เลือกข้อมูล → เลือกรายงาน → จัดหน้า → รูปแบบไฟล์
   โหลดหลังสคริปต์หลักของ bonus.html — ใช้ ALL_RECORDS, computeRange, bonusOf, fmt, BONUS_MIN/MAX, TARGET, LEFTOVER_OK ของหน้านั้น
   สูตรคะแนน/โบนัสอยู่ที่ computeRange ที่เดียว ไฟล์นี้ไม่คิดสูตรเอง
   โบนัสหลายเดือน = รวมโบนัสของแต่ละรอบเดือน (ตัดรอบรายเดือน) · กำหนดวันเอง = คิดจากค่าเฉลี่ยของช่วงนั้นก้อนเดียว */
(function () {
  'use strict';
  /* ───────── ธีม: เขียวปาล์ม SSB + ทองถ้วยรางวัล · สีเน้นทองคงเดิมทุกธีม ───────── */
  var PAL = {
    ssb:    { name: 'เขียว SSB', ink: '#0f2a1f', mid: '#1b4332', main: '#2d6a4f', mainLight: '#40916c', soft: '#b7d8c6', soft2: '#dcefe4', alt: '#f4f9f6', ln: 'D3E4DA', bd: '#d3e4da' },
    blue:   { name: 'ฟ้า',      ink: '#0c2340', mid: '#1e3a8a', main: '#1d4ed8', mainLight: '#3b82f6', soft: '#bfdbfe', soft2: '#dbeafe', alt: '#f5f9ff', ln: 'CFE0FB', bd: '#cfe0fb' },
    purple: { name: 'ม่วง',     ink: '#2e1065', mid: '#4c1d95', main: '#6d28d9', mainLight: '#8b5cf6', soft: '#ddd6fe', soft2: '#ede9fe', alt: '#f7f5ff', ln: 'DDD6FE', bd: '#ddd6fe' },
    pink:   { name: 'ชมพู',     ink: '#500724', mid: '#831843', main: '#be185d', mainLight: '#db2777', soft: '#fbcfe8', soft2: '#fce7f3', alt: '#fdf4f8', ln: 'F3D5E3', bd: '#f5d0e1' },
    red:    { name: 'แดง',      ink: '#450a0a', mid: '#7f1d1d', main: '#b91c1c', mainLight: '#dc2626', soft: '#fecaca', soft2: '#fee2e2', alt: '#fff6f6', ln: 'F7D0D0', bd: '#f7d0d0' },
    brown:  { name: 'น้ำตาล',   ink: '#3b1d0b', mid: '#78350f', main: '#92400e', mainLight: '#b45309', soft: '#fde4c4', soft2: '#fdf0de', alt: '#fdf8f1', ln: 'F1DEC6', bd: '#f1dec6' }
  };
  var T = { label: 'DRIVER LEADER BONUS REPORT', org: 'กลุ่มบริษัทสุขสมบูรณ์', app: 'SSB Smart Supply · โบนัสหัวหน้าคนขับ',
    acc: '#c9a227', acc1: '#f2d98b', acc2: '#c9a227', totBg: '#fbf3dd' };
  var THEME = 'ssb';
  function setTheme(k) { if (!PAL[k]) k = 'ssb'; THEME = k; Object.assign(T, PAL[k]); try { localStorage.setItem('bonus_rpt_theme', k); } catch (e) {} }
  try { setTheme(localStorage.getItem('bonus_rpt_theme') || 'ssb'); } catch (e) { setTheme('ssb'); }

  var OK = ['#127a2e', '#e7f5ee'], BAD = ['#a32d2d', '#fceded'];
  var MTH = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var ICON = {
    trophy: '<path d="M7 4h10v5a5 5 0 01-10 0zM7 5H4v1.5A3.5 3.5 0 007.5 10M17 5h3v1.5a3.5 3.5 0 01-3.5 3.5M12 14v3.5M8 20.5h8M9.5 20.5c0-2 1-3 2.500-3s2.500 1 2.500 3"/>',
    truck: '<path d="M2.500 6h11v10h-11zM13.500 9.500h4l3.500 3.500v3h-7.500z"/><circle cx="7" cy="17.500" r="1.900"/><circle cx="17" cy="17.500" r="1.900"/>',
    check: '<circle cx="12" cy="12" r="8.500"/><path d="M8 12.300l2.700 2.700L16 9.500"/>',
    palm: '<path d="M12 21c0-5 .5-8 2-11M14 10c-2-4-6-5-9-3 3 0 6 1 9 3zM14 10c-4-1-7 1-8 5 2-3 5-4 8-5zM14 10c0-4 3-6 6-6-1 3-3 5-6 6zM14 10c4-1 6 1 7 4-2-2-4-3-7-4z"/>',
    alert: '<path d="M12 3.500l9 16.500H3z"/><path d="M12 10v4.500M12 17.300v.2"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    pin: '<path d="M12 21s-7-6.200-7-11.500a7 7 0 0114 0C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'
  };
  function ico(n, size, color) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + color +
      '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block">' + ICON[n] + '</svg>';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function p2(n) { return ('0' + n).slice(-2); }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function dTh(s) { return +s.slice(8, 10) + ' ' + MTH[+s.slice(5, 7)] + ' ' + (+s.slice(0, 4) + 543); }
  function mTh(ym) { return MTH[+ym.slice(5, 7)] + ' ' + (+ym.slice(0, 4) + 543); }
  function r1(v) { return Math.round((v || 0) * 10) / 10; }
  function made() { var d = new Date(); return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + (d.getFullYear() + 543) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ' น.'; }

  /* ───────── ตัวเลือกใน popup ───────── */
  var S = null;   // { mode:'month'|'range', months:[ym] (ว่าง = ทุกเดือน), from, to, ramps:[], res:'', type, sort }
  function nowYm() { return iso(new Date()).slice(0, 7); }
  function allDates() { return ALL_RECORDS.map(function (x) { return String(x.date || '').slice(0, 10); }).filter(Boolean).sort(); }
  function monthList() { var m = {}; allDates().forEach(function (d) { m[d.slice(0, 7)] = 1; }); return Object.keys(m).sort(); }
  function fresh() {
    var ds = allDates(), ms = monthList(), ym = nowYm(), today = iso(new Date());
    return { mode: 'month', months: [ms.indexOf(ym) >= 0 ? ym : ms[ms.length - 1]], from: ym + '-01', to: ds.length && ds[ds.length - 1] < today ? ds[ds.length - 1] : today,
      ramps: [], res: '', type: (S && S.type) || 'sum', sort: (S && S.sort) || 'old' };
  }
  function scoped() {
    if (S.mode === 'range') {
      var a = S.from, b = S.to; if (a && b && a > b) { var x = a; a = b; b = x; }
      return ALL_RECORDS.filter(function (r) { var d = String(r.date || '').slice(0, 10); return d && (!a || d >= a) && (!b || d <= b); });
    }
    return S.months.length ? ALL_RECORDS.filter(function (r) { return S.months.indexOf(String(r.date || '').slice(0, 7)) >= 0; }) : ALL_RECORDS;
  }
  function monthsLabel(ms) {
    if (ms.length === 1) return mTh(ms[0]);
    var idx = function (m) { return +m.slice(0, 4) * 12 + +m.slice(5, 7); };
    var run = ms.every(function (m, i) { return !i || idx(m) === idx(ms[i - 1]) + 1; }), a = ms[0], b = ms[ms.length - 1];
    if (run) return a.slice(0, 4) === b.slice(0, 4) ? MTH[+a.slice(5, 7)] + '–' + mTh(b) : mTh(a) + '–' + mTh(b);
    return ms.map(mTh).join(', ');
  }
  function periodLabel() {
    if (S.mode === 'month') return monthsLabel(S.months.length ? S.months : monthList());
    var a = S.from, b = S.to; if (a > b) { var x = a; a = b; b = x; }
    if (!a || !b) return (a ? 'ตั้งแต่ ' + dTh(a) : b ? 'ถึง ' + dTh(b) : 'ทุกวัน');
    if (a === b) return dTh(a);
    return a.slice(0, 7) === b.slice(0, 7) ? +a.slice(8) + '–' + dTh(b) : dTh(a) + ' – ' + dTh(b);
  }
  /* ข้อมูลทั้งหมดของช่วงที่เลือก — โบนัส/การ์ดคิดจากทุกลานเสมอ ส่วน list = หลังกรองลาน/ผล */
  function build() {
    var recs = scoped(), base = computeRange(recs, '', ''), by = function (key) {
      var g = {}; recs.forEach(function (r) { var k = key(r); (g[k] = g[k] || []).push(r); });
      return Object.keys(g).sort().map(function (k) { var c = computeRange(g[k], '', ''); c.key = k; return c; }).filter(function (c) { return c.total; });
    };
    var months = by(function (r) { return String(r.date).slice(0, 7); }), ym = nowYm();
    months.forEach(function (m) { m.open = m.key === ym; });
    var ramps = by(function (r) { return r.ramp; }).sort(function (a, b) { return b.pickPct - a.pickPct; });
    ramps.forEach(function (c) { c.buySum = c.rows.reduce(function (s, r) { return s + r.buy; }, 0); });
    var days = by(function (r) { return String(r.date).slice(0, 10); });
    var multi = S.mode === 'month' && months.length > 1;
    var bonus = multi ? months.reduce(function (s, m) { return s + m.bonus; }, 0) : base.bonus;
    base.rows.forEach(function (r) {
      r.raw = (r.send + r.stock) > 0 ? r.send / (r.send + r.stock) * 100 : (r.send > 0 ? 100 : 0);
      r.score = r.pct * 100;
      r.why = r.raw >= TARGET ? 'จัดรับถึง ' + TARGET + '%' : r.ok ? 'ค้างลานไม่ถึง ' + LEFTOVER_OK + ' ตัน' : 'จัดรับไม่ถึง ' + TARGET + '%';
    });
    var list = base.rows.filter(function (r) { return (!S.ramps.length || S.ramps.indexOf(r.ramp) >= 0) && (!S.res || (S.res === 'ok') === r.ok); });
    var dir = S.sort === 'new' ? -1 : 1;
    list.sort(function (a, b) {
      if (S.sort === 'low' && a.score !== b.score) return a.score - b.score;
      return (a.date < b.date ? -1 : a.date > b.date ? 1 : 0) * dir || a.ramp.localeCompare(b.ramp, 'th');
    });
    return { base: base, months: months, ramps: ramps, days: days, multi: multi, bonus: bonus, full: (multi ? months.length : 1) * BONUS_MAX, list: list,
      open: S.mode === 'month' && months.some(function (m) { return m.open; }), last: base.rows.length ? base.rows.reduce(function (a, r) { return r.date > a ? r.date : a; }, '') : '',
      period: periodLabel(), filt: filterLabel() };
  }
  function filterLabel() {
    var a = []; if (S.ramps.length) a.push(S.ramps.join(', ')); if (S.res) a.push(S.res === 'ok' ? 'เฉพาะที่ผ่าน' : 'เฉพาะที่ไม่ผ่าน'); return a.join(' · ');
  }

  /* ───────── หน้า A4 แนวนอน ───────── */
  var W = 1123, H = 794, FONT = "'Noto Sans Thai',sans-serif", NUM = "'Space Grotesk','Noto Sans Thai',sans-serif";
  function pattern() {   // ใบปาล์มจางๆ กลางหัวรายงาน (หุ้ม div เพราะ html2canvas ไม่วาง SVG ที่เป็น absolute เอง)
    var leaf = '';
    for (var i = 0; i < 9; i++) leaf += '<path d="M' + (40 + i * 24) + ' ' + (118 - i * 9) + 'q14 -34 6 -62M' + (40 + i * 24) + ' ' + (118 - i * 9) + 'q30 6 52 34"/>';
    return '<div style="position:absolute;right:300px;top:-16px;width:420px;height:150px;opacity:.16"><svg xmlns="http://www.w3.org/2000/svg" width="420" height="150" viewBox="0 0 420 150" style="display:block" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round"><path d="M10 130Q130 96 300 18"/>' + leaf + '</svg></div>';
  }
  function header(title, sub, D) {
    return '<div style="position:relative;overflow:hidden;border-radius:14px;padding:16px 22px;color:#fff;background:linear-gradient(115deg,' + T.ink + ' 0%,' + T.mid + ' 55%,' + T.main + ' 100%)">' + pattern() +
      '<div style="position:relative;display:flex;align-items:center;gap:15px">' +
      '<div style="flex:none;width:50px;height:50px;border-radius:14px;background:linear-gradient(140deg,' + T.acc1 + ',' + T.acc2 + ');display:flex;align-items:center;justify-content:center">' + ico('trophy', 29, T.ink) + '</div>' +
      '<div style="flex:1;min-width:0"><div style="font-size:10.5px;letter-spacing:.14em;color:' + T.soft + ';font-weight:700">' + esc(T.label) + ' · ' + esc(T.org) + '</div>' +
      '<div style="font-size:23px;font-weight:700;line-height:1.35">' + esc(title) + '</div><div style="font-size:12px;color:' + T.soft2 + '">' + esc(sub) + '</div></div>' +
      '<div style="flex:none;text-align:right;font-size:10.5px;color:' + T.soft + ';line-height:1.6">ช่วงข้อมูล<br><b style="font-size:15px;color:' + T.acc1 + '">' + esc(D.period) + '</b><br>' +
      (D.open ? 'ข้อมูลถึง ' + esc(dTh(D.last)) + ' · ' : '') + 'สร้างเมื่อ ' + made() + '</div></div></div>';
  }
  function miniHead(title, D) {
    return '<div style="display:flex;align-items:center;gap:10px;height:36px;margin-bottom:10px;border-bottom:2px solid ' + T.mid + '">' +
      '<div style="width:26px;height:26px;border-radius:8px;background:linear-gradient(140deg,' + T.acc1 + ',' + T.acc2 + ');display:flex;align-items:center;justify-content:center">' + ico('trophy', 16, T.ink) + '</div>' +
      '<b style="font-size:15px;color:' + T.ink + '">' + esc(title) + '</b><span style="margin-left:auto;font-size:11px;color:#5d6b62">' + esc(T.org) + ' · ' + esc(D.period) + '</span></div>';
  }
  function page(inner, note) {
    return '<div class="br-page" style="width:' + W + 'px;height:' + H + 'px;box-sizing:border-box;padding:26px 32px 0;background:#fff;position:relative;overflow:hidden;font-family:' + FONT + ';color:#152019;font-size:11.5px;line-height:1.6;text-align:left">' +
      '<div style="position:absolute;left:0;top:0;bottom:0;width:6px;background:linear-gradient(' + T.acc + ',' + T.main + ')"></div>' + inner +
      '<div style="position:absolute;left:32px;right:32px;bottom:12px;display:flex;justify-content:space-between;font-size:10px;color:#6b776f;border-top:1px solid ' + T.bd + ';padding-top:6px">' +
      '<span>' + esc(T.app) + (note ? ' · ' + esc(note) : '') + '</span><span>หน้า {{P}} / {{N}}</span></div></div>';
  }
  function kpi(ic, color, label, value, unit, note) {
    return '<div style="flex:1;min-width:0;background:' + T.alt + ';border:1px solid ' + T.bd + ';border-radius:12px;padding:9px 13px">' +
      '<div style="display:flex;align-items:center;gap:7px;font-size:11px;color:#44524a;font-weight:600;white-space:nowrap"><span style="width:22px;height:22px;border-radius:7px;display:flex;align-items:center;justify-content:center;background:' + color + '">' + ico(ic, 14, '#fff') + '</span>' + esc(label) + '</div>' +
      '<div style="font-family:' + NUM + ';font-size:24px;font-weight:700;line-height:1.3;margin-top:3px;color:' + T.ink + ';white-space:nowrap">' + value + '<span style="font-family:' + FONT + ';font-size:11px;font-weight:500;color:#5d6b62;margin-left:5px">' + esc(unit) + '</span></div>' +
      '<div style="font-size:10.5px;color:#5d6b62;white-space:nowrap">' + esc(note) + '</div></div>';
  }
  function kpiRow(D) {
    var b = D.base;
    return '<div style="display:flex;gap:10px;margin-top:12px">' +
      kpi('trophy', '#a17c12', D.multi ? 'โบนัสรวม ' + D.months.length + ' รอบ' : 'โบนัส' + (D.open ? ' ณ ปัจจุบัน' : S.mode === 'range' ? 'ตามช่วงที่เลือก' : ''), fmt(D.bonus), 'บาท', 'เต็ม ' + fmt(D.full) + ' บาท' + (D.open ? (D.multi ? ' · รวมรอบที่ยังไม่ปิด' : ' · รอบนี้ยังไม่ปิด') : '')) +
      kpi('truck', T.main, 'จัดรถรับเฉลี่ย', fmt(b.pickPct, 1) + '%', '', b.pickPct >= TARGET ? 'ถึงเป้า ' + TARGET + '%' : 'เป้า ' + TARGET + '% · ขาดอีก ' + fmt(TARGET - b.pickPct, 1) + '%') +
      kpi('check', '#127a2e', 'วัน-ลาน ผ่านเกณฑ์', b.pass + '<span style="font-size:15px;color:#5d6b62"> / ' + b.total + '</span>', 'รายการ', 'อัตราผ่าน ' + fmt(b.passRate, 1) + '%') +
      kpi('palm', T.mid, 'จัดรถรับแล้ว', fmt(b.sendSum, 1), 'ตัน', 'จาก ' + D.ramps.length + ' ลาน') +
      kpi('alert', '#a32d2d', 'ไม่ผ่านเกณฑ์', String(b.total - b.pass), 'รายการ', 'ค้าง ≥ ' + LEFTOVER_OK + ' ตัน และจัดรับ < ' + TARGET + '%') + '</div>';
  }
  function sec(t, note) {
    return '<div style="display:flex;align-items:baseline;gap:8px;margin:13px 0 7px"><b style="font-size:13.5px;color:' + T.ink + '">' + esc(t) + '</b>' + (note ? '<span style="font-size:10.5px;color:#5d6b62">' + esc(note) + '</span>' : '') + '</div>';
  }
  /* กราฟแท่ง %จัดรับเฉลี่ย เทียบเส้นเป้า 60% — ป้ายเป็น HTML เพื่อให้ฟอนต์ไทยตรง (ตัวอักษรใน SVG ไม่ได้ฟอนต์เว็บตอนแปลงเป็นภาพ) */
  function chart(D, w, h) {
    var daily = D.days.length <= 35, src = daily ? D.days : D.months, L = 34, B = 24, TP = 16, iw = w - L, ih = h - B - TP, bw = iw / src.length, y = function (v) { return TP + ih - ih * v / 100; };
    var svg = '', lab = '';
    [0, 20, 40, 60, 80, 100].forEach(function (v) {
      var t = v === TARGET; svg += '<line x1="' + L + '" x2="' + w + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + (t ? T.acc : '#e3e9e5') + '" stroke-width="' + (t ? 1.8 : 1) + '"' + (t ? ' stroke-dasharray="6 4"' : '') + '/>';
      lab += '<div style="position:absolute;left:0;width:' + (L - 7) + 'px;top:' + (y(v) - 8) + 'px;line-height:16px;text-align:right;font-family:' + NUM + ';font-size:10px;color:' + (t ? '#8a6a0c' : '#5d6b62') + ';font-weight:' + (t ? 700 : 500) + '">' + v + '%</div>';
    });
    src.forEach(function (c, i) {
      var v = Math.min(100, c.pickPct), x = L + bw * i, ww = Math.min(46, bw * 0.68), hit = v >= TARGET;
      svg += '<rect x="' + (x + (bw - ww) / 2).toFixed(1) + '" y="' + y(v).toFixed(1) + '" width="' + ww.toFixed(1) + '" height="' + (ih * v / 100).toFixed(1) + '" rx="3" fill="' + (hit ? T.main : '#c96a5b') + '"/>';
      lab += '<div style="position:absolute;left:' + x + 'px;width:' + bw + 'px;top:' + (y(v) - 15) + 'px;line-height:14px;text-align:center;font-family:' + NUM + ';font-size:' + (bw < 26 ? 9 : 11) + 'px;font-weight:700;color:' + (hit ? T.mid : '#a32d2d') + '">' + '<span style="background:#fff;padding:0 2px">' + Math.round(v) + '</span></div>' +
        '<div style="position:absolute;left:' + x + 'px;width:' + bw + 'px;top:' + (h - B + 4) + 'px;line-height:16px;text-align:center;font-size:' + (daily ? 10 : 11) + 'px;color:#44524a;white-space:nowrap">' + (daily ? +c.key.slice(8) : esc(MTH[+c.key.slice(5, 7)] + ' ' + String(+c.key.slice(0, 4) + 543).slice(2))) + '</div>';
    });
    return { title: '%จัดรถรับเฉลี่ย' + (daily ? 'รายวัน' : 'รายเดือน'), html: '<div style="position:relative;width:' + w + 'px;height:' + h + 'px"><svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" style="position:absolute;left:0;top:0">' + svg + '</svg>' + lab + '</div>' };
  }
  function insight(ic, color, label, value, note) {
    return '<div style="flex:1;min-width:0;display:flex;gap:10px;align-items:flex-start;padding:9px 12px;border-radius:12px;border:1px solid ' + T.bd + ';background:#fff"><span style="flex:none;width:28px;height:28px;border-radius:9px;background:' + color + ';display:flex;align-items:center;justify-content:center">' + ico(ic, 16, '#fff') + '</span>' +
      '<div style="min-width:0;flex:1"><div style="font-size:10.5px;color:#44524a;font-weight:600">' + esc(label) + '</div><div style="font-size:13px;font-weight:700;color:' + T.ink + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(value) + '</div><div style="font-size:10.5px;color:#5d6b62;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(note) + '</div></div></div>';
  }
  function steps(D) {   // ขั้นโบนัส (รอบเดียว) หรือโบนัสแต่ละรอบ (หลายเดือน)
    var cells = D.multi ? D.months.map(function (m) { return { a: mTh(m.key) + (m.open ? ' (ยังไม่ปิด)' : ''), b: fmt(m.bonus), hit: m.bonus >= BONUS_MAX }; })
      : [[0, 15, 'ต่ำกว่า 15%'], [15, 30, '15–29%'], [30, 45, '30–44%'], [45, 60, '45–59%'], [60, 999, '60% ขึ้นไป']].map(function (s) {
        var hit = D.base.pickPct >= s[0] && D.base.pickPct < s[1]; return { a: s[2], b: (hit || s[1] === 999 ? '' : '≈ ') + fmt(hit ? D.bonus : s[1] === 999 ? BONUS_MAX : bonusOf((s[0] + s[1]) / 2)), hit: hit };
      });
    return sec(D.multi ? 'โบนัสแต่ละรอบเดือน' : 'ขั้นโบนัส', D.multi ? 'ช่องสีทอง = ได้เต็ม ' + fmt(BONUS_MAX) + ' บาท' : 'ช่องสีทอง = ขั้นที่ได้ในช่วงนี้') + '<div style="display:flex;gap:8px">' + cells.map(function (c) {
      return '<div style="flex:1;min-width:0;text-align:center;border-radius:10px;padding:6px 4px;border:1px solid ' + (c.hit ? T.acc : T.bd) + ';background:' + (c.hit ? T.totBg : '#fff') + '"><div style="font-size:10.5px;color:#44524a;white-space:nowrap">' + esc(c.a) + '</div><div style="font-family:' + NUM + ';font-size:15px;font-weight:700;line-height:1.4;color:' + (c.hit ? '#7a5c08' : T.ink) + '">' + c.b + '</div></div>';
    }).join('') + '</div>';
  }

  /* ตาราง: cols=[{h,w,a,num}] · แถวสูงคงที่ 26px (rh = ย่อแถวให้หนึ่งเดือนจบในหน้าเดียว) */
  function table(cols, rows, total, rh) {
    rh = rh || 26; var CELL = 'padding:0 8px;height:' + rh + 'px;line-height:' + rh + 'px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
    var td = function (v, ci, st) { var o = v && typeof v === 'object'; return '<td style="' + CELL + st + 'text-align:' + (cols[ci].a || 'left') + (cols[ci].num ? ';font-family:' + NUM : '') + '">' + (o ? v.html : esc(v)) + '</td>'; };
    return '<table style="width:100%;border-collapse:collapse;table-layout:fixed;font-size:11.5px"><colgroup>' + cols.map(function (c) { return '<col' + (c.w ? ' style="width:' + c.w + 'px"' : '') + '>'; }).join('') + '</colgroup>' +
      '<tr>' + cols.map(function (c) { return '<th style="padding:0 8px;height:30px;line-height:30px;font-size:11px;font-weight:700;color:#fff;background:' + T.mid + ';white-space:nowrap;text-align:' + (c.a || 'left') + '">' + esc(c.h) + '</th>'; }).join('') + '</tr>' +
      rows.map(function (r, i) { return '<tr style="background:' + (i % 2 ? T.alt : '#fff') + '">' + r.map(function (v, ci) { return td(v, ci, 'border-bottom:1px solid ' + T.bd + ';'); }).join('') + '</tr>'; }).join('') +
      (total ? '<tr style="background:' + T.totBg + '">' + total.map(function (v, ci) { return td(v, ci, 'font-weight:700;color:' + T.ink + ';border-top:2px solid ' + T.acc + ';border-bottom:2px solid ' + T.acc + ';'); }).join('') + '</tr>' : '') + '</table>';
  }
  function badge(ok) { var c = ok ? OK : BAD; return { html: '<span style="display:inline-block;line-height:16px;vertical-align:middle;margin:-3px 0;padding:0 10px;border-radius:9px;font-size:10.5px;font-weight:700;color:' + c[0] + ';background:' + c[1] + '">' + (ok ? 'ผ่าน' : 'ไม่ผ่าน') + '</span>' }; }
  /* แบ่งแถวเป็นหน้า — แถวรวมนับเป็น 1 แถว และไม่ปล่อยให้แถวรวมขึ้นหน้าใหม่ลำพัง */
  function chunks(rows, first, next) {
    var out = [], i = 0;
    while (i < rows.length) {
      var cap = out.length ? next : first, left = rows.length - i, n = left + 1 <= cap ? left : Math.min(cap, left - 1);
      out.push(rows.slice(i, i + n)); i += n;
    }
    return out;
  }
  var L_COLS = [{ h: 'ลำดับ', w: 50, a: 'center', num: 1 }, { h: 'วันที่', w: 98 }, { h: 'ลาน', w: 0 }, { h: 'รับซื้อ (ตัน)', w: 88, a: 'right', num: 1 }, { h: 'จัดรับ (ตัน)', w: 88, a: 'right', num: 1 }, { h: 'ค้างลาน (ตัน)', w: 96, a: 'right', num: 1 },
    { h: '%จัดรับจริง', w: 86, a: 'right', num: 1 }, { h: '%คิดโบนัส', w: 84, a: 'right', num: 1 }, { h: 'เกณฑ์ที่ใช้', w: 162 }, { h: 'ผล', w: 84, a: 'center' }];
  function listRow(r, i) { return [i + 1, dTh(r.date), r.ramp, fmt(r.buy, 1), fmt(r.send, 1), fmt(r.stock, 1), fmt(r.raw, 1) + '%', { html: '<b style="color:' + (r.ok ? OK[0] : BAD[0]) + '">' + fmt(r.score, 1) + '%</b>' }, r.why, badge(r.ok)]; }
  function sums(rows) {
    var s = { n: rows.length, buy: 0, send: 0, score: 0, ok: 0 }; rows.forEach(function (r) { s.buy += r.buy; s.send += r.send; s.score += r.score; if (r.ok) s.ok++; });
    s.avg = s.n ? s.score / s.n : 0; return s;
  }
  function listTotal(rows, lab) { var s = sums(rows); return ['', lab, s.n + ' รายการ', fmt(s.buy, 1), fmt(s.send, 1), '–', '–', 'เฉลี่ย ' + fmt(s.avg, 1) + '%', '', 'ผ่าน ' + s.ok]; }
  var NOTE = 'คิดโบนัสจากค่าเฉลี่ย %คิดโบนัสของทุกวัน-ลาน';

  function sumPages(D) {
    var c = chart(D, 594, 236), max = D.ramps.slice(0, 8);
    var left = '<div style="flex:none;width:622px;box-sizing:border-box;border:1px solid ' + T.bd + ';border-radius:12px;padding:10px 13px 6px"><div style="display:flex;align-items:baseline;gap:8px"><b style="font-size:13.5px;color:' + T.ink + '">' + c.title + '</b><span style="font-size:10.5px;color:#5d6b62">เส้นประทอง = เป้า ' + TARGET + '% · แท่งแดง = ต่ำกว่าเป้า</span></div>' + c.html + '</div>';
    var right = '<div style="flex:1;min-width:0;border:1px solid ' + T.bd + ';border-radius:12px;padding:10px 13px 6px"><div style="display:flex;align-items:baseline;gap:8px;margin-bottom:3px"><b style="font-size:13.5px;color:' + T.ink + '">ผลงานรายลาน</b><span style="font-size:10.5px;color:#5d6b62">%จัดรับเฉลี่ย · วันที่ผ่าน</span></div>' +
      max.map(function (r) {
        var hit = r.pickPct >= TARGET;
        return '<div style="height:29px;padding-top:3px"><div style="display:flex;font-size:11px;line-height:17px"><span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600">' + esc(r.key) + '</span><span style="flex:none;font-family:' + NUM + ';font-weight:700;color:' + (hit ? OK[0] : BAD[0]) + '">' + fmt(r.pickPct, 1) + '%</span><span style="flex:none;width:58px;text-align:right;font-family:' + NUM + ';color:#5d6b62">' + r.pass + '/' + r.total + '</span></div>' +
          '<div style="height:6px;border-radius:3px;background:#e9eeea;overflow:hidden"><div style="height:6px;border-radius:3px;width:' + Math.min(100, r.pickPct).toFixed(1) + '%;background:' + (hit ? T.main : '#c96a5b') + '"></div></div></div>';
      }).join('') + (D.ramps.length > 8 ? '<div style="font-size:10.5px;color:#5d6b62">และอีก ' + (D.ramps.length - 8) + ' ลาน ดูหน้าถัดไป</div>' : '') + '</div>';
    var best = D.ramps[0], worst = D.ramps.slice().sort(function (a, b) { return a.passRate - b.passRate || a.pickPct - b.pickPct; })[0], fail = D.base.total - D.base.pass;
    var low = D.days.slice().sort(function (a, b) { return a.pickPct - b.pickPct; })[0], big = D.base.rows.slice().sort(function (a, b) { return b.stock - a.stock; })[0];
    var ins = sec('ประเด็นสำคัญ') + '<div style="display:flex;gap:10px">' +
      insight('check', '#127a2e', 'ลานที่จัดรถรับได้ดีที่สุด', best.key, 'เฉลี่ย ' + fmt(best.pickPct, 1) + '% · ผ่าน ' + best.pass + '/' + best.total) +
      (fail ? insight('pin', '#a32d2d', 'ลานที่ไม่ผ่านบ่อยที่สุด', worst.key, 'ผ่าน ' + worst.pass + '/' + worst.total + ' (' + fmt(worst.passRate, 0) + '%)') : insight('pin', '#127a2e', 'ลานที่ไม่ผ่านเกณฑ์', 'ไม่มี', 'ผ่านครบทุกวัน-ลาน')) +
      insight('cal', T.main, 'วันที่จัดรับต่ำที่สุด', dTh(low.key), 'เฉลี่ย ' + fmt(low.pickPct, 1) + '% · ผ่าน ' + low.pass + '/' + low.total + ' ลาน') +
      insight('palm', '#a17c12', 'ค้างลานสูงสุดในวันเดียว', fmt(big.stock, 1) + ' ตัน', big.ramp + ' · ' + dTh(big.date)) + '</div>';
    var out = [page(header('รายงานโบนัสหัวหน้าคนขับ', 'ผลการจัดรถเข้ารับปาล์มตามลาน เทียบเกณฑ์โบนัส', D) + kpiRow(D) + '<div style="display:flex;gap:12px;margin-top:12px">' + left + right + '</div>' + ins + steps(D), NOTE)];

    var mt = D.multi ? sec('โบนัสแต่ละรอบเดือน', 'ตัดรอบทุกเดือน แล้วรวมกัน') + table(
      [{ h: 'รอบเดือน', w: 0 }, { h: '%จัดรับเฉลี่ย', w: 120, a: 'right', num: 1 }, { h: 'ผ่าน / ทั้งหมด', w: 130, a: 'right', num: 1 }, { h: 'อัตราผ่าน', w: 100, a: 'right', num: 1 }, { h: 'จัดรับ (ตัน)', w: 130, a: 'right', num: 1 }, { h: 'ไม่ผ่าน (รายการ)', w: 130, a: 'right', num: 1 }, { h: 'โบนัส (บาท)', w: 130, a: 'right', num: 1 }],
      D.months.map(function (m) { return [mTh(m.key) + (m.open ? ' (ยังไม่ปิดรอบ)' : ''), fmt(m.pickPct, 1) + '%', m.pass + ' / ' + m.total, fmt(m.passRate, 1) + '%', fmt(m.sendSum, 1), m.total - m.pass, { html: '<b>' + fmt(m.bonus) + '</b>' }]; }),
      ['รวม ' + D.months.length + ' รอบ', fmt(D.base.pickPct, 1) + '%', D.base.pass + ' / ' + D.base.total, fmt(D.base.passRate, 1) + '%', fmt(D.base.sendSum, 1), fail, fmt(D.bonus)]) : '';
    var rt = sec('สรุปรายลาน', 'เรียงจาก %จัดรับเฉลี่ยสูงไปต่ำ') + table(
      [{ h: 'ลาน', w: 0 }, { h: 'รับซื้อ (ตัน)', w: 120, a: 'right', num: 1 }, { h: 'จัดรับ (ตัน)', w: 120, a: 'right', num: 1 }, { h: '%จัดรับเฉลี่ย', w: 120, a: 'right', num: 1 }, { h: 'ผ่าน / ทั้งหมด', w: 130, a: 'right', num: 1 }, { h: 'อัตราผ่าน', w: 100, a: 'right', num: 1 }, { h: 'ไม่ผ่าน (รายการ)', w: 130, a: 'right', num: 1 }],
      D.ramps.map(function (r) { return [r.key, fmt(r.buySum, 1), fmt(r.sendSum, 1), { html: '<b style="color:' + (r.pickPct >= TARGET ? OK[0] : BAD[0]) + '">' + fmt(r.pickPct, 1) + '%</b>' }, r.pass + ' / ' + r.total, fmt(r.passRate, 1) + '%', r.total - r.pass]; }),
      ['รวม ' + D.ramps.length + ' ลาน', fmt(D.ramps.reduce(function (s, r) { return s + r.buySum; }, 0), 1), fmt(D.base.sendSum, 1), fmt(D.base.pickPct, 1) + '%', D.base.pass + ' / ' + D.base.total, fmt(D.base.passRate, 1) + '%', fail]);
    var rule = sec('วิธีคิดโบนัส') + '<div style="border:1px solid ' + T.bd + ';border-radius:12px;background:' + T.alt + ';padding:10px 16px;font-size:12px;line-height:1.9">' +
      '1. %จัดรับจริง = จัดรับ ÷ (จัดรับ + ค้างลาน) คิดแยกต่อลาน ต่อวัน · ' + TARGET + '% ขึ้นไป = ผ่าน<br>' +
      '2. ค้างลานไม่ถึง ' + LEFTOVER_OK + ' ตัน (1 พ่วง) นับเป็นอย่างน้อย ' + TARGET + '% และผ่านอัตโนมัติ<br>' +
      '3. เฉลี่ย %คิดโบนัสของทุกรายการในรอบ: ' + TARGET + '% ขึ้นไปได้เต็ม ' + fmt(BONUS_MAX) + ' บาท ต่ำกว่านั้นลดตามสัดส่วนลงถึง ' + fmt(BONUS_MIN) + ' บาท ปัดเป็นหลักร้อย</div>';
    var rowsN = (D.multi ? D.months.length + 4 : 0) + D.ramps.length + 4;   // หัวข้อ+หัวตาราง+แถวรวม ≈ 4 แถว
    var room = Math.min(8, 21 - rowsN - 3), bad = D.base.rows.filter(function (r) { return !r.ok; }).sort(function (a, b) { return b.stock - a.stock; });   // เดือนเดียวมีที่เหลือ → ใส่รายการที่ค้างลานมากสุด
    if (room >= 3 && bad.length) rt += sec('รายการไม่ผ่านที่ค้างลานมากที่สุด', bad.length > room ? 'แสดง ' + room + ' จาก ' + bad.length + ' รายการ' : 'ทั้งหมด ' + bad.length + ' รายการ') +
      table(L_COLS, bad.slice(0, room).map(listRow));
    if (rowsN <= 21) out.push(page(miniHead('รายละเอียดโบนัสและผลงานรายลาน', D) + mt + rt + rule, NOTE));
    else { out.push(page(miniHead('โบนัสแต่ละรอบเดือน', D) + mt + rule, NOTE)); out.push(page(miniHead('ผลงานรายลาน', D) + rt, NOTE)); }
    return out;
  }
  function listPages(D) {
    var title = 'รายงานรายวัน-รายลาน', sub = 'ผลการจัดรถเข้ารับปาล์มทุกวันทุกลาน' + (D.filt ? ' · แสดง ' + D.filt : ''), n = 0;
    var note = D.filt ? 'ตารางแสดง ' + D.list.length + ' จาก ' + D.base.total + ' รายการ · การ์ดด้านบนคิดจากทุกลาน' : NOTE, ch = chunks(D.list, 17, 24);
    return ch.map(function (rows, i) {
      var t = table(L_COLS, rows.map(function (r) { return listRow(r, n++); }), i === ch.length - 1 ? listTotal(D.list, 'รวม') : null);
      return page(i ? miniHead(title, D) + t : header(title, sub, D) + kpiRow(D) + '<div style="height:12px"></div>' + t, note);
    });
  }
  function groups(D) {
    var g = {}; D.list.forEach(function (r) { (g[r.ramp] = g[r.ramp] || []).push(r); });
    return Object.keys(g).sort(function (a, b) { return a.localeCompare(b, 'th'); }).map(function (k) { return { k: k, rows: g[k] }; });
  }
  function rampPages(D) {
    var out = [], note = D.filt ? 'แสดง ' + D.filt : NOTE;
    groups(D).forEach(function (g) {
      var s = sums(g.rows), n = 0, len = g.rows.length + 1, one = len <= 32, rh = one ? Math.min(26, Math.floor(648 / len) - 1) : 26, ch = one ? [g.rows] : chunks(g.rows, 24, 24);
      ch.forEach(function (rows, i) {
        var band = '<div style="display:flex;align-items:center;gap:10px;height:38px;padding:0 14px;margin-bottom:8px;border-radius:10px;background:linear-gradient(115deg,' + T.mid + ',' + T.main + ');color:#fff">' + ico('pin', 18, T.acc1) + '<b style="font-size:14.5px">' + esc(g.k) + (i ? ' (ต่อ)' : '') + '</b><span style="font-size:11.5px;color:' + T.acc1 + ';font-weight:600">' + esc(D.period) + '</span>' +
          '<span style="margin-left:auto;font-size:11.5px;color:' + T.soft2 + '">เฉลี่ย ' + fmt(s.avg, 1) + '% · ผ่าน ' + s.ok + '/' + s.n + ' · จัดรับ ' + fmt(s.send, 1) + ' ตัน</span></div>';
        out.push(page(band + table(L_COLS, rows.map(function (r) { return listRow(r, n++); }), i === ch.length - 1 ? listTotal(g.rows, 'รวมลานนี้') : null, rh), 'รายงานแยกตามลาน · ' + note));
      });
    });
    return out;
  }

  /* ───────── Excel ───────── */
  var LIBS = { xlsx: 'https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js',
    h2c: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', pdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js' }, LOADED = {};
  function load(k) {
    return LOADED[k] || (LOADED[k] = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = LIBS[k]; s.onload = ok;
      s.onerror = function () { delete LOADED[k]; s.remove(); no(new Error('โหลดตัวสร้างไฟล์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่')); }; document.head.appendChild(s);
    }));
  }
  var Z1 = '#,##0.0', Z0 = '#,##0', ZP = '0.0"%"', ZD = '[$-107041E]d mmm yyyy';   // ZD = วันที่จริง แสดง พ.ศ. (เรียง/กรองได้)
  function serial(d) { return Math.round((Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 864e5); }
  function sheet(X, sh, D) {
    var n = sh.cols.length, hex = function (c) { return c.replace('#', '').toUpperCase(); }, line = { style: 'thin', color: { rgb: T.ln } }, bd = { top: line, bottom: line, left: line, right: line };
    var F = function (o) { return Object.assign({ name: 'Tahoma', sz: 10, color: { rgb: '152019' } }, o || {}); }, fillOf = function (c) { return { patternType: 'solid', fgColor: { rgb: hex(c) } }; };
    var med = { style: 'medium', color: { rgb: hex(T.acc) } };
    var ST = { title: { font: F({ sz: 16, bold: true, color: { rgb: 'FFFFFF' } }), fill: fillOf(T.ink), alignment: { vertical: 'center' } }, sub: { font: F({ color: { rgb: hex(T.soft2) } }), fill: fillOf(T.mid), alignment: { vertical: 'center' } }, bar: { fill: fillOf(T.acc) },
      kl: { font: F({ sz: 9, color: { rgb: '44524A' } }), fill: fillOf(T.alt), border: bd, alignment: { horizontal: 'center', vertical: 'center', wrapText: true } }, kv: { font: F({ sz: 14, bold: true, color: { rgb: hex(T.ink) } }), fill: fillOf(T.alt), border: bd, alignment: { horizontal: 'center', vertical: 'center' } },
      th: { font: F({ bold: true, color: { rgb: 'FFFFFF' } }), fill: fillOf(T.mid), border: bd, alignment: { horizontal: 'center', vertical: 'center', wrapText: true } }, tot: { font: F({ bold: true, color: { rgb: hex(T.ink) } }), fill: fillOf(T.totBg), border: { top: med, bottom: med, left: line, right: line } } };
    var cell = function (v, s, z) { var num = typeof v === 'number', c = { v: v == null ? '' : v, t: num ? 'n' : 's', s: s }; if (num) c.z = z || Z0; return c; };
    var row = function (s, v) { var a = []; for (var i = 0; i < n; i++) a.push(cell(i ? '' : v, s)); return a; };
    var aoa = [row(ST.title, sh.title), row(ST.sub, T.org + ' · ' + T.app + ' · ช่วงข้อมูล ' + D.period + (sh.sub ? ' · ' + sh.sub : '') + ' · สร้างเมื่อ ' + made()), row(ST.bar, ''), []], hs = [{ hpt: 32 }, { hpt: 20 }, { hpt: 4 }, { hpt: 8 }];
    if (sh.kpis) { aoa.push(sh.kpis.map(function (k) { return cell(k[0], ST.kl); }), sh.kpis.map(function (k) { return cell(k[1], ST.kv, k[2]); }), []); hs.push({ hpt: 28 }, { hpt: 26 }, { hpt: 8 }); }
    var hr = aoa.length; aoa.push(sh.cols.map(function (c) { return cell(c.h, ST.th); })); hs.push({ hpt: 24 });
    sh.rows.forEach(function (r, i) {
      aoa.push(r.map(function (v, ci) {
        var c = sh.cols[ci], s = { font: F(), border: bd, alignment: { vertical: 'center', horizontal: c.a || (typeof v === 'number' ? 'right' : 'left') } }; if (i % 2) s.fill = fillOf(T.alt);
        if (c.st) { var k = v === 'ผ่าน' ? OK : BAD; s.font = F({ bold: true, color: { rgb: hex(k[0]) } }); s.fill = fillOf(k[1]); }
        return cell(v, s, c.z);
      }));
    });
    if (sh.total) aoa.push(sh.total.map(function (v, ci) { return cell(v, Object.assign({}, ST.tot, { alignment: { vertical: 'center', horizontal: sh.cols[ci].a || (typeof v === 'number' ? 'right' : 'left') } }), sh.cols[ci].z); }));
    (sh.notes || []).forEach(function (t, i) { if (!i) aoa.push([]); aoa.push([cell(t, { font: F({ sz: 9, color: { rgb: '5D6B62' } }) })]); });
    var ws = {}; aoa.forEach(function (rw, r) { rw.forEach(function (c, ci) { ws[X.utils.encode_cell({ r: r, c: ci })] = c; }); });
    ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: aoa.length - 1, c: n - 1 } });
    ws['!cols'] = sh.cols.map(function (c) { return { wch: c.x || 14 }; }); ws['!rows'] = hs;
    ws['!merges'] = [0, 1, 2].map(function (r) { return { s: { r: r, c: 0 }, e: { r: r, c: n - 1 } }; });
    if (sh.rows.length) ws['!autofilter'] = { ref: X.utils.encode_range({ s: { r: hr, c: 0 }, e: { r: hr + sh.rows.length, c: n - 1 } }) };
    return ws;
  }
  var LX = [{ h: 'ลำดับ', x: 16, a: 'center' }, { h: 'วันที่', x: 18, a: 'center', z: ZD }, { h: 'ลาน', x: 32 }, { h: 'รับซื้อ (ตัน)', x: 18, z: Z1 }, { h: 'จัดรับ (ตัน)', x: 18, z: Z1 }, { h: 'ค้างลาน (ตัน)', x: 14, z: Z1 }, { h: '%จัดรับจริง', x: 13, z: ZP }, { h: '%คิดโบนัส', x: 13, z: ZP }, { h: 'เกณฑ์ที่ใช้', x: 25 }, { h: 'ผล', x: 12, a: 'center', st: 1 }];
  function lxRows(rows) { return rows.map(function (r, i) { return [i + 1, serial(r.date), r.ramp, r1(r.buy), r1(r.send), r1(r.stock), r1(r.raw), r1(r.score), r.why, r.ok ? 'ผ่าน' : 'ไม่ผ่าน']; }); }
  function lxTotal(rows, lab) { var s = sums(rows); return [lab, '', s.n + ' รายการ', r1(s.buy), r1(s.send), '', '', r1(s.avg), 'เฉลี่ย', 'ผ่าน ' + s.ok]; }
  function kx(D) {
    var b = D.base; return [[D.multi ? 'โบนัสรวม ' + D.months.length + ' รอบ (บาท)' : 'โบนัส (บาท)', D.bonus, Z0], ['จัดรถรับเฉลี่ย', r1(b.pickPct), ZP], ['วัน-ลาน ผ่านเกณฑ์', b.pass + ' / ' + b.total], ['จัดรถรับแล้ว (ตัน)', r1(b.sendSum), Z1], ['ไม่ผ่านเกณฑ์ (รายการ)', b.total - b.pass, Z0]];
  }
  function sheets(D) {
    var NT = ['ค้างลานไม่ถึง ' + LEFTOVER_OK + ' ตัน นับเป็นอย่างน้อย ' + TARGET + '% และผ่านอัตโนมัติ', NOTE + ' · ' + TARGET + '% ขึ้นไปได้เต็ม ' + fmt(BONUS_MAX) + ' บาท ต่ำกว่านั้นลดตามสัดส่วนลงถึง ' + fmt(BONUS_MIN) + ' บาท'];
    if (D.open) NT.push('รอบเดือนปัจจุบันยังไม่ปิด ข้อมูลถึง ' + dTh(D.last));
    var full = { name: 'รายวัน-รายลาน', title: 'รายงานรายวัน-รายลาน', sub: D.filt && 'แสดง ' + D.filt, kpis: kx(D), cols: LX, rows: lxRows(D.list), total: lxTotal(D.list, 'รวม'), notes: D.filt ? ['การ์ดด้านบนคิดจากทุกลานในช่วงนี้ ส่วนตารางแสดงเฉพาะ ' + D.filt].concat(NT) : NT };
    if (S.type === 'list') return [full];
    var fail = D.base.total - D.base.pass;
    if (S.type === 'ramp') {
      var used = {};
      return groups(D).map(function (g) {
        var nm = g.k.replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 28), k = nm, i = 2; while (used[k]) k = nm + ' ' + i++; used[k] = 1;
        return { name: k, title: g.k, sub: D.filt && 'แสดง ' + D.filt, cols: LX, rows: lxRows(g.rows), total: lxTotal(g.rows, 'รวมลานนี้'), notes: NT };
      });
    }
    var out = [{ name: 'สรุปรายรอบ', title: 'รายงานโบนัสหัวหน้าคนขับ', kpis: kx(D), notes: NT,
      cols: [{ h: S.mode === 'range' ? 'ช่วงที่เลือก' : 'รอบเดือน', x: 30 }, { h: '%จัดรับเฉลี่ย', x: 18, z: ZP }, { h: 'ผ่าน (รายการ)', x: 20 }, { h: 'ทั้งหมด (รายการ)', x: 20 }, { h: 'อัตราผ่าน', x: 22, z: ZP }, { h: 'จัดรับ (ตัน)', x: 16, z: Z1 }, { h: 'โบนัส (บาท)', x: 16 }],
      rows: S.mode === 'range' ? [[D.period, r1(D.base.pickPct), D.base.pass, D.base.total, r1(D.base.passRate), r1(D.base.sendSum), D.bonus]]
        : D.months.map(function (m) { return [mTh(m.key) + (m.open ? ' (ยังไม่ปิดรอบ)' : ''), r1(m.pickPct), m.pass, m.total, r1(m.passRate), r1(m.sendSum), m.bonus]; }),
      total: D.multi ? ['รวม ' + D.months.length + ' รอบ', r1(D.base.pickPct), D.base.pass, D.base.total, r1(D.base.passRate), r1(D.base.sendSum), D.bonus] : null },
    { name: 'สรุปรายลาน', title: 'สรุปผลงานรายลาน', cols: [{ h: 'ลาน', x: 32 }, { h: 'รับซื้อ (ตัน)', x: 16, z: Z1 }, { h: 'จัดรับ (ตัน)', x: 16, z: Z1 }, { h: '%จัดรับเฉลี่ย', x: 15, z: ZP }, { h: 'ผ่าน (รายการ)', x: 15 }, { h: 'ทั้งหมด (รายการ)', x: 17 }, { h: 'อัตราผ่าน', x: 13, z: ZP }, { h: 'ไม่ผ่าน (รายการ)', x: 17 }],
      rows: D.ramps.map(function (r) { return [r.key, r1(r.buySum), r1(r.sendSum), r1(r.pickPct), r.pass, r.total, r1(r.passRate), r.total - r.pass]; }),
      total: ['รวม ' + D.ramps.length + ' ลาน', r1(D.ramps.reduce(function (s, r) { return s + r.buySum; }, 0)), r1(D.base.sendSum), r1(D.base.pickPct), D.base.pass, D.base.total, r1(D.base.passRate), fail] }];
    delete full.kpis; return out.concat(full);
  }

  /* ───────── สร้างไฟล์ ───────── */
  function save(blob, name) {
    if (window.__brSave) { window.__brSave(blob, name); return; }   // ใช้ตอนทดสอบ
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }
  function toast(t) {
    var d = document.createElement('div'); d.setAttribute('role', 'status'); d.className = 'brtoast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500);
  }
  async function render(pages, kind, name) {
    await load('h2c'); if (kind === 'pdf') await load('pdf');
    var host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-13000px;top:0;width:' + W + 'px;z-index:-1';
    host.innerHTML = pages.map(function (h, i) { return h.replace('{{P}}', i + 1).replace('{{N}}', pages.length); }).join(''); document.body.appendChild(host);
    try {
      if (document.fonts) { try { await Promise.all(['400', '600', '700'].map(function (w) { return document.fonts.load(w + " 14px 'Noto Sans Thai'", 'กขฟ'); }).concat(document.fonts.load("700 20px 'Space Grotesk'"))); } catch (e) {} await document.fonts.ready; }
      var els = [].slice.call(host.children), gap = 20, sc = Math.min(els.length > 12 ? 1.6 : 2, kind === 'jpg' ? 32000 / (els.length * (H + gap)) : 2), pdf, out, g, y = 0;
      if (kind === 'pdf') pdf = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape', compress: true });
      for (var i = 0; i < els.length; i++) {
        var cv = await window.html2canvas(els[i], { scale: sc, backgroundColor: '#ffffff', useCORS: true, logging: false });
        if (pdf) { if (i) pdf.addPage('a4', 'landscape'); pdf.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 841.89, 595.28); }
        else {
          if (!out) { out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height * els.length + gap * (els.length - 1); g = out.getContext('2d'); g.fillStyle = '#c9d3cc'; g.fillRect(0, 0, out.width, out.height); }
          g.drawImage(cv, 0, y); y += cv.height + gap;
        }
      }
      /* octet-stream: เบราว์เซอร์ในแอป LINE จะไม่พยายามเปิด PDF แทนดาวน์โหลด */
      if (pdf) save(new Blob([pdf.output('arraybuffer')], { type: 'application/octet-stream' }), name + '.pdf');
      else save(await new Promise(function (ok, no) { out.toBlob(function (b) { b ? ok(b) : no(new Error('รูปใหญ่เกินไป เลือกช่วงให้สั้นลงหรือใช้ PDF')); }, 'image/jpeg', 0.92); }), name + '.jpg');
    } finally { host.remove(); }
  }
  var TYPES = [{ k: 'sum', ic: 'trophy', c: '#a17c12', t: 'สรุปโบนัส', d: 'ยอดโบนัส กราฟ ผลงานรายลาน และวิธีคิด', f: 'สรุป' },
    { k: 'list', ic: 'list', c: '#2d6a4f', t: 'รายวัน-รายลาน', d: 'ทุกวันทุกลานเรียงต่อกัน พร้อมเกณฑ์ที่ใช้', f: 'รายวัน' },
    { k: 'ramp', ic: 'pin', c: '#1e5f8c', t: 'แยกตามลาน', d: 'ลานละหน้า มียอดรวมแต่ละลาน (Excel แยกชีต)', f: 'แยกลาน' }];
  var BUSY = false;
  async function go(kind) {
    if (BUSY) return; BUSY = true; draw(kind);
    try {
      var D = build(), n = new Date(), ty = TYPES.filter(function (x) { return x.k === S.type; })[0];
      var name = ['รายงานโบนัสหัวหน้าคนขับ', ty.f, D.period, S.type === 'sum' ? '' : D.filt].filter(Boolean).join('_').replace(/[\\\/:*?"<>|·]/g, '').replace(/[\s,]+/g, '').slice(0, 100) + '_' + n.getFullYear() + p2(n.getMonth() + 1) + p2(n.getDate());
      if (kind === 'xlsx') {
        var sh = sheets(D); await load('xlsx'); var X = window.XLSX, wb = X.utils.book_new(); sh.forEach(function (s) { X.utils.book_append_sheet(wb, sheet(X, s, D), s.name); });
        save(new Blob([X.write(wb, { bookType: 'xlsx', type: 'array', compression: true })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name + '.xlsx');
      } else await render({ sum: sumPages, list: listPages, ramp: rampPages }[S.type](D), kind, name);
      BUSY = false; close(); toast('ออกรายงานแล้ว: ' + name + '.' + kind);
    } catch (e) { BUSY = false; draw(); ssbAlert({ icon: '⚠️', title: 'สร้างรายงานไม่สำเร็จ', msg: String((e && e.message) || e) }); }
  }

  /* ───────── popup ───────── */
  var CSS = '.brmask{position:fixed;inset:0;z-index:60;background:rgba(10,20,15,.5);display:flex;align-items:center;justify-content:center;padding:12px}' +
    '.brsheet{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:18px;width:100%;max-width:520px;max-height:94vh;overflow:auto;scrollbar-width:thin;scrollbar-color:var(--faint) transparent;padding:18px;box-shadow:0 20px 50px -12px rgba(0,0,0,.4);font-size:13px}' +
    '.brhd{display:flex;align-items:center;gap:11px}.brhd>span{flex:none;width:42px;height:42px;border-radius:12px;background:linear-gradient(140deg,#f2d98b,#c9a227);display:flex;align-items:center;justify-content:center}.brhd div{flex:1;min-width:0;font-size:12.5px;color:var(--muted);line-height:1.5}.brhd b{display:block;font-size:16.5px;color:var(--ink)}.brhd em{font-style:normal;font-weight:700;color:var(--ink)}' +
    '.brx{align-self:flex-start;border:0;background:none;color:var(--muted);font-size:19px;width:36px;height:36px;margin:-6px -6px 0 0;border-radius:10px;cursor:pointer}' +
    '.brst{font-size:12.5px;font-weight:700;color:var(--ink);margin:16px 0 8px}.brrow{display:flex;align-items:flex-start;gap:8px;margin-bottom:8px}.brrow>span{flex:none;width:52px;padding-top:6px;font-size:12px;color:var(--muted)}.brrow>div{flex:1;min-width:0;display:flex;gap:6px;flex-wrap:wrap}' +
    '.brc{font:inherit;font-size:12.5px;font-weight:500;line-height:1.4;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer;white-space:nowrap}.brc[aria-pressed=true]{font-weight:700;color:#fff;background:#2d6a4f;border-color:#2d6a4f}.brc:disabled{opacity:.4;cursor:default}' +
    '.brc i{display:inline-block;width:13px;height:13px;border-radius:50%;vertical-align:-2px;margin-right:6px;box-shadow:0 0 0 1.5px #fff}.brc small{font-size:11px;opacity:.75;margin-left:4px}' +
    '.brdt{font:inherit;font-size:13px;color:var(--ink);background:var(--sunken);border:1px solid var(--line);border-radius:10px;padding:6px 9px;flex:1;min-width:130px}' +
    '.brty{display:flex;align-items:center;gap:11px;width:100%;text-align:left;font:inherit;color:var(--ink);background:var(--card);border:1.5px solid var(--line);border-radius:14px;padding:9px 12px;margin-bottom:7px;cursor:pointer}.brty>span:first-child{flex:none;width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:var(--c)}.brty>span:nth-child(2){flex:1;min-width:0;font-size:12px;color:var(--muted);line-height:1.5}.brty b{display:block;font-size:14px;color:var(--ink)}' +
    '.brty>i{flex:none;width:18px;height:18px;border-radius:50%;border:2px solid var(--faint)}.brty[aria-checked=true]{border-color:var(--c);background:var(--sunken)}.brty[aria-checked=true]>i{border:5.5px solid var(--c)}' +
    '.brsum{margin-top:12px;padding:9px 12px;border-radius:12px;background:var(--gold-soft);border:1px solid var(--gold-line);font-size:12.5px;line-height:1.6}.brff{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}' +
    '.brf{font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:14px;padding:11px 6px;cursor:pointer;font-size:11.5px;line-height:1.5}.brf span{display:flex;width:38px;height:38px;margin:0 auto 5px;border-radius:11px;align-items:center;justify-content:center;font-size:11.5px;font-weight:800;color:#fff;background:var(--c)}.brf b{display:block;font-size:13.5px}.brf small{font-size:11.5px;color:var(--muted)}.brf:disabled{opacity:.45;cursor:default}.brf.busy{opacity:1;border-color:var(--c)}' +
    '.brsheet button:focus-visible,.brdt:focus-visible{outline:2px solid #c9a227;outline-offset:2px}@media(hover:hover){.brc:not(:disabled):hover,.brty:hover,.brf:not(:disabled):hover{border-color:#2d6a4f}}' +
    '.brtoast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:70;max-width:calc(100vw - 32px);background:#1b4332;color:#fff;font-size:13px;font-weight:600;padding:10px 16px;border-radius:12px;box-shadow:0 10px 26px rgba(0,0,0,.3);overflow-wrap:anywhere}' +
    '@media(max-width:480px){.brsheet{padding:15px}.brrow{display:block}.brrow>span{display:block;width:auto;padding:0 0 5px}}';
  var box = null, opener = null;
  function close() { if (!box || BUSY) return; box.remove(); box = null; document.removeEventListener('keydown', onKey); if (opener && opener.focus) opener.focus(); }
  function onKey(e) { if (e.key === 'Escape' && !document.querySelector('.ssbui.on')) close(); }
  function chip(act, val, lab, on, dis) { return '<button type="button" class="brc" data-a="' + act + '" data-v="' + esc(val) + '" aria-pressed="' + !!on + '"' + (dis ? ' disabled' : '') + '>' + lab + '</button>'; }
  function draw(busyKind) {
    var top = box.firstChild ? box.firstChild.scrollTop : 0, D = build(), ms = monthList(), sum = S.type === 'sum', act = document.activeElement, keep = act && box.contains(act) ? [act.getAttribute('data-a'), act.getAttribute('data-v')] : null;
    var cnt = function (f) { return D.base.rows.filter(f).length; }, inR = function (r) { return !S.ramps.length || S.ramps.indexOf(r.ramp) >= 0; }, inS = function (r) { return !S.res || (S.res === 'ok') === r.ok; };
    var names = {}; ALL_RECORDS.forEach(function (r) { names[r.ramp] = 1; });
    var same = S.mode === 'month' && S.months.length === 1 && S.months[0] === nowYm() && (sum || !D.filt), n = sum ? D.base.total : D.list.length;
    var fmtBtn = function (k, c, a, t, d) { var b = busyKind === k; return '<button type="button" class="brf' + (b ? ' busy' : '') + '" data-a="file" data-v="' + k + '" style="--c:' + c + '"' + (!n || busyKind ? ' disabled' : '') + '><span>' + a + '</span><b>' + (b ? 'กำลังสร้าง…' : t) + '</b><small>' + d + '</small></button>'; };
    box.innerHTML = '<div class="brsheet" role="dialog" aria-modal="true" aria-label="ออกรายงานโบนัส"><div class="brhd"><span>' + ico('trophy', 25, '#0f2a1f') + '</span><div><b>ออกรายงานโบนัส</b><em>' + esc(D.period) + '</em>' + (same ? ' · ตรงกับหน้าจอ' : '') + '</div><button type="button" class="brx" data-a="close" aria-label="ปิด">✕</button></div>' +
      '<div class="brst">1 · เลือกข้อมูล</div>' +
      '<div class="brrow"><span>เดือน</span><div>' + chip('mon', '', 'ทุกเดือน', S.mode === 'month' && !S.months.length) + ms.map(function (m) { return chip('mon', m, mTh(m), S.mode === 'month' && S.months.indexOf(m) >= 0); }).join('') + chip('range', '1', 'กำหนดวันเอง', S.mode === 'range') + '</div></div>' +
      (S.mode === 'range' ? '<div class="brrow"><span>วันที่</span><div><input type="date" class="brdt" data-d="from" aria-label="ตั้งแต่วันที่" value="' + S.from + '"><input type="date" class="brdt" data-d="to" aria-label="ถึงวันที่" value="' + S.to + '"></div></div>' : '') +
      (sum ? '' : '<div class="brrow"><span>ลาน</span><div>' + chip('ramp', '', 'ทุกลาน', !S.ramps.length) + Object.keys(names).sort(function (a, b) { return a.localeCompare(b, 'th'); }).map(function (k) { var c = cnt(function (r) { return r.ramp === k && inS(r); }), on = S.ramps.indexOf(k) >= 0; return chip('ramp', k, esc(k) + '<small>' + c + '</small>', on, !c && !on); }).join('') + '</div></div>' +
        '<div class="brrow"><span>ผล</span><div>' + [['', 'ทั้งหมด', cnt(inR)], ['ok', 'ผ่าน', cnt(function (r) { return r.ok && inR(r); })], ['bad', 'ไม่ผ่าน', cnt(function (r) { return !r.ok && inR(r); })]].map(function (x) { return chip('res', x[0], x[1] + '<small>' + x[2] + '</small>', S.res === x[0], !x[2] && S.res !== x[0]); }).join('') + '</div></div>') +
      '<div class="brst">2 · เลือกรายงาน</div><div role="radiogroup" aria-label="ชนิดรายงาน">' + TYPES.map(function (t) { return '<button type="button" class="brty" role="radio" data-a="type" data-v="' + t.k + '" aria-checked="' + (S.type === t.k) + '" style="--c:' + t.c + '"><span>' + ico(t.ic, 20, '#fff') + '</span><span><b>' + t.t + '</b>' + t.d + '</span><i></i></button>'; }).join('') + '</div>' +
      '<div class="brst">3 · จัดหน้ารายงาน</div><div class="brrow"><span>ธีมสี</span><div>' + Object.keys(PAL).map(function (k) { return chip('theme', k, '<i style="background:linear-gradient(135deg,' + PAL[k].mainLight + ',' + PAL[k].ink + ')"></i>' + PAL[k].name, THEME === k); }).join('') + '</div></div>' +
      (sum ? '' : '<div class="brrow"><span>เรียงตาม</span><div>' + [['old', 'วันที่ เก่า→ใหม่'], ['new', 'วันที่ ใหม่→เก่า'], ['low', '%คิดโบนัส ต่ำ→สูง']].map(function (x) { return chip('sort', x[0], x[1], S.sort === x[0]); }).join('') + '</div></div>') +
      '<div class="brsum" aria-live="polite">' + (n ? '<b>' + n + ' รายการ</b> · ผ่าน ' + (sum ? D.base.pass : sums(D.list).ok) + ' · โบนัส' + (D.multi ? 'รวม ' + D.months.length + ' รอบ' : '') + ' <b>' + fmt(D.bonus) + ' บาท</b>' + (!sum && D.filt ? '<br>โบนัสคิดจากทุกลานในช่วงนี้ ไม่ใช่เฉพาะที่กรอง' : '') + (S.mode === 'range' ? '<br>คิดจากค่าเฉลี่ยของวันที่เลือก ไม่ใช่ยอดปิดรอบเดือน' : '') + (!sum && n > 300 ? '<br>ข้อมูลเยอะ แนะนำ PDF หรือ Excel เพราะรูป JPEG จะยาวและตัวเล็ก' : '') : 'ไม่มีข้อมูลตามที่เลือก ลองเปลี่ยนเดือน ลาน หรือผล') + '</div>' +
      '<div class="brst">4 · เลือกรูปแบบไฟล์</div><div class="brff">' + fmtBtn('xlsx', '#1d6f42', 'XLS', 'Excel', 'กรองและเรียงต่อได้') + fmtBtn('pdf', '#b3261e', 'PDF', 'PDF', 'A4 พร้อมพิมพ์') + fmtBtn('jpg', '#1e5f8c', 'JPG', 'JPEG', 'ภาพเดียว ส่งไลน์') + '</div></div>';
    box.firstChild.scrollTop = top;
    if (keep) [].some.call(box.querySelectorAll('[data-a]'), function (b) { if (b.getAttribute('data-a') === keep[0] && b.getAttribute('data-v') === keep[1]) { b.focus({ preventScroll: true }); return true; } });
  }
  function onClick(e) {
    var b = e.target.closest('[data-a]'); if (!b || b.disabled || BUSY) return; var a = b.getAttribute('data-a'), v = b.getAttribute('data-v') || '';
    var tog = function (arr, x, all) { var i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); else arr.push(x); arr.sort(); return arr.length === all ? [] : arr; };
    if (a === 'close') return close();
    if (a === 'file') return void go(v);
    if (a === 'mon') { if (S.mode === 'range') { S.mode = 'month'; S.months = v ? [v] : []; } else S.months = v ? tog(S.months, v, monthList().length) : []; }
    if (a === 'range') S.mode = 'range';
    if (a === 'ramp') S.ramps = v ? tog(S.ramps, v, -1) : [];
    if (a === 'res') S.res = v; if (a === 'type') S.type = v; if (a === 'sort') S.sort = v; if (a === 'theme') setTheme(v);
    draw();
  }
  window.openReport = function () {
    if (!ALL_RECORDS.length) { ssbAlert({ icon: '📭', title: 'ยังไม่มีข้อมูลให้ออกรายงาน', msg: 'ลองโหลดหน้าใหม่อีกครั้ง' }); return; }
    if (!document.getElementById('brcss')) { var st = document.createElement('style'); st.id = 'brcss'; st.textContent = CSS; document.head.appendChild(st); }
    opener = document.activeElement; S = fresh(); BUSY = false;
    if (box) box.remove(); box = document.createElement('div'); box.className = 'brmask'; document.body.appendChild(box);
    box.addEventListener('click', onClick); box.addEventListener('change', function (e) { var k = e.target.getAttribute('data-d'); if (k) { S[k] = e.target.value; draw(); } });
    document.addEventListener('keydown', onKey); draw(); box.querySelector('.brx').focus();
  };
  window.__br = { state: function () { return S; }, build: function () { return build(); }, pages: function () { var D = build(); return { sum: sumPages, list: listPages, ramp: rampPages }[S.type](D); }, go: go, draw: draw, themes: Object.keys(PAL), setTheme: setTheme };   // สำหรับทดสอบ
})();
