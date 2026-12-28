'use strict';
/* הארון שלי — גרסת ווב עצמאית (PWA). כל הנתונים נשמרים מקומית במכשיר. */

const LS_KEY = 'haron-sheli-v1';
const CATEGORIES = [
  { id: 'top',       name: 'חולצות ועליוניות', icon: '👕' },
  { id: 'bottom',    name: 'מכנסיים וחצאיות',  icon: '👖' },
  { id: 'dress',     name: 'שמלות ואוברולים',  icon: '👗' },
  { id: 'outer',     name: 'מעילים וז׳קטים',   icon: '🧥' },
  { id: 'shoes',     name: 'נעליים',           icon: '👟' },
  { id: 'accessory', name: 'אביזרים',          icon: '👜' },
];
const CAT_NAME = Object.fromEntries(CATEGORIES.map(c => [c.id, c.name]));
const CAT_ICON = Object.fromEntries(CATEGORIES.map(c => [c.id, c.icon]));
const PALETTE = [
  { name: 'לבן',   hex: '#F5F5F5', rgb: [245,245,245] },
  { name: 'שחור',  hex: '#1B1B1B', rgb: [27,27,27] },
  { name: 'אפור',  hex: '#8A8A8A', rgb: [138,138,138] },
  { name: 'כחול',  hex: '#2456A6', rgb: [36,86,166] },
  { name: 'תכלת',  hex: '#9CC3E5', rgb: [156,195,229] },
  { name: 'ג׳ינס', hex: '#4A6FA5', rgb: [74,111,165] },
  { name: 'אדום',  hex: '#C1272D', rgb: [193,39,45] },
  { name: 'בורדו', hex: '#7B2230', rgb: [123,34,48] },
  { name: 'ורוד',  hex: '#F2A7C3', rgb: [242,167,195] },
  { name: 'צהוב',  hex: '#FEDB01', rgb: [254,219,1] },
  { name: 'כתום',  hex: '#EE7623', rgb: [238,118,35] },
  { name: 'ירוק',  hex: '#3E7C4F', rgb: [62,124,79] },
  { name: 'חאקי',  hex: '#8A8552', rgb: [138,133,82] },
  { name: 'חום',   hex: '#7A4A21', rgb: [122,74,33] },
  { name: 'בז׳',   hex: '#D9BE96', rgb: [217,190,150] },
  { name: 'סגול',  hex: '#6C4AB0', rgb: [108,74,176] },
];
const SEASONS = [ { id:'all', name:'כל השנה' }, { id:'summer', name:'קיץ' }, { id:'winter', name:'חורף' } ];
const STORES = [
  { name: 'אסוס',     url: q => 'https://www.asos.com/search/?q=' + encodeURIComponent(q) },
  { name: 'טרמינל X', url: q => 'https://www.terminalx.com/catalogsearch/result/?q=' + encodeURIComponent(q) },
  { name: 'זארה',     url: q => 'https://www.zara.com/il/he/search?searchTerm=' + encodeURIComponent(q) },
  { name: 'קסטרו',    url: q => 'https://www.castro.com/catalogsearch/result/?q=' + encodeURIComponent(q) },
];
const WARDROBE_LABEL = { elazar: 'הארון של אלעזר', hodaya: 'הארון של הודיה' };
const GENDER_WORD = { elazar: 'לגברים', hodaya: 'לנשים' };

/* ---------- State ---------- */
function emptyWardrobe(){ return { items: [], outfits: [], plans: {}, packing: [], wishlist: [], avatar: null }; }
function loadState(){
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) { const s = JSON.parse(raw); if (s && s.wardrobes) return s; }
  } catch(e) {}
  return {
    wardrobes: { elazar: emptyWardrobe(), hodaya: emptyWardrobe() },
    current: 'elazar',
    city: { name: 'תל אביב', lat: 32.0853, lon: 34.7818 },
    tab: 'today',
  };
}
let state = loadState();
function save(){ try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch(e){ toast('אזהרה: אחסון המכשיר מלא, ייתכן שתמונות חדשות לא יישמרו'); } }
function W(){ return state.wardrobes[state.current]; }
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

/* ---------- Dates & weather ---------- */
function dstr(d){ return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
function todayStr(){ return dstr(new Date()); }
function addDays(base, n){ const d = new Date(base); d.setDate(d.getDate()+n); return d; }
const DAY_NAMES = ['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
function dayLabel(ds){
  const d = new Date(ds + 'T12:00:00');
  if (ds === todayStr()) return 'היום';
  if (ds === dstr(addDays(new Date(), 1))) return 'מחר';
  return 'יום ' + DAY_NAMES[d.getDay()];
}
function fmtDate(ds){ const d = new Date(ds + 'T12:00:00'); return d.getDate() + '/' + (d.getMonth()+1); }
const WMO = {0:'בהיר',1:'בהיר חלקית',2:'מעונן חלקית',3:'מעונן',45:'ערפל',48:'ערפל',51:'טפטוף',53:'טפטוף',55:'טפטוף',56:'גשם קל',57:'גשם קל',61:'גשם קל',63:'גשם',65:'גשם חזק',66:'גשם',67:'גשם חזק',71:'שלג קל',73:'שלג',75:'שלג',77:'שלג',80:'ממטרים',81:'ממטרים',82:'ממטרים חזקים',85:'שלג',86:'שלג',95:'סופת רעמים',96:'סופה',99:'סופה'};
let weatherCache = null; // { cityKey, days: { 'YYYY-MM-DD': {high, low, rain, label} } }
async function fetchWeather(){
  const key = state.city.lat + ',' + state.city.lon;
  if (weatherCache && weatherCache.cityKey === key) return weatherCache.days;
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + state.city.lat + '&longitude=' + state.city.lon +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&forecast_days=10';
  const res = await fetch(url);
  if (!res.ok) throw new Error('weather http ' + res.status);
  const j = await res.json();
  const days = {};
  j.daily.time.forEach((t, i) => {
    days[t] = { high: Math.round(j.daily.temperature_2m_max[i]), low: Math.round(j.daily.temperature_2m_min[i]),
      rain: j.daily.precipitation_probability_max ? (j.daily.precipitation_probability_max[i] ?? 0) : 0,
      label: WMO[j.daily.weather_code[i]] || 'מעונן' };
  });
  weatherCache = { cityKey: key, days };
  return days;
}
async function geocodeCity(name){
  const res = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(name) + '&count=6&language=he&format=json');
  if (!res.ok) throw new Error('geocode http ' + res.status);
  const j = await res.json();
  return (j.results || []).map(r => ({ name: r.name + (r.admin1 ? ', ' + r.admin1 : '') + (r.country ? ', ' + r.country : ''), lat: r.latitude, lon: r.longitude }));
}

/* ---------- Images ---------- */
function fileToDataURL(file, maxSize){
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = reject;
    img.src = url;
  });
}
function detectColor(dataURL){
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 24; c.height = 24;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, 24, 24);
      const px = ctx.getImageData(0, 0, 24, 24).data;
      let r=0,g=0,b=0,n=0;
      // sample the center area — usually the garment, not the room
      for (let y=6; y<18; y++) for (let x=6; x<18; x++) {
        const i = (y*24+x)*4; r+=px[i]; g+=px[i+1]; b+=px[i+2]; n++;
      }
      r/=n; g/=n; b/=n;
      let best = PALETTE[0], bd = 1e9;
      for (const p of PALETTE) {
        const d = (p.rgb[0]-r)**2 + (p.rgb[1]-g)**2 + (p.rgb[2]-b)**2;
        if (d < bd) { bd = d; best = p; }
      }
      resolve(best);
    };
    img.onerror = () => resolve(PALETTE[0]);
    img.src = dataURL;
  });
}
let bgLibPromise = null;
function loadBgLib(){
  if (!bgLibPromise) {
    bgLibPromise = import('https://cdn.jsdelivr.net/npm/@imgly/background-removal-js@1.5.5/+esm')
      .then(m => m.removeBackground || m.default);
  }
  return bgLibPromise;
}
async function removeBg(dataURL){
  const removeBackground = await loadBgLib();
  const blob = await (await fetch(dataURL)).blob();
  const out = await removeBackground(blob, { output: { format: 'image/png' } });
  return await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(out);
  });
}

