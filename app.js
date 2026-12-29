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
const STYLE_PROFILES = [
  { id: 'casual',  name: 'קז׳ואל יומיומי' },
  { id: 'elegant', name: 'אלגנטי' },
  { id: 'sporty',  name: 'ספורטיבי' },
  { id: 'street',  name: 'רחוב' },
  { id: 'classic', name: 'קלאסי' },
  { id: 'boho',    name: 'בוהו' },
  { id: 'minimal', name: 'מינימליסטי' },
];
const STYLE_NAME = Object.fromEntries(STYLE_PROFILES.map(s => [s.id, s.name]));

/* ---------- State ---------- */
function emptyWardrobe(){ return { items: [], outfits: [], plans: {}, packing: [], wishlist: [], avatar: null }; }
function emptyProfile(){ return { name: '', styles: [], gender: null, onboarded: false }; }
function loadState(){
  const fallbackCity = { name: 'תל אביב', lat: 32.0853, lon: 34.7818 };
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.wardrobe) { // current format: one personal wardrobe
        if (!s.profile) s.profile = emptyProfile();
        if (!s.profile.gender) s.profile.gender = null;
        // מין הפרופיל הוא המקור לסינון הלוקים; אם חסר ויש אווטאר — מאמצים את מין האווטאר הקיים
        if (!s.profile.gender && s.wardrobe.avatar && s.wardrobe.avatar.gender) s.profile.gender = s.wardrobe.avatar.gender;
        if (!s.lookFeedback) s.lookFeedback = {};
        if (!s.city) s.city = fallbackCity;
        if (!s.tab) s.tab = 'today';
        return s;
      }
      if (s && s.wardrobes) { // legacy format (two named wardrobes) → migrate the first one's data
        const first = s.wardrobes.elazar || s.wardrobes.hodaya || emptyWardrobe();
        return {
          wardrobe: first,
          profile: emptyProfile(),
          lookFeedback: {},
          city: s.city || fallbackCity,
          tab: s.tab || 'today',
        };
      }
    }
  } catch(e) {}
  return {
    wardrobe: emptyWardrobe(),
    profile: emptyProfile(),
    lookFeedback: {},
    city: fallbackCity,
    tab: 'today',
  };
}
let state = loadState();
function save(){ try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch(e){ toast('אזהרה: אחסון המכשיר מלא, ייתכן שתמונות חדשות לא יישמרו'); } }
function W(){ return state.wardrobe; }
function wardrobeTitle(){ return state.profile && state.profile.name ? 'הארון של ' + state.profile.name : 'הארון שלי'; }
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

/* ---------- Shopping looks (מאגר לוקים אמיתיים, מאומתים בחנות) ----------
   כל פריט: שם מוצר אמיתי, חנות, מחיר, תמונה מדף המוצר וקישור ישיר לעמוד המוצר.
   verifiedAt = תאריך האימות האחרון של כל הקישורים והמחירים במאגר.
   לרענון: עוברים על כל פריט, מוודאים שהקישור חי והמחיר עדכני, ומעדכנים verifiedAt. */
