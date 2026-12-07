'use strict';
/* ============================================================
   Mission Comeback — SSC 2027 routine tracker
   Single-file app. SEED is generated from the official v3.2 PDF.
   ============================================================ */

const APP = {
  key: 'mission-comeback-state-v1',
  themeKey: 'mission-comeback-theme',
  file: 'mission-progress.json',
  version: '1.0',
  title: 'Mission Comeback',
  subtitle: 'SSC ২০২৭ • ৫৩ দিনের রুটিন • v' + (typeof SEED !== 'undefined' ? SEED.version.replace(/^v/, '') : '3.2'),
};
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const BN_MONTHS = ['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
const BN_DAYS = ['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার'];
const DAY_MS = 86400000;
const STAGES = [['read','বই পড়া'],['basic','Basic'],['cq','CQ'],['mcq','MCQ'],['sq','SQ']];
const STAGE_KEYS = STAGES.map(x => x[0]);
const KIND_LABEL = {main:'MAIN', english:'EXTRA', bgs:'EXTRA', islam:'EXTRA', appendix:'EXTRA', revision:'রিভিশন'};
const NOTE_TYPES = ['ভুল','সূত্র','গুরুত্বপূর্ণ','প্রশ্ন'];

const COLORS = {
  'Bangla 1st':'#e5484d', 'Bangla 2nd':'#f76b15', 'English':'#3e63dd',
  'English 1st':'#2563eb', 'English 2nd':'#6e56cf', 'Math':'#12a594',
  'H.math':'#0b8f7f', 'Physics':'#7c5cff', 'Chemistry':'#d6409f',
  'Biology':'#30a46c', 'ICT':'#0ea5e9', 'BGS':'#d9a300', 'ধর্ম (ইসলাম)':'#8e4ec6',
  'Revision':'#6b7280', 'অন্যান্য':'#8a93a6'
};
const SUBJECT_ORDER = ['Bangla 1st','Bangla 2nd','English','English 1st','English 2nd','Math','H.math','Physics','Chemistry','Biology','ICT','BGS','ধর্ম (ইসলাম)','Revision'];

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const bn = v => String(v).replace(/\d/g, d => BN_DIGITS[d]);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const isoOf = d => d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate());
const parseISO = iso => { const [y,m,d] = String(iso).split('-').map(Number); return new Date(y, (m||1)-1, d||1); };
const todayISO = () => isoOf(new Date());
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate()+n); return isoOf(d); };
const daysBetween = (a,b) => Math.round((parseISO(b) - parseISO(a)) / DAY_MS);
const clamp = (n,a,b) => Math.min(b, Math.max(a, n));
const fmtDate = iso => { const d = parseISO(iso); return BN_DAYS[d.getDay()] + ', ' + bn(d.getDate()) + ' ' + BN_MONTHS[d.getMonth()] + ' ' + bn(d.getFullYear()); };
const fmtShort = iso => { const d = parseISO(iso); return bn(d.getDate()) + ' ' + BN_MONTHS[d.getMonth()].slice(0,3); };
const fmtClock = () => { const d = new Date(); return bn(pad(d.getHours())) + ':' + bn(pad(d.getMinutes())); };
const fmtTime = ts => { if(!ts) return '—'; const d = new Date(ts); return bn(pad(d.getHours())) + ':' + bn(pad(d.getMinutes())); };
const hms = sec => { sec = Math.max(0, Math.floor(sec||0)); return bn(pad(Math.floor(sec/3600))) + ':' + bn(pad(Math.floor(sec%3600/60))) + ':' + bn(pad(sec%60)); };
const mmss = sec => { sec = Math.max(0, Math.floor(sec||0)); return bn(pad(Math.floor(sec/60))) + ':' + bn(pad(sec%60)); };
const colorOf = s => COLORS[s] || '#' + (Math.abs(Array.from(String(s)).reduce((a,c)=>a*31+c.charCodeAt(0),7)) % 0xbbbbbb + 0x333333).toString(16).padStart(6,'0').slice(-6);
const uniq = a => Array.from(new Set(a));

/* ---------- routine model ---------- */
const TOTAL_DAYS = SEED.totalDays;
const ROWS = [];
const ROUTINE = SEED.days.map(day => {
  const rows = day.r.map((r, i) => {
    const row = {day:day.d, idx:i, rowKey:'d'+day.d+'i'+i, s:r[0], c:r[1], k:r[2], key:r[3]};
    ROWS.push(row);
    return row;
  });
  return {d:day.d, rv:!!day.rv, ax:!!day.ax, rows};
});
const ROW_BY_KEY = {};
ROWS.forEach(r => { ROW_BY_KEY[r.rowKey] = r; });
const ALL_KEYS = Object.keys(SEED.items);

function baseMeta(key){
  return SEED.items[key] || {s:'অন্যান্য', l:key};
}
function metaOf(key){
  const b = baseMeta(key);
  const e = state.edits[key] || {};
  return {s:e.s || b.s, l:e.l || b.l, base:b};
}
function rowMeta(row){
  const m = metaOf(row.key);
  const re = state.rowEdits[row.rowKey] || {};
  return {s:re.s || m.s, l:re.l || m.l};
}
function itemOf(key){
  if (!state.items[key]) state.items[key] = {st:blankStages(), t:0};
  if (!state.items[key].st) state.items[key].st = blankStages();
  return state.items[key];
}
function blankStages(){ const o = {}; STAGE_KEYS.forEach(k => o[k] = false); return o; }
function stageOn(key,k){ return !!(state.items[key] && state.items[key].st && state.items[key].st[k]); }
function doneStages(key){ const it = state.items[key]; if(!it || !it.st) return 0; return STAGE_KEYS.reduce((a,k)=>a+(it.st[k]?1:0),0); }
function isComplete(key){ return doneStages(key) === STAGE_KEYS.length; }
function statusOf(key){
  const st = (state.items[key] && state.items[key].st) || {};
  const n = STAGE_KEYS.reduce((a,k)=>a+(st[k]?1:0),0);
  if (n === STAGE_KEYS.length) return {key:'done', label:'শেষ', cls:'done', icon:'✅'};
  if (st.mcq && st.sq) return {key:'mcqs', label:'MCQ+SQ হয়েছে', cls:'mcq', icon:'◉'};
  if (st.mcq) return {key:'mcq', label:'MCQ হয়েছে', cls:'mcq', icon:'◉'};
  if (st.sq) return {key:'sq', label:'SQ হয়েছে', cls:'sq', icon:'◉'};
  if (st.cq) return {key:'cq', label:'CQ হয়েছে', cls:'cq', icon:'◉'};
  if (st.basic) return {key:'basic', label:'Basic হয়েছে', cls:'basic', icon:'◉'};
  if (st.read) return {key:'read', label:'বই পড়া হয়েছে', cls:'read', icon:'◔'};
  return {key:'none', label:'হয়নি', cls:'', icon:'○'};
}
function allSubjects(){
  const set = new Set(SUBJECT_ORDER);
  ALL_KEYS.forEach(k => set.add(metaOf(k).s));
  ROWS.forEach(r => set.add(rowMeta(r).s));
  return Array.from(set).sort((a,b) => {
    const ia = SUBJECT_ORDER.indexOf(a), ib = SUBJECT_ORDER.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    return a.localeCompare(b, 'bn');
  });
}

/* ---------- state ---------- */
let state;
let dirHandle = null;
let folderErr = '';
const ui = {
  tab:'today', day:1, filter:'all', subjFilter:'all', open:new Set(), q:'', noteFilter:'সব',
  editing:null, modal:null,
  focusMode:'focus', focusLeft:25*60, focusRun:false, focusEnd:0, focusInt:null,
  dndLeft:25*60, dndRun:false, dndEnd:0, dndInt:null,
  runKey:null, runBase:0, runAt:0, runInt:null,
  dirty:false, saveTimer:null, folderTimer:null, clockTimer:null, lastFolderRead:''
};

function blankState(){
  return {
    v:1, start:SEED.start, items:{}, edits:{}, rowEdits:{}, notes:[],
    activity:{}, focusLog:{}, focusSessions:0,
    settings:{focus:25, short:5, long:15, theme:null, notify:false},
    savedAt:null, createdAt:Date.now()
  };
}
function normalize(s){
  const base = blankState();
  if (!s || typeof s !== 'object') s = {};
  const out = Object.assign(base, s);
  out.items = (s.items && typeof s.items === 'object') ? s.items : {};
  out.edits = s.edits || {};
  out.rowEdits = s.rowEdits || {};
  out.notes = Array.isArray(s.notes) ? s.notes : [];
  out.activity = s.activity || {};
  out.focusLog = s.focusLog || {};
  out.settings = Object.assign({focus:25, short:5, long:15, theme:null, notify:false}, s.settings || {});
  if (!out.start) out.start = SEED.start;
  ALL_KEYS.forEach(k => { if (!out.items[k]) out.items[k] = {st:blankStages(), t:0}; });
  Object.keys(out.items).forEach(k => {
    const it = out.items[k];
    if (!it || typeof it !== 'object') out.items[k] = {st:blankStages(), t:0};
    else { it.st = Object.assign(blankStages(), it.st || {}); it.t = Math.max(0, +it.t || 0); }
  });
  return out;
}
function hasProgress(s){
  if (!s) return false;
  if (s.notes && s.notes.length) return true;
  if (Object.keys(s.activity || {}).length) return true;
  return Object.keys(s.items || {}).some(k => {
    const it = s.items[k];
    return it && it.st && STAGE_KEYS.some(x => !!it.st[x]);
  });
}