/* ---------- Helpers ---------- */
function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
function itemById(id){ return W().items.find(i => i.id === id); }
function outfitById(id){ return W().outfits.find(o => o.id === id); }
function cleanItems(){ return W().items.filter(i => !i.inLaundry); }
let toastTimer = null;
function toast(msg){
  const t = document.getElementById('toast');
  t.innerHTML = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}
function itemThumb(item, cls){
  if (item.img) return '<img class="' + (cls||'') + '" src="' + item.img + '" alt="' + esc(item.name) + '">';
  return '<div class="noimg" style="background:' + item.colorHex + '">' + CAT_ICON[item.category] + '</div>';
}

/* ---------- Stylist ---------- */
function pickCombos(weather){
  const items = cleanItems();
  const tops = items.filter(i => i.category === 'top');
  const bottoms = items.filter(i => i.category === 'bottom');
  const dresses = items.filter(i => i.category === 'dress');
  const shoes = items.filter(i => i.category === 'shoes');
  const outers = items.filter(i => i.category === 'outer');
  const temp = weather ? weather.high : 22;
  const needOuter = temp < 18 || (weather && weather.rain >= 50);
  const seasonOk = i => i.season === 'all' || (temp >= 24 ? i.season !== 'winter' : i.season !== 'summer');
  const combos = [];
  const bases = [];
  dresses.filter(seasonOk).forEach(d => bases.push([d]));
  tops.filter(seasonOk).forEach(t => bottoms.filter(seasonOk).forEach(b => bases.push([t, b])));
  const shoeOpts = shoes.length ? shoes : [null];
  const outerOpts = needOuter ? (outers.length ? outers : [null]) : [null];
  for (const base of bases) {
    for (const sh of shoeOpts) {
      for (const ou of outerOpts) {
        const combo = [...base]; if (sh) combo.push(sh); if (ou) combo.push(ou);
        combos.push(combo);
        if (combos.length >= 3) return combos;
      }
    }
  }
  return combos;
}
function comboKey(combo){ return combo.map(i => i.id).sort().join('|'); }

/* ---------- Shopping looks ---------- */
function shoppingLooks(weather){
  const g = GENDER_WORD[state.current];
  const temp = weather ? weather.high : 22;
  const cold = temp < 17, mid = temp >= 17 && temp < 24;
  const defs = cold ? [
    { name: 'לוק חורפי חם', items: [ ['מעיל פוך ' + g, 'outer'], ['סוודר סרוג ' + g, 'top'], ['מכנסיים מחויטים ' + g, 'bottom'], ['מגפיים ' + g, 'shoes'] ] },
    { name: 'לוק שכבות עירוני', items: [ ['ז׳קט עור ' + g, 'outer'], ['חולצת גולף ' + g, 'top'], ['ג׳ינס כהה ' + g, 'bottom'], ['סניקרס ' + g, 'shoes'] ] },
  ] : mid ? [
    { name: 'לוק מעבר נינוח', items: [ ['בלייזר קליל ' + g, 'outer'], ['חולצה מכופתרת ' + g, 'top'], ['מכנסי צ׳ינו ' + g, 'bottom'], ['נעלי מוקסין ' + g, 'shoes'] ] },
    { name: 'לוק יומיומי נקי', items: [ ['חולצת טי איכותית ' + g, 'top'], ['ג׳ינס ישר ' + g, 'bottom'], ['סניקרס לבנות ' + g, 'shoes'] ] },
  ] : [
    { name: 'לוק קיץ קליל', items: [ ['חולצת פשתן ' + g, 'top'], ['מכנסיים קצרים ' + g, 'bottom'], ['סנדלים ' + g, 'shoes'] ] },
    { name: 'לוק קיץ עירוני', items: [ ['חולצת טי ' + g, 'top'], ['מכנסי בד קלילים ' + g, 'bottom'], ['סניקרס ' + g, 'shoes'] ] },
  ];
  return defs.map(d => ({ name: d.name, items: d.items.map(([q, cat]) => ({ query: q, category: cat })) }));
}

/* ---------- Rendering ---------- */
const view = document.getElementById('view');
let ui = { morePage: 'menu', catFilter: 'all', tryonOutfitId: null, pickForPlan: null };
let weatherDays = null;
let weatherFailed = false;

function statsStrip(){
  const w = W();
  const totalWears = w.items.reduce((s, i) => s + (i.wearCount || 0), 0);
  return '<div class="stats-strip">' +
    '<div class="stat"><div class="num">' + w.items.length + '</div><div class="lbl">פריטים בארון</div></div>' +
    '<div class="stat"><div class="num">' + w.outfits.length + '</div><div class="lbl">שילובים שמורים</div></div>' +
    '<div class="stat"><div class="num">' + w.items.filter(i => i.inLaundry).length + '</div><div class="lbl">בכביסה</div></div>' +
    '<div class="stat"><div class="num">' + totalWears + '</div><div class="lbl">לבישות בסך הכול</div></div></div>';
}
function outfitStageHTML(outfit, big){
  const items = outfit.itemIds.map(itemById).filter(Boolean);
  if (!items.length) return '<div class="small">השילוב ריק</div>';
  const order = { outer: 0, dress: 1, top: 2, bottom: 3, shoes: 4, accessory: 5 };
  const sorted = [...items].sort((a, b) => order[a.category] - order[b.category]);
  return '<div class="outfit-stage">' + sorted.map((it, idx) =>
    it.img ? '<img class="piece ' + (idx % 2 ? 'tilt-r' : 'tilt-l') + '" src="' + it.img + '" alt="' + esc(it.name) + '">'
           : '<div class="noimg ' + (idx % 2 ? 'tilt-r' : 'tilt-l') + '" style="background:' + it.colorHex + '">' + CAT_ICON[it.category] + '</div>'
  ).join('') + '</div>';
}
function outfitCardHTML(outfit, opts){
  opts = opts || {};
  return '<div class="outfit-card"><h3>' + esc(outfit.name || 'שילוב') + '</h3>' + outfitStageHTML(outfit) +
    '<div class="card-actions">' +
    (opts.planDate ? '<button class="btn btn-yellow" data-act="plan-assign" data-date="' + opts.planDate + '" data-id="' + outfit.id + '">קבע ליום זה</button>' : '') +
    (opts.wornDate ? '<button class="btn btn-yellow" data-act="mark-worn" data-date="' + opts.wornDate + '" data-id="' + outfit.id + '">לבשתי את זה ✓</button>' : '') +
    '<button class="btn btn-ghost" data-act="tryon-open" data-id="' + outfit.id + '">מדידה על אווטאר</button>' +
    (opts.deletable ? '<button class="btn btn-danger" data-act="outfit-delete" data-id="' + outfit.id + '">מחיקה</button>' : '') +
    '</div></div>';
}

async function render(){
  document.querySelectorAll('.ws-btn').forEach(b => b.classList.toggle('active', b.dataset.wardrobe === state.current));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === state.tab));
  if (state.tab === 'today') return renderToday();
  if (state.tab === 'wardrobe') return renderWardrobe();
  if (state.tab === 'outfits') return renderOutfits();
  if (state.tab === 'plan') return renderPlan();
  return renderMore();
}