const LOOKS_VERIFIED_AT = '2026-12-29';
const TX = 'טרמינל X';
const TXIMG = 'https://media.terminalx.com/pub/media/catalog/product/cache/f112238e8de94b6d480bd02e7a9501b8/';
const SHOP_LOOKS = [
  { id: 'm1', name: 'חורף חם בעיר', gender: 'male', styles: ['casual', 'street'], palette: ['שחור', 'לבן'], tempMin: -5, tempMax: 16,
    items: [
      { name: 'מעיל פוך Downtown II — AZTEC', store: TX, price: 399, category: 'outer', color: 'שחור', url: 'https://www.terminalx.com/W723620008', img: TXIMG + 'w/7/w723620008-11731329481.jpg' },
      { name: 'סוודר סריג צווארון עגול שחור — ONLY & SONS', store: TX, price: 149.90, category: 'top', color: 'שחור', url: 'https://www.terminalx.com/K268900001', img: TXIMG + 'k/2/k268900001-11797934054.jpg' },
      { name: 'ג׳ינס סקיני שחור — MANGO', store: TX, price: 107.96, category: 'bottom', color: 'שחור', url: 'https://www.terminalx.com/r597540001', img: TXIMG + 'r/5/r597540001-11767871503.jpg' },
      { name: 'סניקרס Air Force 1 \'07 LV8 לבנות — NIKE', store: TX, price: 549.90, category: 'shoes', color: 'לבן', url: 'https://www.terminalx.com/r741890001', img: TXIMG + 'r/7/r741890001-11771244404.jpg' },
    ] },
  { id: 'm2', name: 'אלגנטי נקי', gender: 'male', styles: ['elegant', 'classic', 'minimal'], palette: ['שחור', 'אפור', 'לבן'], tempMin: 8, tempMax: 22,
    items: [
      { name: 'בלייזר בגזרה מחויטת שחור — TERMINAL X', store: TX, price: 199.92, category: 'outer', color: 'שחור', url: 'https://www.terminalx.com/r925230001', img: TXIMG + 'r/9/r925230001-11793801105.jpg' },
      { name: 'סוודר גולף סריג דק שחור — MANGO', store: TX, price: 399.90, category: 'top', color: 'שחור', url: 'https://www.terminalx.com/k130900001', img: TXIMG + 'k/1/k130900001-11795685704.jpg' },
      { name: 'מכנסי צ׳ינו אפור כהה — JACK AND JONES', store: TX, price: 119.90, category: 'bottom', color: 'אפור', url: 'https://www.terminalx.com/brands/jack-and-jones/K268490001', img: TXIMG + 'k/2/k268490001-11797872227.jpg' },
      { name: 'סניקרס Air Force 1 \'07 LV8 לבנות — NIKE', store: TX, price: 549.90, category: 'shoes', color: 'לבן', url: 'https://www.terminalx.com/r741890001', img: TXIMG + 'r/7/r741890001-11771244404.jpg' },
    ] },
  { id: 'm3', name: 'ספורט נינוח', gender: 'male', styles: ['sporty', 'casual', 'street'], palette: ['לבן', 'שחור'], tempMin: 10, tempMax: 24,
    items: [
      { name: 'סווטשירט קפוצ׳ון אוף ווייט — FUNKY BUDDHA', store: TX, price: 199.90, category: 'top', color: 'לבן', url: 'https://www.terminalx.com/k408780002', img: TXIMG + 'k/4/k408780002-11797420905.jpg' },
      { name: 'מכנסי טרנינג ג׳וגר אוף ווייט — FUNKY BUDDHA', store: TX, price: 159.90, category: 'bottom', color: 'לבן', url: 'https://www.terminalx.com/K408910002', img: TXIMG + 'k/4/k408910002-11797420905.jpg' },
      { name: 'סניקרס Air Force 1 \'07 LV8 לבנות — NIKE', store: TX, price: 549.90, category: 'shoes', color: 'לבן', url: 'https://www.terminalx.com/r741890001', img: TXIMG + 'r/7/r741890001-11771244404.jpg' },
    ] },
  { id: 'w1', name: 'קלאסי חורפי', gender: 'female', styles: ['classic', 'elegant', 'minimal'], palette: ['אפור', 'בז׳', 'שחור'], tempMin: -5, tempMax: 18,
    items: [
      { name: 'מעיל ארוך עם דשים אפור כהה — MANGO', store: TX, price: 599.90, category: 'outer', color: 'אפור', url: 'https://www.terminalx.com/k277260008', img: TXIMG + 'k/2/k277260008-11797331158.jpg' },
      { name: 'סוודר צמר צווארון עגול בז׳ — MANGO', store: TX, price: 229.90, category: 'top', color: 'בז׳', url: 'https://www.terminalx.com/k125360008', img: TXIMG + 'k/1/k125360008-11795024504.jpg' },
      { name: 'ג׳ינס JESSIE שחור — MANGO', store: TX, price: 139.95, category: 'bottom', color: 'שחור', url: 'https://www.terminalx.com/r995920001', img: TXIMG + 'r/9/r995920001-11795414207.jpg' },
      { name: 'מגפיים מחודדים עקב נמוך שחורים — TERMINAL X', store: TX, price: 174.93, category: 'shoes', color: 'שחור', url: 'https://www.terminalx.com/K010310001', img: TXIMG + 'k/0/k010310001-11797148537.jpg' },
    ] },
  { id: 'w2', name: 'קז׳ואל חורפי', gender: 'female', styles: ['casual', 'sporty'], palette: ['כחול', 'שחור', 'לבן'], tempMin: -5, tempMax: 15,
    items: [
      { name: 'מעיל פוך ארוך Brooklyn כחול עננים — AZTEC', store: TX, price: 599, category: 'outer', color: 'כחול', url: 'https://www.terminalx.com/w723892078', img: TXIMG + 'w/7/w723892078-11731329950.jpg' },
      { name: 'סוודר סריג צווארון V שחור — AMERICAN EAGLE', store: TX, price: 119.94, category: 'top', color: 'שחור', url: 'https://www.terminalx.com/k384655064?color=9110', img: TXIMG + 'k/3/k384655064-11796843710.jpg' },
      { name: 'ג׳ינס בגזרה ישרה ג׳ינס כהה — VERO MODA', store: TX, price: 209.90, category: 'bottom', color: 'ג׳ינס', url: 'https://www.terminalx.com/Z283310001', img: TXIMG + 'z/2/z283310001-11641982390.jpg' },
      { name: 'סניקרס Air Force 1 \'07 לבנות — NIKE', store: TX, price: 549.90, category: 'shoes', color: 'לבן', url: 'https://www.terminalx.com/w499350001?color=8326', img: TXIMG + 'w/4/w499350001-11756884820.jpg' },
    ] },
  { id: 'w3', name: 'בורדו לערב', gender: 'female', styles: ['elegant', 'boho'], palette: ['בורדו', 'שחור'], tempMin: 8, tempMax: 20,
    items: [
      { name: 'סוודר סרוג צמות בורדו — STRONGFUL', store: TX, price: 180, category: 'top', color: 'בורדו', url: 'https://www.terminalx.com/brands/strongful/K438630001', img: TXIMG + 'k/4/k438630001-11797927678.jpg' },
      { name: 'ג׳ינס ארוך בגזרה ישרה שחור — ONLY', store: TX, price: 119.96, category: 'bottom', color: 'שחור', url: 'https://www.terminalx.com/default-category/r478690002', img: TXIMG + 'r/4/r478690002-11766992823.jpg' },
      { name: 'מגפוני עקב ״אודל״ בורדו — BLACK X WHITE', store: TX, price: 299.25, category: 'shoes', color: 'בורדו', url: 'https://www.terminalx.com/r466250017', img: TXIMG + 'r/4/r466250017-11795437605.jpg' },
    ] },
];
/* משפחות צבע להתאמת "יש לך בארון" מול צבעי הפריטים בארון (שמות מהפלטה) */
const COLOR_FAMILIES = {
  'שחור': ['שחור'], 'לבן': ['לבן'], 'אפור': ['אפור'],
  'כחול': ['כחול', 'תכלת', 'ג׳ינס'], 'ג׳ינס': ['ג׳ינס', 'כחול', 'תכלת'],
  'בז׳': ['בז׳', 'חום', 'חאקי'], 'בורדו': ['בורדו', 'אדום'],
  'ורוד': ['ורוד'], 'ירוק': ['ירוק', 'חאקי'], 'צהוב': ['צהוב', 'כתום'],
};
function ownedFor(lookItem){
  const fam = COLOR_FAMILIES[lookItem.color] || [lookItem.color];
  return W().items.find(i => !i.inLaundry && i.category === lookItem.category && fam.includes(i.colorName)) || null;
}
function fmtPrice(n){ return '₪' + (Math.round(n * 100) / 100).toLocaleString('he-IL', { maximumFractionDigits: 2 }); }
function lookScore(look, weather){
  let s = 0;
  const myStyles = (state.profile && state.profile.styles) || [];
  // התאמת סגנון יחסית: שיעור סגנונות הלוק שהמשתמש בחר, עד 10 נקודות.
  // ככה גם בחירת הרבה סגנונות או "הכול" לא מנפחת את הציון — במצב "הכול" כל הלוקים שווים ברכיב הסגנון, והדירוג נשען על מזג האוויר ועל משוב קודם.
  if (look.styles.length) s += 10 * look.styles.filter(x => myStyles.includes(x)).length / look.styles.length;
  const t = weather ? weather.high : 20;
  if (t >= look.tempMin && t <= look.tempMax) s += 6;              // התאמה למזג האוויר היום
  else s -= Math.min(6, Math.abs(t < look.tempMin ? look.tempMin - t : t - look.tempMax) / 2);
  const fb = state.lookFeedback ? state.lookFeedback[look.id] : null;
  if (fb === 'like') s += 5;                                       // משוב קודם של המשתמש
  if (fb === 'dislike') s -= 8;
  return s;
}
function buildLooks(weather){
  const av = W().avatar;
  // סינון הלוקים לפי מין הפרופיל תמיד (לא רק כשיש אווטאר); מין האווטאר הוא רק גיבוי לנתונים ישנים
  const gender = (state.profile && state.profile.gender) || (av && av.gender ? av.gender : null);
  let pool = SHOP_LOOKS.filter(l => l.items.every(it => it.name && it.price > 0 && it.img && it.url));
  if (gender) pool = pool.filter(l => l.gender === gender);
  return pool
    .map(l => {
      const items = l.items.map(it => ({ ...it, owned: ownedFor(it) }));
      const total = items.reduce((sum, it) => sum + it.price, 0);
      const missing = items.filter(it => !it.owned);
      const missingTotal = missing.reduce((sum, it) => sum + it.price, 0);
      return { ...l, items, total, missing, missingTotal, score: lookScore(l, weather) };
    })
    .sort((a, b) => b.score - a.score);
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
  const wsLabel = document.getElementById('ws-label');
  if (wsLabel) wsLabel.textContent = wardrobeTitle();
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
    '<section class="hero"><div class="hero-kicker">' + esc(wardrobeTitle()) + ' · ' + dayLabel(ds) + ' ' + fmtDate(ds) + '</div>' +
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
  const looks = lastLooks;
  if (!looks.length) return '<div class="empty">אין כרגע לוקים מאומתים להצגה.</div>';
  return looks.map((look, li) => {
    const fb = state.lookFeedback ? state.lookFeedback[look.id] : null;
    return '<div class="outfit-card"><h3>' + esc(look.name) + '</h3>' +
    '<div class="small" style="margin-bottom:6px">' + look.styles.map(s => esc(STYLE_NAME[s] || s)).join(' · ') + ' · סך הכול ' + fmtPrice(look.total) + '</div>' +
    look.items.map(it =>
      '<div class="shop-item"><img class="look-img" src="' + it.img + '" alt="" loading="lazy">' +
      '<span class="grow">' + esc(it.name) + '<br><span class="small">' + esc(it.store) + ' · ' + fmtPrice(it.price) + '</span>' +
      (it.owned ? '<br><span class="owned-badge">יש לך בארון ✓ (' + esc(it.owned.name) + ')</span>' : '') + '</span>' +
      (it.owned ? '' : '<a class="store-link" target="_blank" rel="noopener" href="' + it.url + '">למוצר</a>') + '</div>').join('') +
    (look.missing.length < look.items.length
      ? '<div class="small">לקנייה נשארו ' + look.missing.length + ' פריטים: <b>' + fmtPrice(look.missingTotal) + '</b> (השאר כבר יש לך בארון)</div>'
      : '<div class="small">מחירי החנות כפי שאומתו ב־' + LOOKS_VERIFIED_AT + '; המלאי והמחיר הסופי באתר החנות.</div>') +
    '<div class="card-actions">' +
    (look.missing.length ? '<button class="btn btn-yellow" data-act="look-to-wishlist" data-idx="' + li + '">הוסף רק את החסרים למשאלות</button>' : '<span class="small">🎉 כל הלוק כבר אצלך בארון</span>') +
    '<button class="btn ' + (fb === 'like' ? 'btn-primary' : 'btn-ghost') + '" data-act="look-like" data-idx="' + li + '">💛 הסגנון שלי</button>' +
    '<button class="btn ' + (fb === 'dislike' ? 'btn-danger' : 'btn-ghost') + '" data-act="look-dislike" data-idx="' + li + '">לא הסגנון שלי</button>' +
    '</div></div>';
  }).join('');
}