/* ---------- dates / day ---------- */
function dateForDay(n){ return addDays(state.start, n-1); }
function currentDayNo(){
  const diff = daysBetween(state.start, todayISO());
  return clamp(diff + 1, 1, TOTAL_DAYS);
}
function dayObj(n){ return ROUTINE[clamp(n,1,TOTAL_DAYS)-1]; }
function dayStats(day){
  let total = day.rows.length * STAGE_KEYS.length;
  let got = 0, finished = 0;
  const subj = {};
  day.rows.forEach(row => {
    const d = doneStages(row.key);
    got += d;
    if (d === STAGE_KEYS.length) finished++;
    const m = rowMeta(row);
    if (!subj[m.s]) subj[m.s] = {rows:0, done:0, stages:0};
    subj[m.s].rows++;
    subj[m.s].stages += d;
    if (d === STAGE_KEYS.length) subj[m.s].done++;
  });
  return {total, got, finished, pct: total ? Math.round(got/total*100) : 0, subj};
}
function overall(){
  let got = 0, total = ALL_KEYS.length * STAGE_KEYS.length, finished = 0;
  ALL_KEYS.forEach(k => { const d = doneStages(k); got += d; if (d === STAGE_KEYS.length) finished++; });
  return {got, total, pct: total ? Math.round(got/total*100) : 0, finished, items:ALL_KEYS.length};
}
function subjectStats(){
  const map = {};
  ALL_KEYS.forEach(k => {
    const s = metaOf(k).s;
    if (!map[s]) map[s] = {items:0, stages:0, done:0, time:0};
    map[s].items++;
    map[s].stages += doneStages(k);
    if (isComplete(k)) map[s].done++;
    map[s].time += (itemOf(k).t || 0);
  });
  return map;
}
function totalTime(){ return ALL_KEYS.reduce((a,k)=>a + (itemOf(k).t||0), 0); }

function bumpActivity(n){
  const d = todayISO();
  state.activity[d] = Math.max(0, (state.activity[d]||0) + n);
}
function streak(){
  let d = todayISO(), n = 0;
  if (!(state.activity[d] > 0)) d = addDays(d, -1);
  while (state.activity[d] > 0){ n++; d = addDays(d, -1); }
  return n;
}
function todayTouched(){
  const t = todayISO();
  return ALL_KEYS.filter(k => state.items[k] && state.items[k].last === t).length;
}

/* ---------- save / folder ---------- */
function setDirty(){
  ui.dirty = true;
  renderSaveStatus();
  clearTimeout(ui.saveTimer);
  ui.saveTimer = setTimeout(saveLocal, 320);
  clearTimeout(ui.folderTimer);
  ui.folderTimer = setTimeout(autoFolderSave, 1800);
}
function saveLocal(){
  state.savedAt = Date.now();
  try { localStorage.setItem(APP.key, JSON.stringify(state)); }
  catch(e){ folderErr = 'ব্রাউজার স্টোরেজ ভরে গেছে'; }
  ui.dirty = false;
  renderSaveStatus();
}
function saveSoon(){ setDirty(); }
async function autoFolderSave(){
  if (!dirHandle) return;
  try {
    const p = await permissionOf(dirHandle);
    if (p !== 'granted') { folderErr = 'ফোল্ডারে লেখার অনুমতি দরকার'; renderSaveStatus(); return; }
    await writeFolder();
    folderErr = '';
    renderSaveStatus();
  } catch(e){
    folderErr = 'ফোল্ডার: ' + (e.message || 'লেখা যায়নি');
    renderSaveStatus();
  }
}
async function saveAll(){
  clearTimeout(ui.saveTimer); clearTimeout(ui.folderTimer);
  saveLocal();
  if (!dirHandle){ toast('সেভ হয়েছে — ব্রাউজারে ✓'); return; }
  try {
    let p = await permissionOf(dirHandle);
    if (p !== 'granted') p = await dirHandle.requestPermission({mode:'readwrite'});
    if (p !== 'granted') throw new Error('অনুমতি দেওয়া হয়নি');
    await writeFolder();
    folderErr = '';
    renderSaveStatus();
    toast('সেভ হয়েছে — ব্রাউজার + 📁 ' + dirHandle.name);
  } catch(e){
    folderErr = e.message || 'ফোল্ডারে লেখা যায়নি';
    renderSaveStatus();
    toast('ব্রাউজারে সেভ হয়েছে, ফোল্ডারে নয়: ' + folderErr);
  }
}
function pack(){
  return {app:'mission-comeback', version:1, savedAt:state.savedAt, state};
}
async function writeFolder(){
  const fh = await dirHandle.getFileHandle(APP.file, {create:true});
  const w = await fh.createWritable();
  await w.write(JSON.stringify(pack(), null, 1));
  await w.close();
}
async function readFolder(){
  const fh = await dirHandle.getFileHandle(APP.file);
  const f = await fh.getFile();
  const obj = JSON.parse(await f.text());
  return normalize(obj.state || obj);
}
function permissionOf(h){
  if (!h || typeof h.queryPermission !== 'function') return Promise.resolve('granted');
  return h.queryPermission({mode:'readwrite'});
}
async function pickFolder(){
  if (!window.showDirectoryPicker){ toast('এই ব্রাউজারে ফোল্ডার সাপোর্ট নেই — Export/Import ব্যবহার করো'); return; }
  try {
    const h = await window.showDirectoryPicker({id:'mission-comeback', mode:'readwrite'});
    dirHandle = h;
    folderErr = '';
    try { await idbSet('dir', h); } catch(e){}
    try {
      const old = await readFolder();
      if (hasProgress(old) && (old.savedAt||0) > (state.savedAt||0)){
        if (confirm('এই ফোল্ডারে নতুন অগ্রগতি আছে (' + fmtTime(old.savedAt) + ')। সেটা লোড করবে?')) state = old;
      }
    } catch(e){}
    await saveAll();
    render();
  } catch(e){
    if (e && e.name !== 'AbortError') toast('ফোল্ডার যুক্ত হয়নি: ' + e.message);
  }
}
async function restoreFolder(){
  try { dirHandle = await idbGet('dir'); } catch(e){ dirHandle = null; }
  if (!dirHandle) return;
  try {
    const p = await permissionOf(dirHandle);
    if (p !== 'granted') return;
    const old = await readFolder();
    if (!hasProgress(state) || (old.savedAt||0) > (state.savedAt||0) + 1500){
      if (!hasProgress(state) || confirm('📁 "' + dirHandle.name + '" ফোল্ডারে নতুন সেভ আছে। লোড করবে?')) {
        state = old;
        toast('ফোল্ডার থেকে অগ্রগতি লোড হয়েছে');
      }
    }
  } catch(e){ /* file not there yet */ }
}