async function renderToday(){
  const ds = todayStr();
  const w = W();
  let weather = null;
  if (weatherDays && weatherDays[ds]) weather = weatherDays[ds];
  const plannedId = w.plans[ds];
  const planned = plannedId ? outfitById(plannedId) : null;
  const combos = weather !== null || true ? pickCombos(weather) : [];
  const suggestion = combos.length ? { id: 'suggestion-0', name: 'הצעת הסטייליסט להיום', itemIds: combos[0].map(i => i.id) } : null;
  view.innerHTML =
    '<section class="hero"><div class="hero-kicker">' + esc(WARDROBE_LABEL[state.current]) + ' · ' + dayLabel(ds) + ' ' + fmtDate(ds) + '</div>' +
    '<h1>מה לובשים <em>היום?</em></h1>' +
    '<div class="hero-sub">' + (weather ? esc(state.city.name) + ': ' + esc(weather.label) + ', ' + weather.low + '°–' + weather.high + '°' + (weather.rain ? ' · סיכוי לגשם ' + weather.rain + '%' : '')
                                       : weatherFailed ? 'לא הצלחתי לטעון תחזית כרגע — ההצעות לפי מזג אוויר ניטרלי'
                                                       : 'טוען תחזית ל' + esc(state.city.name) + '…') + '</div>' +
    (weather ? '<div class="weather-row"><span class="weather-chip">מקסימום <b>' + weather.high + '°</b></span><span class="weather-chip">מינימום <b>' + weather.low + '°</b></span>' + (weather.rain ? '<span class="weather-chip">גשם <b>' + weather.rain + '%</b></span>' : '') + '</div>' : '') +
    '</section>' + statsStrip() +
    '<h2 class="section-title">השילוב להיום</h2>' +
    (planned ? '<div class="canvas">' + outfitCardHTML(planned, { wornDate: ds }) + '</div>'
             : suggestion ? '<div class="canvas">' + outfitCardHTML(suggestion, { wornDate: ds }) +
                 '<button class="btn btn-primary btn-block" data-act="save-suggestion" data-key="' + comboKey(combos[0]) + '"><span class="plus">+</span> שמור כשילוב שלי</button></div>'
             : '<div class="empty">עדיין אין מספיק בגדים נקיים בארון כדי להרכיב שילוב.<br><b>הוסיפו פריטים בארון</b> — לפחות עליונית, מכנסיים ונעליים.</div>') +
    (combos.length > 1 ? '<h2 class="section-title">עוד הצעות מהסטייליסט</h2><div class="canvas">' +
      combos.slice(1).map((c, i) => outfitCardHTML({ id: 'suggestion-' + (i+1), name: 'הצעה ' + (i+2), itemIds: c.map(x => x.id) }, { wornDate: ds })).join('') + '</div>' : '') +
    '<h2 class="section-title">לוקים מוכנים לקנייה</h2><div id="shop-looks">' + shopLooksHTML(weather) + '</div>';
  if (!weatherDays && !weatherFailed) { fetchWeather().then(d => { weatherDays = d; if (state.tab === 'today' || state.tab === 'plan') render(); }).catch(() => { weatherFailed = true; if (state.tab === 'today') render(); }); }
}
function shopLooksHTML(weather){
  return shoppingLooks(weather).map((look, li) =>
    '<div class="outfit-card"><h3>' + esc(look.name) + '</h3>' +
    look.items.map(it =>
      '<div class="shop-item"><span class="grow">' + CAT_ICON[it.category] + ' ' + esc(it.query) + '</span>' +
      STORES.slice(0, 2).map(s => '<a class="store-link" target="_blank" rel="noopener" href="' + s.url(it.query) + '">' + s.name + '</a>').join('') + '</div>').join('') +
    '<div class="small">המחירים והמלאי באתרי החנויות, בקישורי החיפוש.</div>' +
    '<div class="card-actions"><button class="btn btn-ghost" data-act="look-to-wishlist" data-idx="' + li + '">הוסף הכול לרשימת המשאלות</button></div></div>'
  ).join('');
}

let catFilter = 'all';
function renderWardrobe(){
  const w = W();
  const items = w.items.filter(i => catFilter === 'all' || i.category === catFilter);
  view.innerHTML =
    '<h1 class="page-title">' + esc(WARDROBE_LABEL[state.current]) + '</h1>' +
    '<div class="chips"><button class="chip ' + (catFilter === 'all' ? 'active' : '') + '" data-act="cat-filter" data-id="all">הכול</button>' +
    CATEGORIES.map(c => '<button class="chip ' + (catFilter === c.id ? 'active' : '') + '" data-act="cat-filter" data-id="' + c.id + '">' + c.icon + ' ' + c.name + '</button>').join('') + '</div>' +
    (items.length ?
      '<div class="grid">' + items.map(it =>
        '<div class="cell" data-act="item-open" data-id="' + it.id + '">' +
        (it.inLaundry ? '<span class="laundry-badge">בכביסה 🧺</span>' : '') +
        '<div class="cutout">' + itemThumb(it) + '</div>' +
        '<div class="cell-name">' + esc(it.name) + '</div>' +
        '<div class="cell-meta">נלבש ' + (it.wearCount || 0) + ' פעמים</div></div>').join('') + '</div>'
      : '<div class="empty">אין פריטים בקטגוריה הזו עדיין.<br>לחצו על <b>＋ הוסף בגד</b> כדי להתחיל.</div>') +
    '<button class="fab" data-act="add-menu"><span class="plus">+</span> הוסף בגד</button>';
}

function renderOutfits(){
  const w = W();
  view.innerHTML = '<h1 class="page-title">השילובים שלי</h1>' +
    (w.outfits.length ? '<div class="canvas">' + w.outfits.map(o => outfitCardHTML(o, { deletable: true })).join('') + '</div>'
                      : '<div class="empty">אין שילובים שמורים עדיין.<br>הרכיבו שילוב מהבגדים שבארון ושמרו אותו כאן.</div>') +
    '<button class="fab" data-act="outfit-new"><span class="plus">+</span> שילוב חדש</button>';
}

async function renderPlan(){
  const w = W();
  const rows = [];
  for (let n = 0; n < 7; n++) {
    const d = addDays(new Date(), n);
    const ds = dstr(d);
    const wth = weatherDays ? weatherDays[ds] : null;
    const planned = w.plans[ds] ? outfitById(w.plans[ds]) : null;
    rows.push('<div class="plan-day ' + (ds === todayStr() ? 'today' : '') + '">' +
      '<div class="day-num">' + d.getDate() + '</div>' +
      '<div class="day-info"><div class="day-name">' + dayLabel(ds) + '</div>' +
      '<div class="small">' + (wth ? esc(wth.label) + ' · ' + wth.low + '°–' + wth.high + '°' + (wth.rain ? ' · גשם ' + wth.rain + '%' : '') : 'תחזית בטעינה…') + '</div>' +
      '<div class="small">' + (planned ? 'מתוכנן: ' + esc(planned.name) : 'לא נקבע שילוב') + '</div></div>' +
      (planned ? '<div class="plan-thumb">' + planned.itemIds.map(itemById).filter(Boolean).slice(0, 3).map(it => itemThumb(it)).join('') + '</div>' : '') +
      '<div><button class="btn btn-ghost" data-act="plan-pick" data-date="' + ds + '">' + (planned ? 'שנה' : 'בחר') + '</button>' +
      (planned ? ' <button class="btn btn-yellow" data-act="mark-worn" data-date="' + ds + '" data-id="' + planned.id + '">לבשתי ✓</button>' : '') + '</div></div>');
  }
  view.innerHTML = '<h1 class="page-title">תכנון שבועי</h1>' + rows.join('');
  if (!weatherDays) { fetchWeather().then(d => { weatherDays = d; if (state.tab === 'plan') render(); }).catch(() => {}); }
}