let catFilter = 'all';
function renderWardrobe(){
  const w = W();
  const items = w.items.filter(i => catFilter === 'all' || i.category === catFilter);
  view.innerHTML =
    '<h1 class="page-title">' + esc(wardrobeTitle()) + '</h1>' +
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
      '<span class="grow">' + esc(x.name) + (x.price ? '<br><span class="small">' + fmtPrice(x.price) + '</span>' : '') + (x.link ? '<br><a class="small" target="_blank" rel="noopener" href="' + esc(x.link) + '">קישור קנייה</a>' : '') + '</span>' +
      '<button class="btn btn-ghost" data-act="wish-link" data-id="' + x.id + '">קישור</button>' +
      '<button class="btn btn-danger" data-act="wish-delete" data-id="' + x.id + '">✕</button></div>').join('')
    : '<div class="empty">הרשימה ריקה. ראיתם משהו שאתם רוצים? הוסיפו אותו כאן.</div>') +
    '<button class="fab" data-act="wish-new"><span class="plus">+</span> הוסף משאלה</button>';
}

function renderSettings(){
  view.innerHTML = backBtn() + '<h1 class="page-title">הגדרות ופרטיות</h1>' +
    '<div class="outfit-card"><h3>🎨 הסטייל שלי</h3>' +
    '<div class="small" style="margin-bottom:8px">' + (state.profile.name ? 'שם: <b>' + esc(state.profile.name) + '</b><br>' : '') +
    (state.profile.gender ? 'מין: <b>' + (state.profile.gender === 'male' ? 'גבר' : 'אישה') + '</b> — הלוקים לקנייה מסוננים לפיו.<br>' : '') +
    'סגנונות: <b>' + ((state.profile.styles || []).map(s => STYLE_NAME[s] || s).join(', ') || 'טרם נבחרו') + '</b>. הסטייליסט מדרג לפיהם את הלוקים לקנייה.</div>' +
    '<button class="btn btn-primary" data-act="profile-edit">ערוך שם, מין וסגנון</button></div>' +
    '<div class="outfit-card"><h3>🌦️ עיר לתחזית מזג האוויר</h3>' +
    '<div class="small" style="margin-bottom:8px">העיר הנוכחית: <b>' + esc(state.city.name) + '</b>. הסטייליסט והתכנון השבועי משתמשים בתחזית של העיר הזו (מקור: Open-Meteo).</div>' +
    '<button class="btn btn-primary" data-act="city-change">שנה עיר</button></div>' +
    '<div class="outfit-card"><h3>🔒 הפרטיות שלכם</h3>' +
    '<p class="small" style="line-height:1.6">בגרסת הווב העצמאית הזו, <b>כל הנתונים — תמונות הבגדים, השילובים, התכנון והאווטאר — נשמרים מקומית על המכשיר שלכם בלבד</b> (אחסון מקומי של הדפדפן). אין שרת, אין חשבון ואין שליחה של התמונות לשום גורם. הסרת הרקע מהתמונות מתבצעת בתוך הדפדפן במכשיר. שם העיר שבחרתם נשלח לשירות מזג האוויר Open-Meteo כדי לקבל תחזית. קישורי הקנייה מובילים לאתרי חנויות חיצוניים.</p>' +
    '<p><a class="store-link" href="privacy/" target="_blank" rel="noopener">מדיניות הפרטיות המלאה</a></p></div>' +
    '<div class="outfit-card"><h3>🗑️ מחיקת כל הנתונים</h3>' +
    '<p class="small">מוחק את הארון, השילובים, הרשימות והאווטאר מהמכשיר הזה. אי אפשר לשחזר.</p>' +
    '<button class="btn btn-danger" data-act="wipe">מחק הכול מהמכשיר</button></div>';
}