/* tiny IndexedDB for the directory handle */
function idbOpen(){
  return new Promise((res, rej) => {
    const r = indexedDB.open('mission-comeback-db', 1);
    r.onupgradeneeded = () => { try { r.result.createObjectStore('kv'); } catch(e){} };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbGet(k){
  const db = await idbOpen();
  return new Promise((res, rej) => {
    const q = db.transaction('kv').objectStore('kv').get(k);
    q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
  });
}
async function idbSet(k,v){
  const db = await idbOpen();
  return new Promise((res, rej) => {
    const t = db.transaction('kv','readwrite');
    t.objectStore('kv').put(v,k);
    t.oncomplete = () => res(); t.onerror = () => rej(t.error);
  });
}

/* ---------- theme / toast ---------- */
function applyTheme(t){
  if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  try { localStorage.setItem(APP.themeKey, t || ''); } catch(e){}
  state.settings.theme = t || null;
}
function toggleTheme(){
  const cur = document.documentElement.dataset.theme;
  const isDark = cur ? cur === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(isDark ? 'light' : 'dark');
  saveSoon(); render();
}
let toastT;
function toast(msg){
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), 2800);
}

/* ---------- stage actions ---------- */
function touchItem(key){
  const it = itemOf(key);
  it.last = todayISO();
  if (isComplete(key)) it.doneAt = todayISO(); else delete it.doneAt;
}
function toggleStage(key, k){
  const it = itemOf(key);
  it.st[k] = !it.st[k];
  if (it.st[k]){ bumpActivity(1); it.last = todayISO(); }
  if (isComplete(key)) it.doneAt = todayISO(); else delete it.doneAt;
  saveSoon(); render();
}
function markAll(key, on){
  const it = itemOf(key);
  let changed = 0;
  STAGE_KEYS.forEach(k => { if (!!it.st[k] !== on){ it.st[k] = on; changed++; } });
  if (on){ bumpActivity(changed); it.last = todayISO(); it.doneAt = todayISO(); }
  else delete it.doneAt;
  saveSoon(); render();
}
function markDayAll(day, on){
  let changed = 0;
  day.rows.forEach(row => {
    const it = itemOf(row.key);
    STAGE_KEYS.forEach(k => { if (!!it.st[k] !== on){ it.st[k] = on; changed++; } });
    if (on){ it.last = todayISO(); it.doneAt = todayISO(); } else delete it.doneAt;
  });
  if (on) bumpActivity(changed);
  saveSoon(); render();
  toast(on ? 'দিনের সব টপিক শেষ ✓' : 'দিনের টিক মুছে ফেলা হয়েছে');
}

/* ---------- task timer ---------- */
function stopTaskTimer(){
  if (!ui.runKey) return;
  const it = itemOf(ui.runKey);
  it.t = ui.runBase + Math.floor((Date.now() - ui.runAt)/1000);
  ui.runKey = null;
  clearInterval(ui.runInt); ui.runInt = null;
  saveSoon();
}
function startTaskTimer(key){
  if (ui.runKey === key){ stopTaskTimer(); render(); return; }
  stopTaskTimer();
  ui.runKey = key;
  ui.runBase = itemOf(key).t || 0;
  ui.runAt = Date.now();
  clearInterval(ui.runInt);
  ui.runInt = setInterval(() => {
    if (!ui.runKey) return;
    const t = ui.runBase + Math.floor((Date.now() - ui.runAt)/1000);
    $$('[data-time="' + ui.runKey + '"]').forEach(el => el.textContent = '⏱ ' + hms(t));
  }, 1000);
  render();
}
function flushTaskTimer(){
  if (!ui.runKey) return;
  const it = itemOf(ui.runKey);
  it.t = ui.runBase + Math.floor((Date.now() - ui.runAt)/1000);
  ui.dirty = true;
  renderSaveStatus();
}
function toggleTaskTimer(key){
  if (ui.runKey === key) stopTaskTimer(); else startTaskTimer(key);
  render();
}

/* ---------- focus / DND ---------- */
function focusModeSecs(){
  const s = state.settings;
  return (ui.focusMode === 'focus' ? s.focus : ui.focusMode === 'short' ? s.short : s.long) * 60;
}
function focusStart(){
  if (ui.focusRun) return;
  if (ui.focusLeft <= 0) ui.focusLeft = focusModeSecs();
  ui.focusRun = true;
  ui.focusEnd = Date.now() + ui.focusLeft*1000;
  clearInterval(ui.focusInt);
  ui.focusInt = setInterval(focusTick, 400);
  renderFocusClock();
  render();
}
function focusPause(){
  if (!ui.focusRun) return;
  ui.focusLeft = Math.max(0, Math.ceil((ui.focusEnd - Date.now())/1000));
  ui.focusRun = false;
  clearInterval(ui.focusInt); ui.focusInt = null;
  render();
}
function focusReset(){
  ui.focusRun = false; clearInterval(ui.focusInt); ui.focusInt = null;
  ui.focusLeft = focusModeSecs();
  render();
}
function focusTick(){
  const left = Math.max(0, Math.ceil((ui.focusEnd - Date.now())/1000));
  ui.focusLeft = left;
  renderFocusClock();
  if (left <= 0) focusComplete();
}
function focusComplete(){
  ui.focusRun = false; clearInterval(ui.focusInt); ui.focusInt = null;
  if (ui.focusMode === 'focus'){
    const d = todayISO();
    state.focusLog[d] = (state.focusLog[d]||0) + state.settings.focus;
    state.focusSessions = (state.focusSessions||0) + 1;
    saveSoon();
    notify('ফোকাস শেষ — এখন বিরতি নাও ☕');
    ui.focusMode = state.focusSessions % 4 === 0 ? 'long' : 'short';
  } else {
    notify('বিরতি শেষ — আবার ফোকাস শুরু করো');
    ui.focusMode = 'focus';
  }
  ui.focusLeft = focusModeSecs();
  chime();
  render();
}
function renderFocusClock(){
  const el = $('#clockBig'); if (el) el.textContent = mmss(ui.focusLeft);
  const b = $('#focusToggle'); if (b) b.textContent = ui.focusRun ? '⏸ থামাও' : '▶ শুরু করো';
}
function notify(msg){
  toast(msg);
  try {
    if ('Notification' in window && Notification.permission === 'granted') new Notification(APP.title, {body:msg});
  } catch(e){}
}
function chime(){
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = new AC(); const t = c.currentTime;
    [660,880,990].forEach((f,i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, t+i*0.18);
      g.gain.exponentialRampToValueAtTime(0.18, t+i*0.18+0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t+i*0.18+0.16);
      o.connect(g); g.connect(c.destination); o.start(t+i*0.18); o.stop(t+i*0.18+0.2);
    });
    setTimeout(() => { try{ c.close(); }catch(e){} }, 1200);
  } catch(e){}
}
function openDnd(){
  stopTaskTimer();
  if (ui.dndLeft <= 0) ui.dndLeft = state.settings.focus*60;
  $('#dnd').hidden = false;
  document.body.style.overflow = 'hidden';
  dndUpdate();
}
function closeDnd(){
  $('#dnd').hidden = true;
  document.body.style.overflow = '';
  ui.dndRun = false; clearInterval(ui.dndInt); ui.dndInt = null;
}
function dndToggle(){
  if (ui.dndRun){ dndPause(); return; }
  ui.dndRun = true;
  ui.dndEnd = Date.now() + ui.dndLeft*1000;
  clearInterval(ui.dndInt);
  ui.dndInt = setInterval(dndTick, 400);
  dndUpdate();
}
function dndPause(){
  ui.dndLeft = Math.max(0, Math.ceil((ui.dndEnd - Date.now())/1000));
  ui.dndRun = false; clearInterval(ui.dndInt); ui.dndInt = null;
  dndUpdate();
}
function dndReset(){
  ui.dndRun = false; clearInterval(ui.dndInt); ui.dndInt = null;
  ui.dndLeft = state.settings.focus*60;
  dndUpdate();
}
function dndTick(){
  ui.dndLeft = Math.max(0, Math.ceil((ui.dndEnd - Date.now())/1000));
  dndUpdate();
  if (ui.dndLeft <= 0){
    ui.dndRun = false; clearInterval(ui.dndInt); ui.dndInt = null;
    const d = todayISO();
    state.focusLog[d] = (state.focusLog[d]||0) + state.settings.focus;
    state.focusSessions = (state.focusSessions||0) + 1;
    saveSoon(); chime(); notify('ফোকাস শেষ!');
    ui.dndLeft = state.settings.focus*60;
    dndUpdate();
  }
}
function dndUpdate(){
  const el = $('#dndClock'); if (el) el.textContent = mmss(ui.dndLeft);
  const now = $('#dndNow'); if (now) now.textContent = fmtClock() + ' • ' + fmtDate(todayISO());
  const b = $('#dndToggle'); if (b) b.textContent = ui.dndRun ? '⏸ থামাও' : '▶ শুরু করো';
}