function renderMore(){
  const w = W();
  if (ui.morePage === 'menu') {
    view.innerHTML = '<h1 class="page-title">עוד</h1>' +
      menuItem('tryon', '🪞', 'מדידה על אווטאר', w.avatar ? 'האווטאר מוכן — בחרו שילוב למדידה' : 'צרו אווטאר אישי ומדדו עליו שילובים') +
      menuItem('packing', '🧳', 'רשימות אריזה', w.packing.length + ' רשימות') +
      menuItem('wishlist', '💛', 'רשימת משאלות', w.wishlist.filter(x => !x.bought).length + ' פריטים לקנייה') +
      menuItem('laundry', '🧺', 'כביסה', w.items.filter(i => i.inLaundry).length + ' פריטים בכביסה') +
      menuItem('settings', '⚙️', 'הגדרות ופרטיות', 'עיר לתחזית: ' + state.city.name + ' · הנתונים נשמרים במכשיר בלבד');
    return;
  }
  if (ui.morePage === 'laundry') {
    const items = w.items.filter(i => i.inLaundry);
    view.innerHTML = backBtn() + '<h1 class="page-title">בכביסה</h1>' +
      (items.length ? items.map(it =>
        '<div class="list-row"><span style="height:44px">' + itemThumb(it, 'thumb') + '</span><span class="grow">' + esc(it.name) + '</span>' +
        '<button class="btn btn-yellow" data-act="laundry-off" data-id="' + it.id + '">חזר לארון</button></div>').join('')
      : '<div class="empty">אין פריטים בכביסה. הכול נקי ומוכן ללבישה 🎉</div>');
    return;
  }
  if (ui.morePage === 'packing') return renderPacking();
  if (ui.morePage === 'wishlist') return renderWishlist();
  if (ui.morePage === 'tryon') return renderTryon();
  if (ui.morePage === 'settings') return renderSettings();
}
function backBtn(){ return '<button class="btn btn-ghost" data-act="more-menu">→ חזרה</button>'; }
function menuItem(page, ico, title, sub){
  return '<button class="menu-item" data-act="more-go" data-id="' + page + '"><span class="mi-ico">' + ico + '</span><span>' + title + '<span class="mi-sub">' + esc(sub) + '</span></span></button>';
}

function renderPacking(){
  const w = W();
  view.innerHTML = backBtn() + '<h1 class="page-title">רשימות אריזה</h1>' +
    (w.packing.length ? w.packing.map(list => {
      const done = list.entries.filter(e => e.packed).length;
      return '<div class="outfit-card"><h3>🧳 ' + esc(list.name) + ' <span class="small">(' + done + '/' + list.entries.length + ' נארזו)</span></h3>' +
        list.entries.map(e => {
          const it = e.itemId ? itemById(e.itemId) : null;
          return '<div class="list-row ' + (e.packed ? 'done' : '') + '"><button class="check ' + (e.packed ? 'on' : '') + '" data-act="pack-toggle" data-list="' + list.id + '" data-id="' + e.id + '">' + (e.packed ? '✓' : '') + '</button>' +
            (it ? '<span style="height:44px">' + itemThumb(it, 'thumb') + '</span>' : '') +
            '<span class="grow">' + esc(it ? it.name : e.text) + '</span>' +
            '<button class="btn btn-danger" data-act="pack-remove" data-list="' + list.id + '" data-id="' + e.id + '">✕</button></div>';
        }).join('') +
        '<div class="card-actions"><button class="btn btn-ghost" data-act="pack-add" data-id="' + list.id + '">＋ הוסף שורה</button>' +
        '<button class="btn btn-danger" data-act="pack-delete" data-id="' + list.id + '">מחק רשימה</button></div></div>';
    }).join('') : '<div class="empty">אין רשימות אריזה. צרו רשימה לנסיעה הבאה.</div>') +
    '<button class="fab" data-act="pack-new"><span class="plus">+</span> רשימה חדשה</button>';
}

function renderWishlist(){
  const w = W();
  view.innerHTML = backBtn() + '<h1 class="page-title">רשימת משאלות</h1>' +
    (w.wishlist.length ? w.wishlist.map(x =>
      '<div class="list-row ' + (x.bought ? 'done' : '') + '"><button class="check ' + (x.bought ? 'on' : '') + '" data-act="wish-toggle" data-id="' + x.id + '">' + (x.bought ? '✓' : '') + '</button>' +
      '<span class="grow">' + esc(x.name) + (x.link ? '<br><a class="small" target="_blank" rel="noopener" href="' + esc(x.link) + '">קישור קנייה</a>' : '') + '</span>' +
      '<button class="btn btn-ghost" data-act="wish-link" data-id="' + x.id + '">קישור</button>' +
      '<button class="btn btn-danger" data-act="wish-delete" data-id="' + x.id + '">✕</button></div>').join('')
    : '<div class="empty">הרשימה ריקה. ראיתם משהו שאתם רוצים? הוסיפו אותו כאן.</div>') +
    '<button class="fab" data-act="wish-new"><span class="plus">+</span> הוסף משאלה</button>';
}

function renderSettings(){
  view.innerHTML = backBtn() + '<h1 class="page-title">הגדרות ופרטיות</h1>' +
    '<div class="outfit-card"><h3>🌦️ עיר לתחזית מזג האוויר</h3>' +
    '<div class="small" style="margin-bottom:8px">העיר הנוכחית: <b>' + esc(state.city.name) + '</b>. הסטייליסט והתכנון השבועי משתמשים בתחזית של העיר הזו (מקור: Open-Meteo).</div>' +
    '<button class="btn btn-primary" data-act="city-change">שנה עיר</button></div>' +
    '<div class="outfit-card"><h3>🔒 הפרטיות שלכם</h3>' +
    '<p class="small" style="line-height:1.6">בגרסת הווב העצמאית הזו, <b>כל הנתונים — תמונות הבגדים, השילובים, התכנון והאווטאר — נשמרים מקומית על המכשיר שלכם בלבד</b> (אחסון מקומי של הדפדפן). אין שרת, אין חשבון ואין שליחה של התמונות לשום גורם. הסרת הרקע מהתמונות מתבצעת בתוך הדפדפן במכשיר. שם העיר שבחרתם נשלח לשירות מזג האוויר Open-Meteo כדי לקבל תחזית. קישורי הקנייה מובילים לאתרי חנויות חיצוניים.</p>' +
    '<p><a class="store-link" href="privacy/" target="_blank" rel="noopener">מדיניות הפרטיות המלאה</a></p></div>' +
    '<div class="outfit-card"><h3>🗑️ מחיקת כל הנתונים</h3>' +
    '<p class="small">מוחק את שני הארונות, השילובים, הרשימות והאווטאר מהמכשיר הזה. אי אפשר לשחזר.</p>' +
    '<button class="btn btn-danger" data-act="wipe">מחק הכול מהמכשיר</button></div>';
}