/* ---------- Avatar & try-on ---------- */
const SKIN_TONES = ['#FFE0BD', '#F1C27D', '#E0AC69', '#C68642', '#8D5524'];
const HAIR_COLORS = ['#1B1B1B', '#4A2F1B', '#8A5A2B', '#B5522D', '#C0C0C0'];
/* בונה האווטאר מתחיל תמיד בבחירת מין; אפשרויות השיער/זקן תלויות במין */
const AVATAR_GENDERS = [ { id: 'male', name: 'גבר' }, { id: 'female', name: 'אישה' } ];
const HAIR_BY_GENDER = {
  male:   [['short', 'קצר מסודר'], ['curly', 'קצר מתולתל'], ['long', 'ארוך'], ['bald', 'קרחת / בלי שיער']],
  female: [['long', 'ארוך חלק'], ['wavy', 'ארוך גלי'], ['short', 'קצר'], ['curly', 'מתולתל'], ['bun', 'אסוף (קוקו / גולגול)']],
};
const BEARD_OPTS = [['none', 'בלי זקן'], ['short', 'זקן קצר'], ['full', 'זקן מלא']];
const AVATAR_DEFAULTS = {
  male:   { hair: 'short', body: 'regular', beard: 'none' },
  female: { hair: 'long',  body: 'regular', beard: 'none' },
};
function shadeHex(hex, f){
  const n = parseInt(String(hex).slice(1), 16);
  if (isNaN(n)) return hex;
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f <= 1) { r = Math.round(r * f); g = Math.round(g * f); b = Math.round(b * f); }
  else { const t = Math.min(1, f - 1); r = Math.round(r + (255 - r) * t); g = Math.round(g + (255 - g) * t); b = Math.round(b + (255 - b) * t); }
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

const AVATAR_METRICS = {
  male:   { slim: { sh: 47, waist: 39, hip: 43, arm: 13 }, regular: { sh: 57, waist: 45, hip: 49, arm: 15 }, wide: { sh: 69, waist: 57, hip: 59, arm: 18 } },
  female: { slim: { sh: 43, waist: 33, hip: 45, arm: 12 }, regular: { sh: 51, waist: 39, hip: 53, arm: 14 }, wide: { sh: 61, waist: 51, hip: 63, arm: 16 } },
};
let avatarSeq = 0;