/* ---------- render: chrome ---------- */
function renderSaveStatus(){
  const el = $('#saveStatus'); if (!el) return;
  const folder = dirHandle ? ' • 📁 ' + esc(dirHandle.name) : '';
  let html;
  if (ui.dirty) html = '<span class="dot"></span> সেভ হচ্ছে…';
  else if (state.savedAt) html = '<span class="dot"></span> <b>সেভ হয়েছে</b> ' + fmtTime(state.savedAt) + folder;
  else html = '<span class="dot"></span> স্বয়ংক্রিয় সেভ চালু — প্রথম টিক দিলেই সেভ হবে';
  if (folderErr) html += ' • <span class="warnTxt">' + esc(folderErr) + '</span>';
  if (!window.showDirectoryPicker) html += ' • <span class="muted">ফোল্ডার নেই; Export/Import ব্যবহার করো</span>';
  el.innerHTML = html;
  el.classList.toggle('saved', !ui.dirty && !!state.savedAt);
  const fb = $('#folderBtn');
  if (fb){
    fb.hidden = !window.showDirectoryPicker;
    fb.textContent = dirHandle ? '📁 ' + dirHandle.name : '📁 ফোল্ডার';
  }
}
function renderChrome(){
  $('#pillDay').textContent = 'Day ' + bn(ui.day) + ' / ' + bn(TOTAL_DAYS);
  $('#subtitle').textContent = APP.subtitle;
  $$('#tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === ui.tab));
  renderSaveStatus();
  const today = currentDayNo();
  const day = dayObj(ui.day);
  document.title = 'Day ' + bn(ui.day) + ' • ' + APP.title;
}
function render(){ renderChrome(); $('#view').innerHTML = views[ui.tab] ? views[ui.tab]() : ''; }

/* ---------- render: today ---------- */
function heroHTML(day){
  const s = dayStats(day);
  const date = dateForDay(day.d);
  const isToday = day.d === currentDayNo();
  const tags = [];
  tags.push('<span class="htag">' + (isToday ? 'আজকের রুটিন' : 'রুটিন দিন') + '</span>');
  if (day.rv) tags.push('<span class="htag rev">🔁 রিভিশন</span>');
  if (day.ax) tags.push('<span class="htag">➕ অতিরিক্ত দিন</span>');
  const mainN = day.rows.filter(r => r.k === 'main').length;
  const extraN = day.rows.length - mainN;
  tags.push('<span class="htag">MAIN ' + bn(mainN) + ' + EXTRA ' + bn(extraN) + ' = ' + bn(day.rows.length) + '</span>');
  return '<section class="hero">' +
    '<div>' +
      '<div class="kicker">📍 ' + (isToday ? 'আজকের রুটিন' : 'রুটিনের দিন') + ' • ' + bn(Math.max(0, daysBetween(todayISO(), dateForDay(TOTAL_DAYS)))) + ' দিন বাকি</div>' +
      '<div class="dayno">Day ' + bn(day.d) + ' <small>/ ' + bn(TOTAL_DAYS) + '</small></div>' +
      '<div class="date">' + fmtDate(date) + '</div>' +
      '<div class="tagrow">' + tags.join('') + '</div>' +
      '<div class="navb">' +
        '<button class="btn" data-act="prev" ' + (day.d<=1?'disabled':'') + '>← আগের</button>' +
        '<button class="btn" data-act="next" ' + (day.d>=TOTAL_DAYS?'disabled':'') + '>পরের →</button>' +
        (isToday ? '' : '<button class="btn" data-act="today">আজকে ফিরো</button>') +
        '<button class="btn" data-act="routine">সব দিন</button>' +
      '</div>' +
      '<div class="motiv">মনে খারাপ? শুধু একটা টপিক শেষ করো — বাকিটা নিজেই এগিয়ে যাবে।</div>' +
    '</div>' +
    '<div class="ring" style="--p:' + s.pct + '"><div><b>' + bn(s.got) + '/' + bn(s.total) + '</b><span>' + bn(s.pct) + '% এই দিন</span></div></div>' +
  '</section>';
}
function subjectStrip(day, stats){
  const list = Object.keys(stats.subj).sort((a,b) => {
    const ia = SUBJECT_ORDER.indexOf(a), ib = SUBJECT_ORDER.indexOf(b);
    return (ia===-1?999:ia) - (ib===-1?999:ib);
  });
  let html = '<div class="strip">';
  html += '<button class="schip ' + (ui.filter==='all'?'on':'') + '" data-filter="all">' +
    '<span class="srow"><span class="sdot" style="background:var(--accent)"></span>সব বিষয়</span>' +
    '<span class="scount">' + bn(stats.finished) + '/' + bn(day.rows.length) + ' শেষ</span>' +
    '<span class="sbar"><i style="width:' + stats.pct + '%;background:var(--accent)"></i></span></button>';
  list.forEach(s => {
    const x = stats.subj[s];
    const pct = x.rows ? Math.round(x.done/x.rows*100) : 0;
    const c = colorOf(s);
    html += '<button class="schip ' + (ui.filter===s?'on':'') + '" data-filter="' + esc(s) + '">' +
      '<span class="srow"><span class="sdot" style="background:' + c + '"></span>' + esc(s) + '</span>' +
      '<span class="scount">' + bn(x.done) + '/' + bn(x.rows) + ' শেষ</span>' +
      '<span class="sbar"><i style="width:' + pct + '%;background:' + c + '"></i></span></button>';
  });
  html += '</div>';
  return html;
}
function taskHTML(row){
  const m = rowMeta(row);
  const it = itemOf(row.key);
  const st = statusOf(row.key);
  const n = doneStages(row.key);
  const running = ui.runKey === row.key;
  return '<article class="task ' + (isComplete(row.key)?'doneCard':'') + '" style="--c:' + colorOf(m.s) + '">' +
    '<div class="thead">' +
      '<span class="badge" style="background:' + colorOf(m.s) + '">' + esc(m.s) + '</span>' +
      '<span class="kindtag ' + (row.k==='revision'?'rev':'') + '">' + (KIND_LABEL[row.k]||row.k) + '</span>' +
      '<span class="status ' + st.cls + '">' + esc(st.label) + '</span>' +
    '</div>' +
    '<h4>' + esc(m.l) + '</h4>' +
    '<div class="stages">' + STAGES.map(([k,label]) =>
      '<button class="stage ' + (it.st[k]?'on':'') + '" data-stage="' + k + '" data-key="' + esc(row.key) + '">' +
        '<span class="box">' + (it.st[k]?'✓':'') + '</span>' + label + '</button>'
    ).join('') + '</div>' +
    '<div class="taskfoot">' +
      '<button class="tbtn time ' + (running?'run':'') + '" data-act="taskTimer" data-key="' + esc(row.key) + '" title="স্টাডি টাইমার">⏱ <span data-time="' + esc(row.key) + '">' + hms(it.t) + '</span></button>' +
      '<span class="miniCount">' + bn(n) + '/' + bn(STAGE_KEYS.length) + ' ধাপ</span>' +
      '<span class="spacer"></span>' +
      '<button class="tbtn" data-act="markAll" data-key="' + esc(row.key) + '" title="সব ধাপ টিক">✓ সব</button>' +
      '<button class="tbtn" data-act="clearAll" data-key="' + esc(row.key) + '" title="সব টিক মুছো">↺</button>' +
      '<button class="tbtn" data-act="edit" data-key="' + esc(row.key) + '" data-row="' + esc(row.rowKey) + '" title="বিষয় / টপিক বদলাও">✏️ সম্পাদনা</button>' +
    '</div>' +
  '</article>';
}
function renderToday(){
  const day = dayObj(ui.day);
  const stats = dayStats(day);
  const isToday = day.d === currentDayNo();
  const tiles = '<div class="tiles">' +
    '<div class="tile"><span>আজ ছোঁয়া টপিক</span><b>' + bn(todayTouched()) + '</b></div>' +
    '<div class="tile"><span>এই দিনের অগ্রগতি</span><b>' + bn(stats.pct) + '%</b></div>' +
    '<div class="tile"><span>স্ট্রিক</span><b>' + bn(streak()) + ' দিন</b></div>' +
    '<div class="tile"><span>আজ ফোকাস</span><b>' + bn(state.focusLog[todayISO()]||0) + ' মিনিট</b></div>' +
  '</div>';
  let content = '';
  const filtered = ui.filter === 'all' ? day.rows : day.rows.filter(r => rowMeta(r).s === ui.filter);
  const groups = [
    {k:'main', title:'MAIN', hint:'ভিত্তি — ৩টি'},
    {k:'extra', title:'EXTRA', hint:'BGS + English'},
    {k:'revision', title:'রিভিশন', hint:'পুনরাবৃত্তি'}
  ];
  groups.forEach(g => {
    let rows;
    if (g.k === 'main') rows = filtered.filter(r => r.k === 'main');
    else if (g.k === 'revision') rows = filtered.filter(r => r.k === 'revision');
    else rows = filtered.filter(r => r.k !== 'main' && r.k !== 'revision');
    if (!rows.length) return;
    const done = rows.filter(r => isComplete(r.key)).length;
    content += '<div class="sectionTitle">' + g.title + ' <span class="n">' + bn(done) + '/' + bn(rows.length) + ' শেষ</span>' +
      '<span class="muted small" style="font-weight:400">' + g.hint + '</span></div>' +
      rows.map(taskHTML).join('');
  });
  if (!filtered.length) content = '<div class="empty">এই বিষয়ে এই দিনে কোনো টপিক নেই।</div>';
  const toolbar = '<div class="spread" style="margin-top:10px">' +
    '<button class="btn small" data-act="dayAll" data-on="1">✓ দিনের সব শেষ</button>' +
    '<button class="btn small ghost" data-act="dayAll" data-on="0">↺ দিনের সব টিক মুছো</button>' +
    '<button class="btn small ghost" data-act="routine">🗓️ পুরো রুটিন</button>' +
  '</div>';
  return heroHTML(day) + tiles + subjectStrip(day, stats) + content + toolbar;
}

/* ---------- render: routine ---------- */
function renderRoutine(){
  const today = currentDayNo();
  const cards = ROUTINE.map(day => {
    const s = dayStats(day);
    let cls = 'dcard';
    if (s.pct === 100) cls += ' good';
    else if (s.got > 0) cls += ' partial';
    if (day.d === today) cls += ' today';
    if (day.rv) cls += ' rev';
    const date = dateForDay(day.d);
    return '<button class="' + cls + '" data-act="goday" data-d="' + day.d + '">' +
      '<span class="dn">Day ' + bn(day.d) + '</span>' +
      '<span class="dd">' + fmtShort(date) + '</span>' +
      (day.ax ? '<span class="axb">অতিরিক্ত</span>' : '') +
      '<span class="dp">' + bn(s.finished) + '/' + bn(day.rows.length) + ' শেষ • ' + bn(s.pct) + '%</span>' +
      '<span class="dbar"><i style="width:' + s.pct + '%"></i></span>' +
    '</button>';
  }).join('');
  return '<section class="card">' +
    '<div class="spread"><div><h3>🗓️ ৫৩ দিনের রুটিন</h3>' +
    '<p class="muted" style="margin-top:2px">শুরু ' + fmtDate(state.start) + ' • মূল ৪৫ দিন শেষ ' + fmtDate(dateForDay(45)) + ' • অতিরিক্ত ' + fmtDate(dateForDay(46)) + ' → ' + fmtDate(dateForDay(TOTAL_DAYS)) + '</p></div>' +
    '<button class="btn primary small" data-act="today">আজকের দিনে যাও</button></div>' +
    '<div class="legend mt8"><span><i style="background:var(--card)"></i>হয়নি</span><span><i style="background:var(--warn-soft)"></i>চলছে</span><span><i style="background:var(--ok-soft)"></i>শেষ</span><span><i style="border:2px solid var(--accent);background:transparent"></i>আজ</span><span><b style="color:var(--accent)">R</b> রিভিশন</span></div>' +
    '<div class="grid">' + cards + '</div>' +
  '</section>' +
  '<section class="card mt12"><div class="spread"><div><h3>📌 এই রুটিন কীভাবে চলে</h3>' +
    '<p class="muted" style="margin-top:4px">প্রতিদিন MAIN ৩টি + EXTRA ২টি (ধর্মের দিনে ৬টি)। প্রতিটি টপিকে ৫টি ধাপ: বই পড়া → Basic → CQ → MCQ → SQ। সব ধাপ টিক দিলে টপিক “শেষ”।</p></div>' +
    '<a class="btn small" href="routine.pdf" target="_blank" rel="noopener">📄 মূল PDF</a></div></section>';
}

/* ---------- render: subjects ---------- */
function itemRowHTML(key){
  const m = metaOf(key);
  const it = itemOf(key);
  const st = statusOf(key);
  return '<div class="chrow">' +
    '<div class="chtop"><div class="chname"><span>' + esc(m.l) + '</span></div>' +
      '<span class="status ' + st.cls + '">' + esc(st.label) + '</span></div>' +
    '<div class="stages">' + STAGES.map(([k,label]) =>
      '<button class="stage ' + (it.st[k]?'on':'') + '" data-stage="' + k + '" data-key="' + esc(key) + '">' +
      '<span class="box">' + (it.st[k]?'✓':'') + '</span>' + label + '</button>').join('') + '</div>' +
    '<div class="taskfoot">' +
      '<button class="tbtn time ' + (ui.runKey===key?'run':'') + '" data-act="taskTimer" data-key="' + esc(key) + '">⏱ <span data-time="' + esc(key) + '">' + hms(it.t) + '</span></button>' +
      '<span class="spacer"></span>' +
      '<button class="tbtn" data-act="edit" data-key="' + esc(key) + '">✏️ বিষয়/টপিক</button>' +
    '</div>' +
  '</div>';
}
function subjectsListHTML(){
  const q = ui.q.trim().toLowerCase();
  const map = {};
  ALL_KEYS.forEach(k => {
    const m = metaOf(k);
    if (q && !m.l.toLowerCase().includes(q) && !m.s.toLowerCase().includes(q)) return;
    if (ui.subjFilter === 'done' && !isComplete(k)) return;
    if (ui.subjFilter === 'progress' && (isComplete(k) || doneStages(k) === 0)) return;
    if (ui.subjFilter === 'none' && doneStages(k) > 0) return;
    if (!map[m.s]) map[m.s] = [];
    map[m.s].push(k);
  });
  const subs = Object.keys(map).sort((a,b) => {
    const ia = SUBJECT_ORDER.indexOf(a), ib = SUBJECT_ORDER.indexOf(b);
    return (ia===-1?999:ia) - (ib===-1?999:ib);
  });
  if (!subs.length) return '<div class="empty">কিছু পাওয়া যায়নি।</div>';
  return subs.map(s => {
    const keys = map[s];
    const got = keys.reduce((a,k)=>a+doneStages(k),0);
    const total = keys.length * STAGE_KEYS.length;
    const pct = total ? Math.round(got/total*100) : 0;
    const isOpen = !!q || ui.open.has(s);
    const c = colorOf(s);
    return '<section>' +
      '<button class="subjHead" data-act="toggleSubj" data-s="' + esc(s) + '">' +
        '<span class="badge" style="background:' + c + '">' + esc(s) + '</span>' +
        '<span class="sp"><span class="bar"><i style="width:' + pct + '%;background:' + c + '"></i></span></span>' +
        '<span class="cnt">' + bn(pct) + '% • ' + bn(keys.length) + ' টপিক</span>' +
        '<span class="chev">' + (isOpen?'▾':'▸') + '</span>' +
      '</button>' +
      (isOpen ? '<div style="margin-top:4px">' + keys.map(itemRowHTML).join('') + '</div>' : '') +
    '</section>';
  }).join('');
}
function renderSubjects(){
  return '<section class="card">' +
    '<div class="spread"><h3>📚 সব বিষয় ও টপিক</h3>' +
    '<span class="muted small">' + bn(ALL_KEYS.length) + ' টপিক • ' + bn(overall().pct) + '% সম্পূর্ণ</span></div>' +
    '<div class="toolbar mt8">' +
      '<input class="search" id="q" type="search" placeholder="🔎 টপিক বা বিষয় খুঁজো…" value="' + esc(ui.q) + '">' +
      '<button class="btn small ghost" data-act="openAll">সব খোলা</button>' +
      '<button class="btn small ghost" data-act="closeAll">সব বন্ধ</button>' +
    '</div>' +
    '<div class="chips" style="margin-top:2px">' +
      [['all','সব'],['none','হয়নি'],['progress','চলছে'],['done','শেষ']].map(([k,l]) =>
        '<button class="chip ' + (ui.subjFilter===k?'on':'') + '" data-sfilter="' + k + '">' + l + '</button>').join('') +
    '</div>' +
    '<p class="hint">✏️ চাপলে বিষয় বা টপিকের নাম বদলানো যাবে — সব দিনে বা শুধু একটি দিনে। টিক দিলেই অগ্রগতি সেভ হবে।</p>' +
  '</section>' +
  '<div id="subjList">' + subjectsListHTML() + '</div>';
}

/* ---------- render: focus ---------- */
function renderFocus(){
  const s = state.settings;
  const modes = [['focus','🍅 ফোকাস'],['short','☕ ছোট বিরতি'],['long','🌿 লম্বা বিরতি']];
  const todayMins = state.focusLog[todayISO()] || 0;
  const subjTimes = Object.entries(subjectStats()).filter(([,x]) => x.time > 0)
    .sort((a,b) => b[1].time - a[1].time).slice(0,6);
  return '<section class="card">' +
    '<div class="modes">' + modes.map(([m,l]) =>
      '<button class="mode ' + (ui.focusMode===m?'on':'') + '" data-act="focusMode" data-m="' + m + '">' + l + '</button>').join('') + '</div>' +
    '<div class="clockBig" id="clockBig">' + mmss(ui.focusLeft) + '</div>' +
    '<div class="clockSub">' + (ui.focusRun ? 'চলছে… ফোন দূরে রাখো' : 'শুরু করলে টাইমার চলবে') + '</div>' +
    '<div class="btns center">' +
      '<button class="btn primary" id="focusToggle" data-act="focusToggle">' + (ui.focusRun?'⏸ থামাও':'▶ শুরু করো') + '</button>' +
      '<button class="btn" data-act="focusReset">↺ রিসেট</button>' +
      '<button class="btn" data-act="dnd">🔕 Do Not Disturb</button>' +
    '</div>' +
    '<p class="muted" style="text-align:center;margin-top:10px">আজ ফোকাস: ' + bn(todayMins) + ' মিনিট • মোট সেশন: ' + bn(state.focusSessions||0) + '</p>' +
  '</section>' +
  '<section class="card mt12"><h3>⚙️ টাইমার সেটিং</h3>' +
    '<div class="formrow">' +
      '<label class="field">ফোকাস (মিনিট)<input type="number" id="setFocus" min="1" max="180" value="' + s.focus + '"></label>' +
      '<label class="field">ছোট বিরতি<input type="number" id="setShort" min="1" max="60" value="' + s.short + '"></label>' +
      '<label class="field">লম্বা বিরতি<input type="number" id="setLong" min="1" max="90" value="' + s.long + '"></label>' +
    '</div>' +
    '<div class="btns mt8"><button class="btn primary" data-act="focusSettings">✓ সেট করো</button>' +
    '<button class="btn" data-act="notify">🔔 নোটিফিকেশন চালু</button></div>' +
  '</section>' +
  '<section class="card mt12"><div class="spread"><h3>⏱ বিষয়ভিত্তিক মোট সময়</h3><span class="muted small">' + hms(totalTime()) + ' মোট</span></div>' +
    (subjTimes.length ? subjTimes.map(([name,x]) =>
      '<div class="subjProg"><div class="top"><b>' + esc(name) + '</b><span>' + hms(x.time) + '</span></div>' +
      '<div class="bar"><i style="width:' + Math.min(100, x.time/Math.max(1,totalTime())*100) + '%;background:' + colorOf(name) + '"></i></div></div>'
    ).join('') : '<p class="muted mt8">এখনো টাইমার চালাওনি। প্রতিটি টপিক কার্ডের ⏱ বাটনে চাপ দিয়ে সময় গোনা শুরু করো।</p>') +
  '</section>' +
  '<section class="card mt12"><h3>🔕 Do Not Disturb</h3><p class="muted mt8">পুরো স্ক্রিনে শুধু টাইমার — নোটিফিকেশন, টাস্ক, কিছু দেখাবে না। Start চাপলেই কাউন্টডাউন শুরু।</p>' +
  '<button class="btn primary mt8" data-act="dnd">DND চালু করো</button></section>';
}

/* ---------- render: stats ---------- */
function renderStats(){
  const o = overall();
  const subs = subjectStats();
  const counts = {done:0,mcqs:0,mcq:0,sq:0,cq:0,basic:0,read:0,none:0};
  ALL_KEYS.forEach(k => counts[statusOf(k).key]++);
  const labels = [['done','✅ শেষ'],['mcqs','MCQ+SQ'],['mcq','MCQ'],['sq','SQ'],['cq','CQ'],['basic','Basic'],['read','বই পড়া'],['none','হয়নি']];
  const tiles = '<div class="tiles">' +
    '<div class="tile"><span>মোট অগ্রগতি</span><b>' + bn(o.pct) + '%</b></div>' +
    '<div class="tile"><span>শেষ টপিক</span><b>' + bn(o.finished) + '/' + bn(o.items) + '</b></div>' +
    '<div class="tile"><span>স্ট্রিক</span><b>' + bn(streak()) + ' দিন</b></div>' +
    '<div class="tile"><span>মোট স্টাডি টাইম</span><b style="font-size:17px">' + hms(totalTime()) + '</b></div>' +
  '</div>';
  const countTiles = '<div class="tiles" style="grid-template-columns:repeat(4,1fr)">' +
    labels.map(([k,l]) => '<div class="tile"><span>' + l + '</span><b style="font-size:17px">' + bn(counts[k]) + '</b></div>').join('') +
  '</div>';
  const subjBars = Object.keys(subs).sort((a,b) => {
    const ia = SUBJECT_ORDER.indexOf(a), ib = SUBJECT_ORDER.indexOf(b);
    return (ia===-1?999:ia) - (ib===-1?999:ib);
  }).map(name => {
    const x = subs[name], pct = x.items ? Math.round(x.stages/(x.items*STAGE_KEYS.length)*100) : 0;
    return '<div class="subjProg"><div class="top"><b>' + esc(name) + '</b><span>' + bn(x.done) + '/' + bn(x.items) + ' শেষ • ' + bn(pct) + '%</span></div>' +
      '<div class="bar"><i style="width:' + pct + '%;background:' + colorOf(name) + '"></i></div></div>';
  }).join('');
  const heat = ROUTINE.map(day => {
    const s = dayStats(day);
    const p = s.pct;
    const bg = p === 0 ? 'var(--line2)' : 'color-mix(in srgb, var(--ok) ' + Math.max(18, p) + '%, var(--card2))';
    return '<div title="Day ' + bn(day.d) + ' • ' + bn(p) + '%" style="height:22px;border-radius:4px;background:' + bg + ';border:1px solid var(--line);' + (day.d===currentDayNo()?'outline:2px solid var(--accent);outline-offset:1px':'') + '"></div>';
  }).join('');
  return tiles + '<section class="card mt12"><h3>টপিকের অবস্থা</h3>' + countTiles + '</section>' +
    '<section class="card mt12"><h3>বিষয়ভিত্তিক অগ্রগতি</h3>' + subjBars + '</section>' +
    '<section class="card mt12"><h3>দিনভিত্তিক অগ্রগতি</h3><p class="muted small">প্রতিটি ঘর একদিন — সবুজ যত গাঢ়, তত শেষ।</p>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(18px,1fr));gap:3px;margin-top:8px">' + heat + '</div></section>';
}

/* ---------- render: notes ---------- */
function renderNotes(){
  const subs = ['সাধারণ'].concat(allSubjects());
  const items = state.notes.slice().reverse().filter(n => ui.noteFilter === 'সব' || n.type === ui.noteFilter);
  return '<section class="card">' +
    '<h3>📝 ভুল ও সূত্রের খাতা</h3>' +
    '<p class="hint">পরীক্ষার আগে শুধু এই নোটগুলো পড়বে — যেখানে ভুল করেছ, সূত্র ভুলে গেছ, সেখানে লিখে রাখো।</p>' +
    '<div class="formrow">' +
      '<label class="field">ধরন<select id="nType">' + NOTE_TYPES.map(t => '<option>' + esc(t) + '</option>').join('') + '</select></label>' +
      '<label class="field">বিষয়<select id="nSubj">' + subs.map(s => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('') + '</select></label>' +
    '</div>' +
    '<label class="field mt8">নোট<textarea id="nText" placeholder="যেমন: v = u + at — এখানে a ঋণাত্মক হলে মন্দন…"></textarea></label>' +
    '<div class="mt8"><button class="btn primary" data-act="addNote">＋ নোট যোগ করো</button></div>' +
  '</section>' +
  '<div class="chips">' + ['সব'].concat(NOTE_TYPES).map(f =>
    '<button class="chip ' + (ui.noteFilter===f?'on':'') + '" data-act="noteFilter" data-f="' + esc(f) + '">' + esc(f) + '</button>').join('') + '</div>' +
  (items.length ? items.map(n => {
    const c = n.subj && n.subj !== 'সাধারণ' ? colorOf(n.subj) : 'var(--muted)';
    return '<div class="note" style="--c:' + c + '"><div class="nhead">' +
      '<span class="status read">' + esc(n.type) + '</span>' +
      (n.subj && n.subj !== 'সাধারণ' ? '<span class="badge" style="background:' + c + '">' + esc(n.subj) + '</span>' : '') +
      '<span class="muted">' + fmtShort(n.at) + '</span>' +
      '<button class="tbtn" data-act="delNote" data-id="' + esc(n.id) + '">✕</button>' +
      '</div><p>' + esc(n.text) + '</p></div>';
  }).join('') : '<div class="empty">এই ফিল্টারে কোনো নোট নেই।</div>');
}

/* ---------- render: settings ---------- */
function renderSettings(){
  const folderTxt = dirHandle ? 'যুক্ত: ' + dirHandle.name : 'যুক্ত নয়';
  return '<section class="card"><h3>⚙️ সেটিংস</h3>' +
    '<div class="setrow"><div class="sl"><b>রুটিন শুরুর তারিখ</b><span>ডিফল্ট ৭ ডিসেম্বর ২০২৬ — বদলালে Day হিসাব বদলাবে</span></div>' +
      '<input type="date" id="startDate" value="' + esc(state.start) + '" style="background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:7px 9px"></div>' +
    '<div class="setrow"><div class="sl"><b>থিম</b><span>ডার্ক / লাইট</span></div>' +
      '<button class="btn small" data-act="theme">' + (document.documentElement.dataset.theme==='dark'?'☀️ লাইট':'🌙 ডার্ক') + '</button></div>' +
    '<div class="setrow"><div class="sl"><b>📁 ফোল্ডার সেভ</b><span>' + esc(folderTxt) + ' — Chrome/Edge ডেস্কটপে কাজ করে</span></div>' +
      '<div class="btns">' + (window.showDirectoryPicker ? '<button class="btn small primary" data-act="folder">ফোল্ডার যুক্ত করো</button>' : '<span class="muted small">এই ব্রাউজারে নেই</span>') +
      (dirHandle ? '<button class="btn small danger" data-act="removeFolder">আলাদা করো</button>' : '') + '</div></div>' +
    '<div class="setrow"><div class="sl"><b>⬇ Export</b><span>পুরো অগ্রগতি JSON ফাইলে — ব্যাকআপ বা অন্য ডিভাইসে নেওয়ার জন্য</span></div>' +
      '<button class="btn small" data-act="export">Export JSON</button></div>' +
    '<div class="setrow"><div class="sl"><b>⬆ Import</b><span>আগের JSON ব্যাকআপ ফিরিয়ে আনো</span></div>' +
      '<button class="btn small" data-act="import">Import JSON</button></div>' +
    '<div class="setrow"><div class="sl"><b>📄 CSV</b><span>Excel/Google Sheets-এ খোলার জন্য সব টপিকের অবস্থা</span></div>' +
      '<button class="btn small" data-act="csv">Export CSV</button></div>' +
  '</section>' +
  '<section class="card mt12"><h3>🧹 রিসেট</h3>' +
    '<div class="setrow"><div class="sl"><b>শুধু অগ্রগতি রিসেট</b><span>সব টিক, টাইমার, স্ট্রিক মুছে যাবে — বিষয়/টপিকের নাম থাকবে</span></div>' +
      '<button class="btn small danger" data-act="resetProgress">রিসেট</button></div>' +
    '<div class="setrow"><div class="sl"><b>বিষয়/টপিকের নাম আগের মতো</b><span>সব সম্পাদনা মুছে মূল PDF-এর নাম ফিরবে</span></div>' +
      '<button class="btn small" data-act="resetRoutine">নাম রিসেট</button></div>' +
    '<div class="setrow"><div class="sl"><b>সবকিছু রিসেট</b><span>অগ্রগতি + নোট + সম্পাদনা — সব</span></div>' +
      '<button class="btn small danger" data-act="resetAll">সব রিসেট</button></div>' +
  '</section>' +
  '<section class="card mt12"><h3>ℹ️ অ্যাপ</h3>' +
    '<p class="muted small" style="line-height:1.8">Mission Comeback • SSC ২০২৭ • রুটিন ' + esc(SEED.version) + ' • অ্যাপ v' + APP.version + '<br>' +
    'সোর্স: <a href="routine.pdf" target="_blank" rel="noopener">ssc-routine-45day-v3-2.pdf</a> (২৩ পৃষ্ঠা)<br>' +
    'সেভ: ব্রাউজারে স্বয়ংক্রিয় + চাইলে ফোল্ডারে <span class="kbd">mission-progress.json</span><br>' +
    'ফোনে ফোল্ডার সাপোর্ট নেই — Export/Import বা ফোনের ব্রাউজার স্টোরেজ ব্যবহার করো।</p>' +
  '</section>';
}

const views = {today:renderToday, routine:renderRoutine, subjects:renderSubjects, focus:renderFocus, stats:renderStats, notes:renderNotes, settings:renderSettings};

/* ---------- modal: edit subject/topic ---------- */
function openEdit(key, rowKey){
  const m = metaOf(key);
  const row = rowKey ? ROW_BY_KEY[rowKey] : null;
  const subs = allSubjects();
  if (!subs.includes(m.s)) subs.unshift(m.s);
  const hasRow = !!row;
  const re = row ? state.rowEdits[row.rowKey] : null;
  const curS = (re && re.s) || m.s;
  const curL = (re && re.l) || m.l;
  ui.modal = {type:'edit', key, rowKey};
  $('#modalRoot').innerHTML = '<div class="modalWrap" data-mact="backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="বিষয় ও টপিক সম্পাদনা">' +
    '<h3>✏️ বিষয় / টপিক বদলাও</h3>' +
    '<p class="mhint">' + (row ? 'Day ' + bn(row.day) + ' • ' + esc(KIND_LABEL[row.k]||row.k) : 'এই টপিকটি রুটিনের সব জায়গায় বদলাবে') + '</p>' +
    '<div class="field">বিষয়<select id="editSubj">' + subs.map(s => '<option value="' + esc(s) + '"' + (s===curS?' selected':'') + '>' + esc(s) + '</option>').join('') + '</select></div>' +
    '<label class="field mt8">টপিক / অধ্যায়<textarea id="editLabel">' + esc(curL) + '</textarea></label>' +
    (hasRow ? '<div class="field mt8">কোথায় বদলাবে?' +
      '<div class="seg"><label><input type="radio" name="scope" value="all" checked><span>সব দিনে</span></label>' +
      '<label><input type="radio" name="scope" value="day"><span>শুধু এই দিনে</span></label></div></div>' : '') +
    '<div class="actions">' +
      ((state.edits[key] || (hasRow && state.rowEdits[row.rowKey])) ? '<button class="btn small ghost" data-mact="reset">↺ আগের নাম</button>' : '') +
      '<button class="btn" data-mact="cancel">বাতিল</button>' +
      '<button class="btn primary" data-mact="save">💾 সেভ করো</button>' +
    '</div>' +
  '</div></div>';
  const ta = $('#editLabel'); if (ta){ setTimeout(() => { ta.focus(); }, 40); }
}
function closeModal(){ ui.modal = null; $('#modalRoot').innerHTML = ''; }
function saveEdit(){
  if (!ui.modal || ui.modal.type !== 'edit') return;
  const {key, rowKey} = ui.modal;
  const s = $('#editSubj').value;
  const l = $('#editLabel').value.trim();
  if (!l) return toast('টপিকের নাম খালি রাখা যাবে না');
  const scopeEl = document.querySelector('input[name="scope"]:checked');
  const scope = scopeEl ? scopeEl.value : 'all';
  const base = baseMeta(key);
  if (scope === 'day' && rowKey){
    state.rowEdits[rowKey] = {s, l};
  } else {
    const e = {};
    if (s !== base.s) e.s = s;
    if (l !== base.l) e.l = l;
    if (Object.keys(e).length) state.edits[key] = Object.assign(state.edits[key]||{}, e);
    else delete state.edits[key];
    ROWS.forEach(r => { if (r.key === key) delete state.rowEdits[r.rowKey]; });
  }
  closeModal();
  saveSoon(); render();
  toast('বদল সেভ হয়েছে ✓');
}
function resetEdit(){
  if (!ui.modal || ui.modal.type !== 'edit') return;
  const {key, rowKey} = ui.modal;
  if (rowKey && state.rowEdits[rowKey]) delete state.rowEdits[rowKey];
  else delete state.edits[key];
  closeModal(); saveSoon(); render(); toast('আগের নামে ফেরানো হয়েছে');
}

/* ---------- import / export ---------- */
function download(name, text, type){
  const blob = new Blob([text], {type:type||'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function exportJSON(){
  saveLocal();
  download('mission-progress-' + todayISO() + '.json', JSON.stringify(pack(), null, 2));
  toast('Export হয়েছে — JSON ফাইল ডাউনলোড হচ্ছে');
}
function exportCSV(){
  const rows = [['Day','Date','Subject','Topic','Kind','Status','Read','Basic','CQ','MCQ','SQ','Minutes']];
  ROWS.forEach(r => {
    const m = rowMeta(r), it = itemOf(r.key), st = statusOf(r.key);
    rows.push([r.day, dateForDay(r.day), m.s, m.l, KIND_LABEL[r.k]||r.k, st.label,
      it.st.read?1:0, it.st.basic?1:0, it.st.cq?1:0, it.st.mcq?1:0, it.st.sq?1:0, Math.round((it.t||0)/60)]);
  });
  const csv = '\ufeff' + rows.map(row => row.map(x => '"' + String(x).replace(/"/g,'""') + '"').join(',')).join('\r\n');
  download('mission-progress-' + todayISO() + '.csv', csv, 'text/csv;charset=utf-8');
  toast('CSV Export হয়েছে');
}
async function importFile(file){
  try {
    const obj = JSON.parse(await file.text());
    const s = normalize(obj.state || obj);
    if (!s.items || typeof s.items !== 'object') throw new Error('ফরম্যাট ঠিক নেই');
    if (!confirm('এই ফাইলের অগ্রগতি বর্তমান অগ্রগতির জায়গায় বসবে। চালিয়ে যাবে?')) return;
    state = s;
    ALL_KEYS.forEach(k => { if (!state.items[k]) state.items[k] = {st:blankStages(), t:0}; });
    ui.day = currentDayNo();
    saveLocal(); render();
    if (dirHandle) autoFolderSave();
    toast('Import হয়েছে ✓');
  } catch(e){ toast('Import হয়নি: ' + e.message); }
}
function resetProgress(){
  if (!confirm('সব টিক, টাইমার, স্ট্রিক মুছে যাবে। নিশ্চিত?')) return;
  ALL_KEYS.forEach(k => { state.items[k] = {st:blankStages(), t:0}; });
  state.activity = {}; state.focusLog = {}; state.focusSessions = 0;
  saveLocal(); render(); toast('অগ্রগতি রিসেট হয়েছে');
}
function resetRoutine(){
  if (!confirm('সব বিষয়/টপিকের সম্পাদনা মুছে মূল PDF-এর নাম ফিরবে। নিশ্চিত?')) return;
  state.edits = {}; state.rowEdits = {};
  saveLocal(); render(); toast('নাম আগের মতো হয়েছে');
}
function resetAll(){
  if (!confirm('অগ্রগতি, নোট, সম্পাদনা — সবকিছু মুছে যাবে। একদম নিশ্চিত?')) return;
  state = normalize(blankState());
  saveLocal(); render(); toast('সব রিসেট হয়েছে');
}

/* ---------- notes ---------- */
function addNote(){
  const text = $('#nText').value.trim();
  if (!text) return toast('আগে নোট লেখো');
  state.notes.push({id: Date.now().toString(36), type:$('#nType').value, subj:$('#nSubj').value, text, at:todayISO()});
  saveSoon(); render(); toast('নোট যোগ হয়েছে ✓');
}

/* ---------- settings actions ---------- */
function setFocusSettings(){
  const f = +$('#setFocus').value, sh = +$('#setShort').value, lo = +$('#setLong').value;
  if (!(f>0 && sh>0 && lo>0)) return toast('সময় ১ মিনিটের বেশি হতে হবে');
  state.settings.focus = clamp(f,1,180); state.settings.short = clamp(sh,1,60); state.settings.long = clamp(lo,1,90);
  if (!ui.focusRun){ ui.focusLeft = focusModeSecs(); }
  saveSoon(); render(); toast('টাইমার সেট হয়েছে ✓');
}
async function askNotify(){
  if (!('Notification' in window)) return toast('এই ব্রাউজারে নোটিফিকেশন নেই');
  const p = await Notification.requestPermission();
  state.settings.notify = p === 'granted';
  saveSoon();
  toast(p === 'granted' ? 'নোটিফিকেশন চালু ✓' : 'অনুমতি দেওয়া হয়নি');
}
async function removeFolder(){
  dirHandle = null; folderErr = '';
  try { await idbSet('dir', null); } catch(e){}
  render(); toast('ফোল্ডার আলাদা করা হয়েছে');
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const mbtn = e.target.closest('[data-mact]');
  if (mbtn){
    const a = mbtn.dataset.mact;
    if (a === 'backdrop' && e.target !== mbtn) return;
    if (a === 'save') saveEdit();
    else if (a === 'cancel' || a === 'backdrop') closeModal();
    else if (a === 'reset') resetEdit();
    return;
  }
  const tab = e.target.closest('[data-tab]');
  if (tab){ ui.tab = tab.dataset.tab; closeModal(); render(); window.scrollTo({top:0,behavior:'smooth'}); return; }
  const filter = e.target.closest('[data-filter]');
  if (filter && !filter.dataset.act){ ui.filter = filter.dataset.filter; render(); return; }
  const sfilter = e.target.closest('[data-sfilter]');
  if (sfilter){ ui.subjFilter = sfilter.dataset.sfilter; render(); return; }
  const stage = e.target.closest('[data-stage]');
  if (stage){ toggleStage(stage.dataset.key, stage.dataset.stage); return; }
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act;
  const key = el.dataset.key;
  switch(a){
    case 'save': saveAll(); return;
    case 'folder': pickFolder(); return;
    case 'export': exportJSON(); return;
    case 'import': { const inp = $('#fileImport'); if (inp) inp.click(); return; }
    case 'csv': exportCSV(); return;
    case 'theme': toggleTheme(); return;
    case 'dnd': openDnd(); return;
    case 'prev': stopTaskTimer(); ui.day = Math.max(1, ui.day-1); ui.filter='all'; render(); window.scrollTo({top:0,behavior:'smooth'}); return;
    case 'next': stopTaskTimer(); ui.day = Math.min(TOTAL_DAYS, ui.day+1); ui.filter='all'; render(); window.scrollTo({top:0,behavior:'smooth'}); return;
    case 'today': ui.day = currentDayNo(); ui.filter='all'; ui.tab='today'; render(); return;
    case 'routine': ui.tab='routine'; render(); return;
    case 'goday': ui.day = +el.dataset.d; ui.filter='all'; ui.tab='today'; render(); window.scrollTo({top:0,behavior:'smooth'}); return;
    case 'markAll': markAll(key, true); return;
    case 'clearAll': markAll(key, false); return;
    case 'dayAll': markDayAll(dayObj(ui.day), el.dataset.on === '1'); return;
    case 'taskTimer': toggleTaskTimer(key); return;
    case 'edit': openEdit(key, el.dataset.row || null); return;
    case 'toggleSubj': {
      const s = el.dataset.s;
      if (ui.open.has(s)) ui.open.delete(s); else ui.open.add(s);
      const list = $('#subjList'); if (list) { list.innerHTML = subjectsListHTML(); } else render();
      return;
    }
    case 'openAll': allSubjects().forEach(s => ui.open.add(s)); render(); return;
    case 'closeAll': ui.open.clear(); render(); return;
    case 'focusToggle': ui.focusRun ? focusPause() : focusStart(); return;
    case 'focusReset': focusReset(); return;
    case 'focusMode': focusPause(); ui.focusMode = el.dataset.m; ui.focusLeft = focusModeSecs(); render(); return;
    case 'focusSettings': setFocusSettings(); return;
    case 'notify': askNotify(); return;
    case 'dndStart': dndToggle(); return;
    case 'dndReset': dndReset(); return;
    case 'dndClose': closeDnd(); return;
    case 'addNote': addNote(); return;
    case 'noteFilter': ui.noteFilter = el.dataset.f; render(); return;
    case 'delNote': state.notes = state.notes.filter(n => n.id !== el.dataset.id); saveSoon(); render(); return;
    case 'resetProgress': resetProgress(); return;
    case 'resetRoutine': resetRoutine(); return;
    case 'resetAll': resetAll(); return;
    case 'removeFolder': removeFolder(); return;
    default: return;
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'q'){
    ui.q = e.target.value;
    const list = $('#subjList'); if (list) list.innerHTML = subjectsListHTML();
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'startDate'){
    const v = e.target.value;
    if (!v) return;
    if (daysBetween(v, todayISO()) < -3650) return toast('তারিখ ঠিক নেই');
    state.start = v;
    ui.day = currentDayNo();
    saveLocal(); render(); toast('রুটিন শুরুর তারিখ বদলেছে');
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape'){
    if (ui.modal) closeModal();
    else if (!$('#dnd').hidden) closeDnd();
    return;
  }
  if (e.target.matches('input,textarea,select')) return;
  if (e.key === 'ArrowLeft'){ document.querySelector('[data-act="prev"]')?.click(); }
  if (e.key === 'ArrowRight'){ document.querySelector('[data-act="next"]')?.click(); }
});
$('#fileImport').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (f) await importFile(f);
});

window.addEventListener('beforeunload', () => { flushTaskTimer(); if (ui.dirty) saveLocal(); });
window.addEventListener('pagehide', () => { flushTaskTimer(); if (ui.dirty) saveLocal(); });
window.addEventListener('visibilitychange', () => {
  if (document.hidden){ flushTaskTimer(); if (ui.dirty) saveLocal(); }
});

/* ---------- clock ---------- */
function tickClock(){
  const c = $('#clock'); if (c) c.textContent = fmtClock();
  if (!$('#dnd').hidden) dndUpdate();
  document.querySelectorAll('[data-time]').forEach(el => {
    const k = el.dataset.time;
    if (ui.runKey === k){
      const t = ui.runBase + Math.floor((Date.now() - ui.runAt)/1000);
      el.textContent = '⏱ ' + hms(t);
    }
  });
}

/* ---------- init ---------- */
async function init(){
  try {
    const th = localStorage.getItem(APP.themeKey);
    if (th) document.documentElement.dataset.theme = th;
  } catch(e){}
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(APP.key) || 'null'); } catch(e){}
  state = normalize(saved || blankState());
  if (state.settings.theme){
    try { document.documentElement.dataset.theme = state.settings.theme; } catch(e){}
  }
  await restoreFolder();
  ui.day = currentDayNo();
  ui.focusLeft = focusModeSecs();
  ui.focusMode = 'focus';
  render();
  tickClock();
  ui.clockTimer = setInterval(tickClock, 15000);
  setInterval(() => { if (ui.dirty) saveLocal(); }, 20000);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