/* ---------- Avatar & try-on ---------- */
const SKIN_TONES = ['#FFE0BD', '#F1C27D', '#E0AC69', '#C68642', '#8D5524'];
const HAIR_COLORS = ['#1B1B1B', '#4A2F1B', '#8A5A2B', '#B5522D', '#C0C0C0'];
function avatarSVG(av, size){
  av = av || { skin: SKIN_TONES[1], hair: 'short', hairColor: HAIR_COLORS[0], body: 'regular' };
  const bw = av.body === 'slim' ? 62 : av.body === 'wide' ? 92 : 76;
  const x = 115 - bw / 2;
  let hair = '';
  if (av.hair === 'short') hair = '<path d="M92 52 a23 23 0 0 1 46 0 l0 -6 a23 20 0 0 0 -46 0 z" fill="' + av.hairColor + '"/>';
  if (av.hair === 'long') hair = '<path d="M90 40 a25 25 0 0 1 50 0 l4 74 a8 8 0 0 1 -16 0 l0 -52 a13 13 0 0 0 -26 0 l0 52 a8 8 0 0 1 -16 0 z" fill="' + av.hairColor + '"/>';
  if (av.hair === 'curly') hair = '<circle cx="97" cy="42" r="11" fill="' + av.hairColor + '"/><circle cx="115" cy="34" r="12" fill="' + av.hairColor + '"/><circle cx="133" cy="42" r="11" fill="' + av.hairColor + '"/>';
  if (av.hair === 'bun') hair = '<circle cx="115" cy="18" r="10" fill="' + av.hairColor + '"/><path d="M92 52 a23 23 0 0 1 46 0 l0 -6 a23 20 0 0 0 -46 0 z" fill="' + av.hairColor + '"/>';
  return '<svg class="avatar-svg" viewBox="0 0 230 340" width="230" height="340" aria-label="אווטאר">' +
    '<rect x="' + x + '" y="86" width="' + bw + '" height="112" rx="18" fill="#D8D8D8"/>' +
    '<rect x="' + (x + 6) + '" y="196" width="' + (bw/2 - 8) + '" height="106" rx="10" fill="#BDBDBD"/>' +
    '<rect x="' + (x + bw/2 + 2) + '" y="196" width="' + (bw/2 - 8) + '" height="106" rx="10" fill="#B0B0B0"/>' +
    '<ellipse cx="103" cy="312" rx="16" ry="6" fill="#8A8A8A"/><ellipse cx="127" cy="312" rx="16" ry="6" fill="#8A8A8A"/>' +
    '<circle cx="115" cy="56" r="24" fill="' + av.skin + '"/>' + hair +
    '<circle cx="107" cy="56" r="2.4" fill="#333"/><circle cx="123" cy="56" r="2.4" fill="#333"/>' +
    '<path d="M108 68 q7 5 14 0" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
}
function renderTryon(){
  const w = W();
  let html = backBtn() + '<h1 class="page-title">מדידה על אווטאר</h1>';
  if (!w.avatar) {
    html += '<div class="avatar-card" style="text-align:center">' + avatarSVG(null) +
      '<p><b>עדיין אין אווטאר.</b><br><span class="small">בנו אווטאר אישי מכמה בחירות פשוטות, ואז תוכלו לראות שילובים עליו.</span></p>' +
      '<button class="btn btn-primary" data-act="avatar-edit">צור אווטאר</button></div>';
    view.innerHTML = html; return;
  }
  const outfit = ui.tryonOutfitId ? outfitById(ui.tryonOutfitId) : null;
  html += '<div class="avatar-card"><div class="tryon-stage">' + avatarSVG(w.avatar);
  if (outfit) {
    const by = c => outfit.itemIds.map(itemById).filter(Boolean).find(i => i.category === c);
    const dress = by('dress'), top = by('top'), outer = by('outer'), bottom = by('bottom'), shoes = by('shoes');
    if (dress && dress.img) html += '<img class="layer layer-dress" src="' + dress.img + '">';
    if (top && top.img) html += '<img class="layer layer-top" src="' + top.img + '">';
    if (outer && outer.img) html += '<img class="layer layer-outer" src="' + outer.img + '">';
    if (bottom && bottom.img) html += '<img class="layer layer-bottom" src="' + bottom.img + '">';
    if (shoes && shoes.img) html += '<img class="layer layer-shoes" src="' + shoes.img + '">';
  }
  html += '</div><p class="small" style="text-align:center">' + (outfit ? 'השילוב: <b>' + esc(outfit.name) + '</b> — הדמיה להמחשה בלבד, לא הבטחת מידה.' : 'בחרו שילוב מהרשימה כדי לראות אותו על האווטאר.') + '</p>' +
    '<div class="row-btns" style="display:flex;gap:8px;justify-content:center"><button class="btn btn-ghost" data-act="avatar-edit">ערוך אווטאר</button></div></div>' +
    '<h2 class="section-title">בחרו שילוב למדידה</h2>' +
    (w.outfits.length ? w.outfits.map(o => '<button class="menu-item" data-act="tryon-pick" data-id="' + o.id + '"><span class="mi-ico">👔</span><span>' + esc(o.name) + '</span></button>').join('')
                      : '<div class="empty">אין שילובים שמורים. צרו שילוב במסך השילובים ואז חזרו לכאן.</div>');
  view.innerHTML = html;
}

/* ---------- Sheets ---------- */
const sheetRoot = document.getElementById('sheet-root');
function openSheet(html){
  sheetRoot.innerHTML = '<div class="sheet-backdrop" id="sheet-backdrop"><div class="sheet">' + html + '</div></div>';
  document.getElementById('sheet-backdrop').addEventListener('click', e => { if (e.target.id === 'sheet-backdrop') closeSheet(); });
}
function closeSheet(){ sheetRoot.innerHTML = ''; }
function sheetTitle(t){ return '<h2>' + t + '</h2>'; }

const SINGULAR = { top: 'חולצה', bottom: 'מכנסיים', dress: 'שמלה', outer: 'מעיל', shoes: 'נעליים', accessory: 'אביזר' };
let pendingItem = null; // { img, hasCleanBg }
let lastCombos = [], lastLooks = [];