function avatarSVG(av, outfit){
  av = av || { gender: 'male', skin: SKIN_TONES[1], hair: 'short', hairColor: HAIR_COLORS[0], body: 'regular', beard: 'none' };
  const gender = av.gender === 'female' ? 'female' : 'male';
  const M = (AVATAR_METRICS[gender] && AVATAR_METRICS[gender][av.body]) || AVATAR_METRICS[gender].regular;
  const sh = M.sh, waist = M.waist, hip = M.hip, arm = M.arm;
  const skin = av.skin, skinSh = shadeHex(skin, 0.86), skinDk = shadeHex(skin, 0.74);
  const hairC = av.hairColor, hairSh = shadeHex(hairC, 0.74);
  const uid = 'av' + (++avatarSeq);
  const o = outfit || {};
  const dress = o.dress || null, topIt = o.top || null, outerIt = o.outer || null, bottomIt = o.bottom || null, shoesIt = o.shoes || null, accIt = o.accessory || null;
  const isSkirt = !dress && bottomIt && /חצאית/.test(bottomIt.name || '');
  const topCol = dress ? dress.colorHex : (topIt ? topIt.colorHex : '#EFE7D6');
  const outerCol = outerIt ? outerIt.colorHex : null;
  const bottomCol = bottomIt ? bottomIt.colorHex : '#66788E';
  const shoeCol = shoesIt ? shoesIt.colorHex : '#454545';
  const sleeveCol = outerCol || topCol;

  /* --- נתיב פלג גוף עליון (חולצה/שמלה/מעיל פנימי) --- */
  function torsoPath(hemY, hemHalf){
    return 'M 136 137 ' +
      'C ' + (138 - sh) + ' 139 ' + (147 - sh) + ' 144 ' + (150 - sh) + ' 158 ' +
      'C ' + (147 - sh) + ' 182 ' + (147 - waist) + ' 197 ' + (150 - waist) + ' 215 ' +
      'C ' + (152 - waist) + ' 227 ' + (149 - hemHalf) + ' 232 ' + (150 - hemHalf) + ' ' + hemY + ' ' +
      'L ' + (150 + hemHalf) + ' ' + hemY + ' ' +
      'C ' + (151 + hemHalf) + ' 232 ' + (148 + waist) + ' 227 ' + (150 + waist) + ' 215 ' +
      'C ' + (153 + waist) + ' 197 ' + (153 + sh) + ' 182 ' + (150 + sh) + ' 158 ' +
      'C ' + (153 + sh) + ' 144 ' + (162 + sh) + ' 139 164 137 ' +
      'Q 150 146 136 137 Z';
  }
  /* --- חצאית --- */
  function skirtPath(topY, hemY, wHalf){
    const fl = wHalf + 30;
    return 'M ' + (150 - wHalf) + ' ' + topY + ' ' +
      'C ' + (146 - wHalf) + ' ' + (topY + 22) + ' ' + (144 - fl) + ' ' + (hemY - 16) + ' ' + (150 - fl) + ' ' + (hemY - 4) + ' ' +
      'Q 150 ' + (hemY + 9) + ' ' + (150 + fl) + ' ' + (hemY - 4) + ' ' +
      'C ' + (156 + fl) + ' ' + (hemY - 16) + ' ' + (154 + wHalf) + ' ' + (topY + 22) + ' ' + (150 + wHalf) + ' ' + topY + ' ' +
      'Q 150 ' + (topY + 9) + ' ' + (150 - wHalf) + ' ' + topY + ' Z';
  }
  /* --- פאנל מעיל (צד אחד) --- */
  function coatPanel(s){
    return 'M ' + (150 + s * 14) + ' 137 ' +
      'C ' + (150 + s * (sh + 12)) + ' 139 ' + (150 + s * (sh + 3)) + ' 144 ' + (150 + s * sh) + ' 158 ' +
      'C ' + (150 + s * (sh + 3)) + ' 205 ' + (150 + s * (hip + 7)) + ' 250 ' + (150 + s * (hip + 5)) + ' 294 ' +
      'L ' + (150 + s * 8) + ' 294 ' +
      'C ' + (150 + s * 11) + ' 235 ' + (150 + s * 13) + ' 185 ' + (150 + s * 12) + ' 145 ' +
      'Q ' + (150 + s * 13) + ' 139 ' + (150 + s * 14) + ' 137 Z';
  }
  function lapel(s){
    return 'M ' + (150 + s * 14) + ' 137 L ' + (150 + s * 12) + ' 146 L ' + (150 + s * 20) + ' 184 L ' + (150 + s * 28) + ' 149 Q ' + (150 + s * 20) + ' 138 ' + (150 + s * 14) + ' 137 Z';
  }
  /* --- זרוע: נקודות על עקומת בזייה ריבועית + רצועת בד מלאה (שרוול) --- */
  function armGeom(s){
    const g = { sx: 150 + s * (sh - 3), sy: 156, ex: 150 + s * (sh + 7), ey: 206, wx: 150 + s * (sh + 3), wy: 249 };
    g.at = t => { const u = 1 - t; return [u * u * g.sx + 2 * u * t * g.ex + t * t * g.wx, u * u * g.sy + 2 * u * t * g.ey + t * t * g.wy]; };
    g.sub = (t0, t1) => {
      const p0 = g.at(t0), p1 = g.at(t1);
      const cx = (1 - t0) * (1 - t1) * g.sx + (t0 * (1 - t1) + t1 * (1 - t0)) * g.ex + t0 * t1 * g.wx;
      const cy = (1 - t0) * (1 - t1) * g.sy + (t0 * (1 - t1) + t1 * (1 - t0)) * g.ey + t0 * t1 * g.wy;
      return 'M ' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' Q ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
    };
    /* רצועת בד מלאה לאורך הזרוע: דגימת העקומה ובניית מצולע עם רוחב משתנה — נראה כמו שרוול אמיתי, בלי כדור בקצה */
    g.band = (t0, t1, w0, w1) => {
      const N = 8, L = [], R = [];
      for (let i = 0; i <= N; i++) {
        const t = t0 + (t1 - t0) * i / N, u = 1 - t;
        const px = u * u * g.sx + 2 * u * t * g.ex + t * t * g.wx;
        const py = u * u * g.sy + 2 * u * t * g.ey + t * t * g.wy;
        let dx = 2 * u * (g.ex - g.sx) + 2 * t * (g.wx - g.ex);
        let dy = 2 * u * (g.ey - g.sy) + 2 * t * (g.wy - g.ey);
        const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
        const w = (w0 + (w1 - w0) * i / N) / 2;
        L.push((px - dy * w).toFixed(1) + ' ' + (py + dx * w).toFixed(1));
        R.push((px + dy * w).toFixed(1) + ' ' + (py - dx * w).toFixed(1));
      }
      return 'M ' + L.join(' L ') + ' L ' + R.reverse().join(' L ') + ' Z';
    };
    return g;
  }
  function shoePath(ax, col){
    return '<path d="M ' + (ax - 13) + ' 386 L ' + (ax - 13) + ' 376 Q ' + (ax - 13) + ' 365 ' + (ax - 2) + ' 364 L ' + (ax + 7) + ' 364 Q ' + (ax + 15) + ' 365 ' + (ax + 15) + ' 375 L ' + (ax + 15) + ' 386 Z" fill="' + col + '"/>' +
      '<rect x="' + (ax - 14) + '" y="382.5" width="30" height="4.5" rx="2.2" fill="' + shadeHex(col, 0.72) + '"/>';
  }

  let s = '<svg class="avatar-svg" viewBox="0 0 300 400" width="100%" height="100%" aria-label="אווטאר" role="img">' +
    '<defs><linearGradient id="' + uid + 'bg" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#FFE45C"/><stop offset="1" stop-color="#FBD9E2"/></linearGradient></defs>' +
    /* רקע: קשת רכה בצבעי המותג + הילת ראש + צל רצפה */
    '<path d="M58 394 L58 170 A92 92 0 0 1 242 170 L242 394 Z" fill="url(#' + uid + 'bg)" opacity="0.55"/>' +
    '<circle cx="150" cy="126" r="78" fill="#FFFFFF" opacity="0.35"/>' +
    '<ellipse cx="150" cy="388" rx="86" ry="9" fill="#111111" opacity="0.09"/>';

  /* --- שכבת שיער אחורית (שיער ארוך/בוב) --- */
  if (av.hair === 'long' && gender === 'female') {
    s += '<path d="M150 28 C120 28 105 52 107 88 L109 210 Q110 224 122 224 L178 224 Q190 224 191 210 L193 88 C195 52 180 28 150 28 Z" fill="' + hairC + '"/>';
  } else if (av.hair === 'wavy' && gender === 'female') {
    s += '<path d="M150 28 C120 28 104 54 108 86 C102 104 112 116 107 132 C102 148 112 158 109 176 C106 194 112 206 111 218 Q112 228 124 228 L176 228 Q188 228 189 218 C188 206 194 194 191 176 C188 158 198 148 193 132 C188 116 198 104 192 86 C196 54 180 28 150 28 Z" fill="' + hairC + '"/>';
  } else if (av.hair === 'short' && gender === 'female') { /* בוב */
    s += '<path d="M150 30 C121 30 106 54 108 90 L109 128 Q110 141 121 141 L179 141 Q190 141 191 128 L192 90 C194 54 179 30 150 30 Z" fill="' + hairC + '"/>';
  } else if (av.hair === 'long' && gender === 'male') {
    s += '<path d="M150 30 C122 30 108 52 110 84 L111 176 Q112 189 122 189 L178 189 Q188 189 189 176 L190 84 C192 52 178 30 150 30 Z" fill="' + hairC + '"/>';
  }

  /* --- רגליים: מכנסיים / רגליים חשופות --- */
  if (!dress && !isSkirt) {
    const ao = 20; /* רוחב קרסול חיצוני */
    s += '<path d="M ' + (150 - hip) + ' 238 C ' + (150 - hip + (hip - ao) * 0.4) + ' 290 ' + (150 - hip + (hip - ao) * 0.72) + ' 330 ' + (150 - ao) + ' 366 Q ' + (150 - ao) + ' 373 ' + (150 - ao + 7) + ' 373 L 143 373 Q 148 373 148 366 L 149 308 L 151 308 L 152 366 Q 152 373 157 373 L ' + (150 + ao - 7) + ' 373 Q ' + (150 + ao) + ' 373 ' + (150 + ao) + ' 366 C ' + (150 + hip - (hip - ao) * 0.72) + ' 330 ' + (150 + hip - (hip - ao) * 0.4) + ' 290 ' + (150 + hip) + ' 238 Z" fill="' + bottomCol + '"/>' +
      '<rect x="' + (150 - hip) + '" y="238" width="' + (hip * 2) + '" height="11" rx="4" fill="' + shadeHex(bottomCol, 0.84) + '"/>' +
      '<path d="M ' + (150 - hip + 8) + ' 262 L ' + (150 - 8) + ' 262" stroke="' + shadeHex(bottomCol, 0.84) + '" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>' +
      '<path d="M ' + (150 + 8) + ' 262 L ' + (150 + hip - 8) + ' 262" stroke="' + shadeHex(bottomCol, 0.84) + '" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>';
  } else {
    s += '<path d="M ' + (150 - hip * 0.44) + ' 250 Q ' + (150 - 17) + ' 308 ' + (150 - 14) + ' 364" stroke="' + skin + '" stroke-width="16.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M ' + (150 + hip * 0.44) + ' 250 Q ' + (150 + 17) + ' 308 ' + (150 + 14) + ' 364" stroke="' + skin + '" stroke-width="16.5" fill="none" stroke-linecap="round"/>';
  }

  /* --- צוואר + צל מתחת ללסת --- */
  s += '<path d="M139 106 L161 106 L161 142 Q150 148 139 142 Z" fill="' + skin + '"/>' +
    '<path d="M139 110 L161 110 L161 124 Q150 131 139 124 Z" fill="' + skinSh + '" opacity="0.55"/>';

  /* --- בגדי גוף --- */
  if (dress) {
    s += '<path d="' + torsoPath(234, waist + 1) + '" fill="' + topCol + '"/>';
    s += '<path d="' + skirtPath(226, outerCol ? 320 : 294, waist + 2) + '" fill="' + topCol + '"/>';
    s += '<path d="M ' + (150 - waist) + ' 232 Q 150 236 ' + (150 + waist) + ' 232" stroke="' + shadeHex(topCol, 0.84) + '" stroke-width="2.5" fill="none" opacity="0.35"/>';
  } else {
    s += '<path d="' + torsoPath(240, hip + 1) + '" fill="' + topCol + '"/>' +
      (outerCol ? '' : '<path d="M 136 137 Q 150 146 164 137" stroke="' + shadeHex(topCol, 0.88) + '" stroke-width="4" fill="none" stroke-linecap="round"/>');
    if (isSkirt) {
      s += '<path d="' + skirtPath(230, outerCol ? 318 : 292, waist + 2) + '" fill="' + bottomCol + '"/>' +
        '<path d="M ' + (150 - waist - 2) + ' 234 Q 150 238 ' + (150 + waist + 2) + ' 234" stroke="' + shadeHex(bottomCol, 0.84) + '" stroke-width="2.5" fill="none" opacity="0.35"/>';
    }
  }
  if (outerCol) {
    s += '<path d="' + coatPanel(-1) + '" fill="' + outerCol + '"/>' +
      '<path d="' + coatPanel(1) + '" fill="' + outerCol + '"/>' +
      '<path d="' + lapel(-1) + '" fill="' + shadeHex(outerCol, 0.85) + '"/>' +
      '<path d="' + lapel(1) + '" fill="' + shadeHex(outerCol, 0.85) + '"/>';
  }

  /* --- זרועות: שרוול כרצועת בד מלאה + אמה + כף יד --- */
  [-1, 1].forEach(sd => {
    const g = armGeom(sd);
    s += '<path d="' + g.sub(0, 1) + '" stroke="' + skin + '" stroke-width="' + arm + '" fill="none" stroke-linecap="round"/>';
    if (outerCol) {
      s += '<path d="' + g.band(0, 0.97, arm + 8, arm + 4) + '" fill="' + outerCol + '"/>';
      s += '<path d="' + g.band(0.87, 0.985, arm + 5, arm + 4.2) + '" fill="' + shadeHex(outerCol, 0.85) + '"/>';
    } else {
      s += '<path d="' + g.band(0.02, 0.36, arm + 5.5, arm + 2) + '" fill="' + sleeveCol + '"/>';
      s += '<path d="' + g.band(0.325, 0.375, arm + 2.6, arm + 2.2) + '" fill="' + shadeHex(sleeveCol, 0.86) + '"/>';
    }
    s += '<circle cx="' + g.wx + '" cy="' + (g.wy + 5) + '" r="' + (arm * 0.54) + '" fill="' + skin + '"/>';
  });

  /* --- נעליים --- */
  s += shoePath(138, shoeCol) + shoePath(162, shoeCol);

  /* --- מסת שיער מאחורי הפנים (יוצרת רצועת שיער נקייה מעל המצח ובצדדים) --- */
  if (av.hair !== 'bald') {
    s += '<ellipse cx="150" cy="80" rx="35.5" ry="44" fill="' + hairC + '"/>';
  }

  /* --- ראש: אוזניים + פנים --- */
  s += '<ellipse cx="115.5" cy="94" rx="5.5" ry="9" fill="' + skin + '"/>' +
    '<ellipse cx="184.5" cy="94" rx="5.5" ry="9" fill="' + skin + '"/>' +
    '<ellipse cx="150" cy="90" rx="33" ry="39" fill="' + skin + '"/>' +
    /* סומק עדין */
    '<ellipse cx="125" cy="104" rx="6.5" ry="3.6" fill="#F0969B" opacity="' + (gender === 'female' ? 0.38 : 0.15) + '"/>' +
    '<ellipse cx="175" cy="104" rx="6.5" ry="3.6" fill="#F0969B" opacity="' + (gender === 'female' ? 0.38 : 0.15) + '"/>';

  /* --- זקן (לפני הפה, כדי שהפה יישב מעליו) --- */
  if (gender === 'male' && av.beard === 'short') {
    /* זקן קצר = רצועה לאורך הלסת: אליפסת פנים בצבע שיער ומעליה אליפסת עור קטנה יותר */
    s += '<ellipse cx="150" cy="90" rx="33" ry="39" fill="' + hairC + '" opacity="0.94"/>' +
      '<ellipse cx="150" cy="82" rx="29.5" ry="34.5" fill="' + skin + '"/>';
  } else if (gender === 'male' && av.beard === 'full') {
    s += '<path d="M118 86 C119 120 131 148 150 148 C169 148 181 120 182 86 C177 112 165 122 150 122 C135 122 123 112 118 86 Z" fill="' + hairC + '" opacity="0.97"/>';
  }

  /* --- תווי פנים --- */
  s += '<path d="M128.5 76 Q137 72 145.5 75.5" stroke="' + hairSh + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M154.5 75.5 Q163 72 171.5 76" stroke="' + hairSh + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="137" cy="91" rx="5.6" ry="6.8" fill="#FFFFFF"/>' +
    '<ellipse cx="163" cy="91" rx="5.6" ry="6.8" fill="#FFFFFF"/>' +
    '<circle cx="137" cy="91.6" r="3.1" fill="#33261E"/>' +
    '<circle cx="163" cy="91.6" r="3.1" fill="#33261E"/>' +
    '<circle cx="138.2" cy="90.2" r="1.1" fill="#FFFFFF"/>' +
    '<circle cx="164.2" cy="90.2" r="1.1" fill="#FFFFFF"/>' +
    '<path d="M130.5 89.5 Q137 85 143.5 89.5" stroke="#2B2320" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M156.5 89.5 Q163 85 169.5 89.5" stroke="#2B2320" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    (gender === 'female' ? '<path d="M130.5 89.5 L127.6 86.6" stroke="#2B2320" stroke-width="1.8" stroke-linecap="round"/><path d="M169.5 89.5 L172.4 86.6" stroke="#2B2320" stroke-width="1.8" stroke-linecap="round"/>' : '') +
    '<path d="M151.5 95 Q154 103 151 107 Q149.5 108.6 147.4 107.6" stroke="' + skinDk + '" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.5"/>' +
    '<path d="M141 113.5 Q150 119.5 159 113.5" stroke="#C06B5E" stroke-width="2.8" fill="none" stroke-linecap="round"/>';

  /* --- שיער קדמי: קו שיער, תסרוקות וקווצות --- */
  if (av.hair === 'bald') {
    s += '<ellipse cx="136" cy="60" rx="10" ry="5" fill="#FFFFFF" opacity="0.14" transform="rotate(-18 136 60)"/>';
  } else if (av.hair === 'curly') {
    s += [[121, 64, 9], [130, 52, 10], [143, 46, 10.5], [157, 46, 10.5], [170, 52, 10], [179, 64, 9], [116, 77, 6], [184, 77, 6]].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + hairC + '"/>').join('') +
      '<circle cx="146" cy="43" r="4.2" fill="' + hairSh + '" opacity="0.5"/><circle cx="166" cy="49" r="3.8" fill="' + hairSh + '" opacity="0.5"/>';
  } else {
    if (av.hair === 'bun') {
      s += '<circle cx="150" cy="28" r="10.5" fill="' + hairC + '"/>' +
        '<ellipse cx="150" cy="38" rx="11" ry="3.5" fill="' + hairSh + '" opacity="0.5"/>';
    }
    if (av.hair === 'short' && gender === 'male') {
      s += '<path d="M126 54 Q146 44 166 47" stroke="' + hairSh + '" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.35"/>';
    }
    if (av.hair === 'long' || av.hair === 'wavy') {
      const strand = (sgn, len) => '<path d="M ' + (150 + sgn * 31) + ' 78 C ' + (150 + sgn * 34) + ' 122 ' + (150 + sgn * 33) + ' 160 ' + (150 + sgn * 30) + ' ' + len + ' Q ' + (150 + sgn * 27.5) + ' ' + (len + 5) + ' ' + (150 + sgn * 25) + ' ' + (len - 3) + ' C ' + (150 + sgn * 22.5) + ' 160 ' + (150 + sgn * 23) + ' 118 ' + (150 + sgn * 25) + ' 84 C ' + (150 + sgn * 27) + ' 75 ' + (150 + sgn * 29) + ' 73 ' + (150 + sgn * 31) + ' 78 Z" fill="' + hairC + '"/>' +
        '<path d="M ' + (150 + sgn * 28.5) + ' 96 C ' + (150 + sgn * 30) + ' 130 ' + (150 + sgn * 29) + ' 160 ' + (150 + sgn * 27.5) + ' ' + (len - 14) + '" stroke="' + hairSh + '" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.4"/>';
      const len = gender === 'female' ? 196 : 172;
      s += strand(-1, len) + strand(1, len);
    }
  }

  /* --- אביזר: תיק צד --- */
  if (accIt) {
    const accCol = accIt.colorHex || '#B5522D';
    s += '<path d="M ' + (150 + sh - 8) + ' 148 L ' + (150 - hip - 8) + ' 230" stroke="' + shadeHex(accCol, 0.8) + '" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="' + (150 - hip - 30) + '" y="224" width="42" height="35" rx="8" fill="' + accCol + '"/>' +
      '<path d="M ' + (150 - hip - 30) + ' 238 L ' + (150 - hip + 12) + ' 238" stroke="' + shadeHex(accCol, 0.82) + '" stroke-width="3"/>' +
      '<circle cx="' + (150 - hip - 9) + '" cy="246" r="2.6" fill="' + shadeHex(accCol, 0.7) + '"/>';
  }

  return s + '</svg>';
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
  let outfitItems = null;
  if (outfit) {
    const by = c => outfit.itemIds.map(itemById).filter(Boolean).find(i => i.category === c) || null;
    outfitItems = { dress: by('dress'), top: by('top'), outer: by('outer'), bottom: by('bottom'), shoes: by('shoes'), accessory: by('accessory') };
  }
  html += '<div class="avatar-card"><div class="tryon-stage">' + avatarSVG(w.avatar, outfitItems) + '</div>' + '<p class="small" style="text-align:center">' + (outfit ? 'השילוב: <b>' + esc(outfit.name) + '</b> — הדמיה להמחשה בלבד, לא הבטחת מידה.' : 'בחרו שילוב מהרשימה כדי לראות אותו על האווטאר.') + '</p>' +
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