function addMenuSheet(){
  openSheet(sheetTitle('הוספת בגד') +
    '<button class="menu-item" data-act="add-photo"><span class="mi-ico">📷</span><span>צילום או תמונה מהגלריה<span class="mi-sub">עם זיהוי צבע והסרת רקע אוטומטית במכשיר</span></span></button>' +
    '<button class="menu-item" data-act="add-url"><span class="mi-ico">🔗</span><span>מקישור של חנות<span class="mi-sub">מדביקים קישור לתמונת המוצר</span></span></button>' +
    '<button class="menu-item" data-act="add-manual"><span class="mi-ico">✏️</span><span>הזנה ידנית<span class="mi-sub">בלי תמונה — הפריט יוצג בצבע שלו</span></span></button>');
}
function itemFormSheet(item){
  const isNew = !item;
  item = item || { name: '', category: 'top', colorName: 'לבן', colorHex: '#F5F5F5', season: 'all', notes: '', img: pendingItem ? pendingItem.img : null, hasCleanBg: pendingItem ? pendingItem.hasCleanBg : false };
  const imgHTML = item.img ? '<img class="preview-img" src="' + item.img + '" alt="">' +
    (item.hasCleanBg ? '<p class="small" style="text-align:center">✓ התמונה על רקע נקי</p>'
                     : '<p class="small" style="text-align:center">התמונה כפי שצולמה (בלי הסרת רקע)</p><button class="btn btn-ghost btn-block" data-act="item-trybg" data-id="' + (item.id || '') + '">נסה הסרת רקע עכשיו</button>')
    : '<div class="empty">אין תמונה — הפריט יוצג כבלוק בצבע שלו</div>';
  openSheet(sheetTitle(isNew ? 'פריט חדש' : 'עריכת פריט') + imgHTML +
    '<div class="field"><label>שם הפריט</label><input id="f-name" value="' + esc(item.name) + '" placeholder="למשל: חולצת טי לבנה"></div>' +
    '<div class="field"><label>קטגוריה</label><select id="f-category">' + CATEGORIES.map(c => '<option value="' + c.id + '"' + (item.category === c.id ? ' selected' : '') + '>' + c.name + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>צבע: <span id="f-colorname">' + esc(item.colorName) + '</span></label><div class="swatch-row">' +
      PALETTE.map(p => '<button class="swatch' + (item.colorHex === p.hex ? ' active' : '') + '" data-act="swatch" data-hex="' + p.hex + '" data-name="' + p.name + '" style="background:' + p.hex + '" aria-label="' + p.name + '"></button>').join('') + '</div></div>' +
    '<div class="field"><label>עונה</label><select id="f-season">' + SEASONS.map(s => '<option value="' + s.id + '"' + (item.season === s.id ? ' selected' : '') + '>' + s.name + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>הערות</label><textarea id="f-notes" rows="2">' + esc(item.notes || '') + '</textarea></div>' +
    '<div class="row-btns"><button class="btn btn-primary" data-act="item-save" data-id="' + (item.id || '') + '">שמירה</button>' +
    '<button class="btn btn-ghost" data-act="sheet-close">ביטול</button></div>');
  sheetRoot.dataset.editingItem = item.id || '';
  sheetRoot.dataset.pendingImg = item.img || '';
  sheetRoot.dataset.hasCleanBg = item.hasCleanBg ? '1' : '';
}
function readItemForm(existing){
  const name = document.getElementById('f-name').value.trim();
  const activeSwatch = sheetRoot.querySelector('.swatch.active');
  return {
    name: name || 'פריט ללא שם',
    category: document.getElementById('f-category').value,
    season: document.getElementById('f-season').value,
    notes: document.getElementById('f-notes').value.trim(),
    colorHex: activeSwatch ? activeSwatch.dataset.hex : (existing ? existing.colorHex : '#F5F5F5'),
    colorName: activeSwatch ? activeSwatch.dataset.name : (existing ? existing.colorName : 'לבן'),
    img: sheetRoot.dataset.pendingImg || null,
    hasCleanBg: sheetRoot.dataset.hasCleanBg === '1',
  };
}

let outfitDraft = null; // { name, ids:Set }
function outfitBuilderSheet(){
  const w = W();
  openSheet(sheetTitle('שילוב חדש') +
    '<div class="field"><label>שם השילוב</label><input id="o-name" value="' + esc(outfitDraft.name) + '" placeholder="למשל: יומיומי לעבודה"></div>' +
    '<div class="field"><label>בחרו פריטים (לפחות שניים, מכל הקטגוריות):</label><div class="pick-grid">' +
    w.items.map(it => '<button class="pick-cell' + (outfitDraft.ids.has(it.id) ? ' active' : '') + '" data-act="outfit-toggle" data-id="' + it.id + '">' +
      (it.img ? '<img src="' + it.img + '">' : '<div class="noimg" style="background:' + it.colorHex + '">' + CAT_ICON[it.category] + '</div>') +
      '<div class="pn">' + esc(it.name) + '</div></button>').join('') + '</div></div>' +
    '<div class="row-btns"><button class="btn btn-primary" data-act="outfit-save">שמור שילוב</button><button class="btn btn-ghost" data-act="sheet-close">ביטול</button></div>');
}

function planPickSheet(date){
  const w = W();
  const planned = w.plans[date];
  openSheet(sheetTitle('שילוב ל' + dayLabel(date) + ' ' + fmtDate(date)) +
    (w.outfits.length ? w.outfits.map(o => outfitCardHTML(o, { planDate: date })).join('')
                      : '<div class="empty">אין שילובים שמורים עדיין. צרו שילוב במסך השילובים.</div>') +
    (planned ? '<button class="btn btn-danger btn-block" data-act="plan-clear" data-date="' + date + '">נקה את התכנון ליום זה</button>' : '') +
    '<div class="row-btns"><button class="btn btn-ghost" data-act="sheet-close">סגור</button></div>');
}

let avatarDraft = null;
function avatarSheet(){
  avatarDraft = W().avatar ? { ...W().avatar } : { skin: SKIN_TONES[1], hair: 'short', hairColor: HAIR_COLORS[0], body: 'regular' };
  drawAvatarSheet();
}
function drawAvatarSheet(){
  const av = avatarDraft;
  openSheet(sheetTitle('האווטאר שלי') +
    '<div class="avatar-card"><div class="tryon-stage" style="height:340px">' + avatarSVG(av) + '</div>' +
    '<p class="small" style="text-align:center">האווטאר הוא דמות להמחשה, לבניית מדידות וירטואליות של שילובים.</p></div>' +
    '<div class="field"><label>גוון עור</label><div class="swatch-row">' + SKIN_TONES.map(s => '<button class="swatch' + (av.skin === s ? ' active' : '') + '" data-act="av-skin" data-v="' + s + '" style="background:' + s + '"></button>').join('') + '</div></div>' +
    '<div class="field"><label>שיער</label><div class="chips">' +
      [['short','קצר'],['long','ארוך'],['curly','מתולתל'],['bun','אסוף'],['bald','בלי']].map(([v, n]) => '<button class="chip' + (av.hair === v ? ' active' : '') + '" data-act="av-hair" data-v="' + v + '">' + n + '</button>').join('') + '</div></div>' +
    '<div class="field"><label>צבע שיער</label><div class="swatch-row">' + HAIR_COLORS.map(s => '<button class="swatch' + (av.hairColor === s ? ' active' : '') + '" data-act="av-haircolor" data-v="' + s + '" style="background:' + s + '"></button>').join('') + '</div></div>' +
    '<div class="field"><label>מבנה גוף</label><div class="chips">' +
      [['slim','רזה'],['regular','רגיל'],['wide','רחב']].map(([v, n]) => '<button class="chip' + (av.body === v ? ' active' : '') + '" data-act="av-body" data-v="' + v + '">' + n + '</button>').join('') + '</div></div>' +
    '<div class="row-btns"><button class="btn btn-primary" data-act="avatar-save">שמור אווטאר</button><button class="btn btn-ghost" data-act="sheet-close">ביטול</button></div>');
}

function citySheet(){
  openSheet(sheetTitle('בחירת עיר לתחזית') +
    '<div class="field"><label>שם העיר</label><input id="city-q" value="' + esc(state.city.name) + '" placeholder="למשל: ירושלים, חיפה, באר שבע"></div>' +
    '<button class="btn btn-primary btn-block" data-act="city-search">חפש עיר</button><div id="city-results" style="margin-top:12px"></div>' +
    '<div class="row-btns"><button class="btn btn-ghost" data-act="sheet-close">ביטול</button></div>');
}
function simpleInputSheet(title, label, placeholder, act, extra){
  openSheet(sheetTitle(title) + '<div class="field"><label>' + label + '</label><input id="simple-input" placeholder="' + esc(placeholder) + '"></div>' +
    (extra || '') + '<div class="row-btns"><button class="btn btn-primary" data-act="' + act + '">אישור</button><button class="btn btn-ghost" data-act="sheet-close">ביטול</button></div>');
  setTimeout(() => { const i = document.getElementById('simple-input'); if (i) i.focus(); }, 50);
}

/* ---------- Actions ---------- */
function markWorn(outfitId, date){
  const outfit = outfitById(outfitId);
  if (!outfit) return;
  outfit.itemIds.forEach(id => { const it = itemById(id); if (it) { it.wearCount = (it.wearCount || 0) + 1; it.lastWornAt = date; } });
  W().plans[date] = outfitId;
  save(); toast('סומן כנלבש ✓ תהנו!');
}
function saveOutfitFromItems(itemIds, name){
  const o = { id: uid(), name: name || 'שילוב שלי', itemIds: [...itemIds], createdAt: new Date().toISOString() };
  W().outfits.push(o); save(); return o;
}

document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]');
  const navBtn = e.target.closest('.nav-btn');
  if (navBtn) { state.tab = navBtn.dataset.tab; ui.morePage = 'menu'; save(); render(); return; }
  const wsBtn = e.target.closest('.ws-btn');
  if (wsBtn) { state.current = wsBtn.dataset.wardrobe; save(); render(); return; }
  if (!el) return;
  const act = el.dataset.act, id = el.dataset.id;

  switch (act) {
    case 'sheet-close': closeSheet(); break;
    case 'cat-filter': catFilter = id; renderWardrobe(); break;

    /* --- add item --- */
    case 'add-menu': addMenuSheet(); break;
    case 'add-photo': closeSheet(); document.getElementById('photo-input').click(); break;
    case 'add-manual': pendingItem = null; itemFormSheet(null); break;
    case 'add-url':
      simpleInputSheet('הוספה מקישור', 'קישור לתמונת המוצר (מאתר חנות)', 'https://…', 'add-url-go'); break;
    case 'add-url-go': {
      const url = document.getElementById('simple-input').value.trim();
      if (!url) { toast('הדביקו קישור לתמונה'); break; }
      pendingItem = { img: url, hasCleanBg: false };
      toast('הקישור נשמר כמקור התמונה');
      itemFormSheet(null);
      break;
    }
    case 'swatch':
      sheetRoot.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
      el.classList.add('active');
      document.getElementById('f-colorname').textContent = el.dataset.name;
      break;
    case 'item-trybg': {
      el.disabled = true; el.textContent = 'מסיר רקע… זה יכול לקחת עד דקה בפעם הראשונה';
      try {
        const clean = await removeBg(sheetRoot.dataset.pendingImg);
        sheetRoot.dataset.pendingImg = clean; sheetRoot.dataset.hasCleanBg = '1';
        const existing = id ? itemById(id) : null;
        const draft = readItemForm(existing);
        itemFormSheet({ ...(existing || {}), ...draft, id: existing ? existing.id : undefined });
        toast('הרקע הוסר ✓');
      } catch (err) { el.disabled = false; el.textContent = 'נסה הסרת רקע עכשיו'; toast('הסרת הרקע לא הצליחה — הפריט יישמר עם התמונה המקורית'); }
      break;
    }
    case 'item-save': {
      const existing = id ? itemById(id) : null;
      const data = readItemForm(existing);
      if (existing) Object.assign(existing, data);
      else W().items.push({ id: uid(), wearCount: 0, lastWornAt: null, inLaundry: false, ...data });
      save(); closeSheet(); pendingItem = null; toast('הפריט נשמר בארון ✓');
      if (state.tab !== 'wardrobe') state.tab = 'wardrobe';
      render(); break;
    }
    case 'item-open': {
      const it = itemById(id); if (!it) break;
      openSheet(sheetTitle(esc(it.name)) +
        (it.img ? '<img class="preview-img" src="' + it.img + '">' : '<div class="empty">אין תמונה</div>') +
        '<p class="small">' + CAT_ICON[it.category] + ' ' + CAT_NAME[it.category] + ' · צבע: ' + esc(it.colorName) + ' · ' + (SEASONS.find(s => s.id === it.season) || {}).name +
        '<br>נלבש ' + (it.wearCount || 0) + ' פעמים' + (it.lastWornAt ? ' · אחרון: ' + fmtDate(it.lastWornAt) : '') + (it.inLaundry ? '<br>🧺 כרגע בכביסה' : '') + (it.notes ? '<br>' + esc(it.notes) : '') + '</p>' +
        '<div class="row-btns">' +
        '<button class="btn btn-yellow" data-act="laundry-toggle" data-id="' + it.id + '">' + (it.inLaundry ? 'חזר מהכביסה' : 'שלח לכביסה 🧺') + '</button>' +
        '<button class="btn btn-ghost" data-act="item-edit" data-id="' + it.id + '">עריכה</button>' +
        '<button class="btn btn-danger" data-act="item-delete" data-id="' + it.id + '">מחיקה</button>' +
        '<button class="btn btn-ghost" data-act="sheet-close">סגור</button></div>');
      break;
    }
    case 'item-edit': { const it = itemById(id); pendingItem = null; itemFormSheet(it); break; }
    case 'item-delete': {
      const w = W();
      w.items = w.items.filter(i => i.id !== id);
      w.outfits.forEach(o => { o.itemIds = o.itemIds.filter(x => x !== id); });
      w.packing.forEach(l => { l.entries = l.entries.filter(en => en.itemId !== id); });
      save(); closeSheet(); toast('הפריט נמחק'); render(); break;
    }
    case 'laundry-toggle': { const it = itemById(id); if (it) { it.inLaundry = !it.inLaundry; save(); } closeSheet(); render(); break; }
    case 'laundry-off': { const it = itemById(id); if (it) { it.inLaundry = false; save(); } render(); break; }

    /* --- outfits --- */
    case 'outfit-new':
      if (!W().items.length) { toast('קודם הוסיפו בגדים לארון'); break; }
      outfitDraft = { name: '', ids: new Set() }; outfitBuilderSheet(); break;
    case 'outfit-toggle': {
      const nameInput = document.getElementById('o-name'); if (nameInput) outfitDraft.name = nameInput.value;
      outfitDraft.ids.has(id) ? outfitDraft.ids.delete(id) : outfitDraft.ids.add(id);
      outfitBuilderSheet(); break;
    }
    case 'outfit-save': {
      const nameInput = document.getElementById('o-name');
      if (outfitDraft.ids.size < 1) { toast('בחרו לפחות פריט אחד'); break; }
      saveOutfitFromItems(outfitDraft.ids, nameInput ? nameInput.value.trim() : '');
      outfitDraft = null; closeSheet(); toast('השילוב נשמר ✓'); render(); break;
    }
    case 'outfit-delete':
      W().outfits = W().outfits.filter(o => o.id !== id);
      Object.keys(W().plans).forEach(d => { if (W().plans[d] === id) delete W().plans[d]; });
      save(); toast('השילוב נמחק'); render(); break;
    case 'save-suggestion': {
      const combo = lastCombos.find(c => comboKey(c) === el.dataset.key);
      if (combo) { saveOutfitFromItems(combo.map(i => i.id), 'שילוב מהסטייליסט'); toast('השילוב נשמר ברשימת השילובים ✓'); render(); }
      break;
    }
    case 'mark-worn': {
      let oid = id;
      if (oid.startsWith('suggestion-')) {
        const combo = lastCombos[Number(oid.split('-')[1])];
        if (!combo) break;
        oid = saveOutfitFromItems(combo.map(i => i.id), 'שילוב מהסטייליסט').id;
      }
      markWorn(oid, el.dataset.date || todayStr()); render(); break;
    }

    /* --- plan --- */
    case 'plan-pick': planPickSheet(el.dataset.date); break;
    case 'plan-assign': W().plans[el.dataset.date] = id; save(); closeSheet(); toast('השילוב נקבע ✓'); render(); break;
    case 'plan-clear': delete W().plans[el.dataset.date]; save(); closeSheet(); render(); break;

    /* --- shopping looks --- */
    case 'look-to-wishlist': {
      const look = lastLooks[Number(el.dataset.idx)];
      if (look) { look.items.forEach(it => W().wishlist.push({ id: uid(), name: it.query, link: STORES[0].url(it.query), bought: false })); save(); toast('הלוק נוסף לרשימת המשאלות 💛'); }
      break;
    }

    /* --- more pages --- */
    case 'more-menu': ui.morePage = 'menu'; render(); break;
    case 'more-go': ui.morePage = id; if (id === 'tryon') ui.tryonOutfitId = ui.tryonOutfitId || null; render(); break;

    /* --- packing --- */
    case 'pack-new': simpleInputSheet('רשימת אריזה חדשה', 'שם הרשימה', 'למשל: סוף שבוע בצפון', 'pack-create'); break;
    case 'pack-create': {
      const name = document.getElementById('simple-input').value.trim(); if (!name) { toast('כתבו שם לרשימה'); break; }
      W().packing.push({ id: uid(), name, entries: [] }); save(); closeSheet(); render(); break;
    }
    case 'pack-add': {
      const listId = id;
      const w = W();
      openSheet(sheetTitle('הוספת שורה לרשימה') +
        '<div class="field"><label>פריט מהארון:</label><div class="pick-grid">' +
        w.items.map(it => '<button class="pick-cell" data-act="pack-add-item" data-list="' + listId + '" data-id="' + it.id + '">' +
          (it.img ? '<img src="' + it.img + '">' : '<div class="noimg" style="background:' + it.colorHex + '">' + CAT_ICON[it.category] + '</div>') +
          '<div class="pn">' + esc(it.name) + '</div></button>').join('') + '</div></div>' +
        '<div class="field"><label>או טקסט חופשי:</label><input id="pack-free" placeholder="למשל: מטען לטלפון"></div>' +
        '<div class="row-btns"><button class="btn btn-primary" data-act="pack-add-free" data-list="' + listId + '">הוסף טקסט</button><button class="btn btn-ghost" data-act="sheet-close">סגור</button></div>');
      break;
    }
    case 'pack-add-item': {
      const list = W().packing.find(l => l.id === el.dataset.list); if (!list) break;
      list.entries.push({ id: uid(), itemId: id, text: '', packed: false }); save(); closeSheet(); render(); break;
    }
    case 'pack-add-free': {
      const list = W().packing.find(l => l.id === el.dataset.list); if (!list) break;
      const t = document.getElementById('pack-free').value.trim(); if (!t) { toast('כתבו טקסט לשורה'); break; }
      list.entries.push({ id: uid(), itemId: null, text: t, packed: false }); save(); closeSheet(); render(); break;
    }
    case 'pack-toggle': {
      const list = W().packing.find(l => l.id === el.dataset.list);
      const entry = list && list.entries.find(en => en.id === id);
      if (entry) { entry.packed = !entry.packed; save(); } render(); break;
    }
    case 'pack-remove': {
      const list = W().packing.find(l => l.id === el.dataset.list);
      if (list) { list.entries = list.entries.filter(en => en.id !== id); save(); } render(); break;
    }
    case 'pack-delete': W().packing = W().packing.filter(l => l.id !== id); save(); render(); break;

    /* --- wishlist --- */
    case 'wish-new': simpleInputSheet('משאלה חדשה', 'מה רוצים לקנות?', 'למשל: סניקרס לבנות', 'wish-create'); break;
    case 'wish-create': {
      const name = document.getElementById('simple-input').value.trim(); if (!name) { toast('כתבו שם לפריט'); break; }
      W().wishlist.push({ id: uid(), name, link: '', bought: false }); save(); closeSheet(); render(); break;
    }
    case 'wish-toggle': { const x = W().wishlist.find(w2 => w2.id === id); if (x) { x.bought = !x.bought; save(); } render(); break; }
    case 'wish-delete': W().wishlist = W().wishlist.filter(x => x.id !== id); save(); render(); break;
    case 'wish-link': {
      const x = W().wishlist.find(w2 => w2.id === id); if (!x) break;
      openSheet(sheetTitle('קישור קנייה') +
        '<p class="small">אפשר להדביק קישור שותפים משלכם — הוא יישמר על הפריט וייפתח בלחיצה מהרשימה.</p>' +
        '<div class="field"><label>קישור</label><input id="wish-link-input" value="' + esc(x.link || '') + '" placeholder="https://…"></div>' +
        '<div class="field"><label>או חיפוש מהיר בחנויות:</label><div class="chips">' +
        STORES.map(s => '<a class="chip" target="_blank" rel="noopener" href="' + s.url(x.name) + '">' + s.name + '</a>').join('') + '</div></div>' +
        '<div class="row-btns"><button class="btn btn-primary" data-act="wish-link-save" data-id="' + x.id + '">שמור קישור</button><button class="btn btn-ghost" data-act="sheet-close">ביטול</button></div>');
      break;
    }
    case 'wish-link-save': {
      const x = W().wishlist.find(w2 => w2.id === id);
      if (x) { x.link = document.getElementById('wish-link-input').value.trim(); save(); }
      closeSheet(); render(); break;
    }

    /* --- avatar / tryon --- */
    case 'avatar-edit': avatarSheet(); break;
    case 'av-skin': avatarDraft.skin = el.dataset.v; drawAvatarSheet(); break;
    case 'av-hair': avatarDraft.hair = el.dataset.v; drawAvatarSheet(); break;
    case 'av-haircolor': avatarDraft.hairColor = el.dataset.v; drawAvatarSheet(); break;
    case 'av-body': avatarDraft.body = el.dataset.v; drawAvatarSheet(); break;
    case 'avatar-save': W().avatar = { ...avatarDraft }; save(); closeSheet(); toast('האווטאר נשמר ✓'); render(); break;
    case 'tryon-open': {
      let oid = id;
      if (oid.startsWith('suggestion-')) {
        const combo = lastCombos[Number(oid.split('-')[1])];
        if (combo) oid = saveOutfitFromItems(combo.map(i => i.id), 'שילוב מהסטייליסט').id;
      }
      state.tab = 'more'; ui.morePage = 'tryon'; ui.tryonOutfitId = oid; save(); closeSheet(); render(); break;
    }
    case 'tryon-pick': ui.tryonOutfitId = id; render(); break;

    /* --- settings --- */
    case 'city-change': citySheet(); break;
    case 'city-search': {
      const q = document.getElementById('city-q').value.trim();
      const box = document.getElementById('city-results');
      if (!q) { toast('כתבו שם עיר'); break; }
      box.innerHTML = '<div class="small">מחפש…</div>';
      try {
        const results = await geocodeCity(q);
        box.innerHTML = results.length ? results.map((r, i) => '<button class="menu-item" data-act="city-pick" data-lat="' + r.lat + '" data-lon="' + r.lon + '" data-name="' + esc(r.name) + '"><span class="mi-ico">📍</span><span>' + esc(r.name) + '</span></button>').join('')
                                       : '<div class="small">לא נמצאה עיר בשם הזה. נסו באנגלית או בשם אחר.</div>';
      } catch (err) { box.innerHTML = '<div class="small">החיפוש נכשל — בדקו חיבור לאינטרנט ונסו שוב.</div>'; }
      break;
    }
    case 'city-pick':
      state.city = { name: el.dataset.name, lat: Number(el.dataset.lat), lon: Number(el.dataset.lon) };
      weatherCache = null; weatherDays = null; weatherFailed = false; save(); closeSheet(); toast('העיר עודכנה: ' + state.city.name); render(); break;
    case 'wipe':
      if (confirm('למחוק את כל נתוני הארון מהמכשיר הזה? אי אפשר לשחזר.')) {
        localStorage.removeItem(LS_KEY); state = loadState(); weatherDays = null; closeSheet(); render(); toast('כל הנתונים נמחקו מהמכשיר');
      }
      break;
  }
});

/* Photo input flow */
document.getElementById('photo-input').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  openSheet(sheetTitle('מעבד תמונה…') + '<div class="progress-note">מזהה צבע ומנסה להסיר את הרקע — הכול קורה כאן במכשיר. בפעם הראשונה זה יכול לקחת עד דקה.</div>');
  try {
    const dataURL = await fileToDataURL(file, 900);
    const color = await detectColor(dataURL);
    let img = dataURL, clean = false;
    try { img = await removeBg(dataURL); clean = true; } catch (err) { img = dataURL; clean = false; }
    pendingItem = { img, hasCleanBg: clean };
    itemFormSheet(null);
    // prefill suggestions
    const catSel = document.getElementById('f-category');
    const nameInput = document.getElementById('f-name');
    if (nameInput && !nameInput.value) nameInput.value = SINGULAR[catSel.value] + ' ' + color.name;
    sheetRoot.querySelectorAll('.swatch').forEach(s => s.classList.toggle('active', s.dataset.hex === color.hex));
    const cn = document.getElementById('f-colorname'); if (cn) cn.textContent = color.name;
    if (!clean) toast('הסרת הרקע לא הצליחה — אפשר לנסות שוב מתוך עריכת הפריט');
  } catch (err) {
    closeSheet(); toast('לא הצלחתי לקרוא את התמונה. נסו תמונה אחרת.');
  }
});

/* Keep references to the latest combos/looks for save actions */
const _renderToday = renderToday;
renderToday = async function(){
  const w = weatherDays ? weatherDays[todayStr()] : null;
  lastCombos = pickCombos(w);
  lastLooks = shoppingLooks(w);
  return _renderToday();
};

/* ---------- Init ---------- */
render();
fetchWeather().then(d => { weatherDays = d; render(); }).catch(() => { weatherFailed = true; if (state.tab === 'today') render(); });