let profileDraft = null; // { name, styles:Set, gender }
function profileSheet(){
  profileDraft = { name: state.profile.name || '', styles: new Set(state.profile.styles || []), gender: state.profile.gender || null };
  drawProfileSheet();
}
function drawProfileSheet(){
  const first = !state.profile.onboarded;
  openSheet(sheetTitle(first ? 'ברוכים הבאים לארון שלי 👕' : 'הפרופיל שלי') +
    (first ? '<p class="small">כמה בחירות קצרות, והסטייליסט יתאים לכם לוקים והצעות. הכול נשמר רק במכשיר הזה.</p>' : '') +
    '<div class="field"><label>שם פרטי (לא חובה — יוצג כ״הארון של…״)</label><input id="p-name" value="' + esc(profileDraft.name) + '" placeholder="למשל: נועה"></div>' +
    '<div class="field"><label>גבר או אישה? (הלוקים לקנייה והאווטאר יותאמו לבחירה)</label><div class="chips">' +
    AVATAR_GENDERS.map(g => '<button class="chip' + (profileDraft.gender === g.id ? ' active' : '') + '" data-act="profile-gender" data-v="' + g.id + '">' + g.name + '</button>').join('') + '</div></div>' +
    '<div class="field"><label>הסגנון שלי (בחרו סגנונות שאתם אוהבים — כמה שתרצו)</label><div class="chips">' +
    '<button class="chip' + (profileDraft.styles.size === STYLE_PROFILES.length ? ' active' : '') + '" data-act="style-all">' + (profileDraft.styles.size === STYLE_PROFILES.length ? 'נקה הכול' : 'הכול') + '</button>' +
    STYLE_PROFILES.map(s => '<button class="chip' + (profileDraft.styles.has(s.id) ? ' active' : '') + '" data-act="style-toggle" data-v="' + s.id + '">' + s.name + '</button>').join('') + '</div>' +
    '<p class="small">אפשר לבחור כמה סגנונות שרוצים, גם את כולם. הלוקים לקנייה וההצעות יידורגו קודם לפי הסגנונות שבחרתם ולפי מזג האוויר בעיר שלכם.</p></div>' +
    '<div class="row-btns"><button class="btn btn-primary" data-act="profile-save">' + (first ? 'מתחילים' : 'שמירה') + '</button>' +
    (first ? '' : '<button class="btn btn-ghost" data-act="sheet-close">ביטול</button>') + '</div>');
}

let avatarDraft = null;
function avatarSheet(){
  avatarDraft = W().avatar ? { ...W().avatar } : { gender: null, skin: SKIN_TONES[1], hair: 'short', hairColor: HAIR_COLORS[0], body: 'regular', beard: 'none' };
  /* אווטאר חדש מתחיל ממין הפרופיל כבחירה מוקדמת (אפשר לשנות במסך, והשינוי יסונכרן לפרופיל בשמירה) */
  if (!W().avatar && !avatarDraft.gender && state.profile && state.profile.gender) {
    avatarDraft = { ...avatarDraft, gender: state.profile.gender, ...AVATAR_DEFAULTS[state.profile.gender] };
  }
  drawAvatarSheet();
}
function drawAvatarSheet(){
  const av = avatarDraft;
  let html = sheetTitle('האווטאר שלי') +
    '<div class="avatar-card"><div class="tryon-stage">' + avatarSVG(av.gender ? av : null) + '</div>' +
    '<p class="small" style="text-align:center">האווטאר הוא דמות להמחשה, לבניית מדידות וירטואליות של שילובים.</p></div>' +
    /* שלב 1 — קודם כול בוחרים מין; המאפיינים מופיעים רק אחר כך ומתאימים למין */
    '<div class="field"><label>שלב 1: גבר או אישה?</label><div class="chips">' +
      AVATAR_GENDERS.map(g => '<button class="chip' + (av.gender === g.id ? ' active' : '') + '" data-act="av-gender" data-v="' + g.id + '">' + g.name + '</button>').join('') + '</div></div>';
  if (!av.gender) {
    html += '<p class="small">בחרו גבר או אישה כדי להמשיך למאפיינים — תסרוקות, זקן ומבנה גוף מותאמים לבחירה.</p>' +
      '<div class="row-btns"><button class="btn btn-ghost" data-act="sheet-close">ביטול</button></div>';
    openSheet(html);
    return;
  }
  html +=
    '<div class="field"><label>גוון עור</label><div class="swatch-row">' + SKIN_TONES.map(s => '<button class="swatch' + (av.skin === s ? ' active' : '') + '" data-act="av-skin" data-v="' + s + '" style="background:' + s + '"></button>').join('') + '</div></div>' +
    '<div class="field"><label>שיער</label><div class="chips">' +
      HAIR_BY_GENDER[av.gender].map(([v, n]) => '<button class="chip' + (av.hair === v ? ' active' : '') + '" data-act="av-hair" data-v="' + v + '">' + n + '</button>').join('') + '</div></div>' +
    '<div class="field"><label>צבע שיער</label><div class="swatch-row">' + HAIR_COLORS.map(s => '<button class="swatch' + (av.hairColor === s ? ' active' : '') + '" data-act="av-haircolor" data-v="' + s + '" style="background:' + s + '"></button>').join('') + '</div></div>' +
    (av.gender === 'male' ? '<div class="field"><label>זקן</label><div class="chips">' +
      BEARD_OPTS.map(([v, n]) => '<button class="chip' + (av.beard === v ? ' active' : '') + '" data-act="av-beard" data-v="' + v + '">' + n + '</button>').join('') + '</div></div>' : '') +
    '<div class="field"><label>מבנה גוף</label><div class="chips">' +
      [['slim','רזה'],['regular','רגיל'],['wide','רחב']].map(([v, n]) => '<button class="chip' + (av.body === v ? ' active' : '') + '" data-act="av-body" data-v="' + v + '">' + n + '</button>').join('') + '</div></div>' +
    '<div class="row-btns"><button class="btn btn-primary" data-act="avatar-save">שמור אווטאר</button><button class="btn btn-ghost" data-act="sheet-close">ביטול</button></div>';
  openSheet(html);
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
      if (look && look.missing.length) {
        look.missing.forEach(it => W().wishlist.push({ id: uid(), name: it.name, link: it.url, price: it.price, bought: false }));
        save(); toast('הפריטים החסרים נוספו לרשימת המשאלות 💛');
      }
      break;
    }
    case 'look-like': case 'look-dislike': {
      const look = lastLooks[Number(el.dataset.idx)];
      if (look) {
        const val = act === 'look-like' ? 'like' : 'dislike';
        state.lookFeedback[look.id] = state.lookFeedback[look.id] === val ? null : val;
        save(); render();
      }
      break;
    }

    /* --- style profile --- */
    case 'profile-edit': profileSheet(); break;
    case 'style-toggle': {
      const v = el.dataset.v;
      const nameInput = document.getElementById('p-name'); if (nameInput) profileDraft.name = nameInput.value;
      if (profileDraft.styles.has(v)) profileDraft.styles.delete(v);
      else profileDraft.styles.add(v); // בלי תקרה — אפשר לבחור כמה סגנונות שרוצים, גם את כולם
      drawProfileSheet(); break;
    }
    case 'style-all': {
      const nameInput = document.getElementById('p-name'); if (nameInput) profileDraft.name = nameInput.value;
      if (profileDraft.styles.size === STYLE_PROFILES.length) profileDraft.styles.clear(); // כולם נבחרו — לחיצה מנקה הכול
      else STYLE_PROFILES.forEach(s => profileDraft.styles.add(s.id)); // בחירת כל הסגנונות בלחיצה אחת
      drawProfileSheet(); break;
    }
    case 'profile-gender': {
      const nameInput = document.getElementById('p-name'); if (nameInput) profileDraft.name = nameInput.value;
      profileDraft.gender = el.dataset.v;
      drawProfileSheet(); break;
    }
    case 'profile-save': {
      const nameInput = document.getElementById('p-name');
      if (!profileDraft.gender) { toast('בחרו גבר או אישה — כדי שנציג לוקים שמתאימים לכם'); break; }
      state.profile = { name: nameInput ? nameInput.value.trim() : profileDraft.name, styles: [...profileDraft.styles], gender: profileDraft.gender, onboarded: true };
      /* מין הפרופיל ומין האווטאר הם אותו מקור: אווטאר קיים במין אחר מתעדכן,
         ומאפיינים תלויי־מין (שיער/גוף/זקן) מתאפסים לברירת המחדל של המין החדש */
      const av = W().avatar;
      if (av && av.gender !== profileDraft.gender) W().avatar = { ...av, gender: profileDraft.gender, ...AVATAR_DEFAULTS[profileDraft.gender] };
      save(); closeSheet(); toast('הפרופיל נשמר ✓'); render(); break;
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
    case 'av-gender': {
      const g = el.dataset.v;
      if (avatarDraft.gender !== g) {
        /* החלפת מין מאפסת את מאפייני השיער/גוף/זקן לברירת המחדל של המין החדש */
        avatarDraft = { ...avatarDraft, gender: g, ...AVATAR_DEFAULTS[g] };
      }
      drawAvatarSheet(); break;
    }
    case 'av-beard': avatarDraft.beard = el.dataset.v; drawAvatarSheet(); break;
    case 'av-skin': avatarDraft.skin = el.dataset.v; drawAvatarSheet(); break;
    case 'av-hair': avatarDraft.hair = el.dataset.v; drawAvatarSheet(); break;
    case 'av-haircolor': avatarDraft.hairColor = el.dataset.v; drawAvatarSheet(); break;
    case 'av-body': avatarDraft.body = el.dataset.v; drawAvatarSheet(); break;
    case 'avatar-save': W().avatar = { ...avatarDraft }; if (avatarDraft.gender) state.profile.gender = avatarDraft.gender; save(); closeSheet(); toast('האווטאר נשמר ✓'); render(); break;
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
  lastLooks = buildLooks(w);
  return _renderToday();
};

/* ---------- Init ---------- */
render();
if (!state.profile.onboarded) {
  /* פתיחה ראשונה: שם פרטי (לא חובה) + בחירת סגנון, פעם אחת */
  setTimeout(() => { if (!state.profile.onboarded) profileSheet(); }, 400);
}
fetchWeather().then(d => { weatherDays = d; render(); }).catch(() => { weatherFailed = true; if (state.tab === 'today') render(); });
