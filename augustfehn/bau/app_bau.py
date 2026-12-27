import re
R='/home/claude/rundgang-3d/'; A=open(R+'app.js').read()
def zw(a,b,neu,t=None):
    global A
    i=A.index(a); k=A.index(b,i+len(a)) if b else i+len(a); A=A[:i]+neu+A[k:]
def er(a,b,n=1):
    global A
    assert A.count(a)>=1,a; A=A.replace(a,b)
def zeile(anf,neu=''): # ganze Zeile ersetzen
    global A
    i=A.index(anf); k=A.index('\n',i); A=A[:i]+neu+A[k+(0 if neu else 1):]
zw('// Hausrundgang','// ---------- Renderer','''// Küche Augustfehn: gleiche Technik wie der Hausrundgang. Zwei Fassungen im selben Raum, "plan" (Zeichnung) und "vorschlag"
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { vrBauen, vrMoeglich } from './xr.js';
import { wegSuchen, platzBei } from '../weg.js';
import { tourBauen, STATIONEN } from '../tour.js';
const $ = i => document.getElementById(i);
const OG = 9, AUGE = 1.66, RAD = .21, W = 4.25, H = 2.5; // x 0 = Fensterseite, x 4,25 = Türseite, z 0 = Wand mit Kochfeld, z 6,6 = Wand zum Wohnzimmer
const RAEUME = { kueche:['Küche', [[0,W,0,2.7]], 0, H], essen:['Essbereich', [[0,W,2.7,6.7]], 0, H], wohnen:['Wohnzimmer', [[.3,W,6.7,9.4]], 0, H] };
const SONDE = { kueche:[2.3,1.45,1.35], essen:[2.7,1.5,4.6], wohnen:[2.3,1.45,8] };
const NAMEN = { platte:'Arbeitsplatte', boden_eiche:'Holzboden', boden_grau:'Boden im Essbereich', front_u:'Unterschrankfront', front_o:'Oberschrankfront', front_h:'Hochschrankfront', fliese_m:'Fliesenspiegel', backstein:'Backsteintapete', handtuch:'Handtuch', silber:'Kaffeemaschine', front_i:'Inselfront', wandweiss:'Küchenwand', decke:'Decke', paneel_decke:'Paneeldecke', paneel_wand:'Wandpaneel', tapete:'Tapete', wandwarm:'Wand', wandton:'Wand in Ton', balken:'Balken', kacheln:'Kacheln', schwarzglas:'Glasfläche schwarz', schwarzmatt:'Schwarzes Teil', furnier:'Holzfläche', lamelle:'Holzlamellen', buffet:'Holzmöbel', rahmen:'Holzrahmen', tuerholz:'Zimmertür', tuerglas:'Türglas', streifen:'Sofa', vorhang:'Vorhang', vorhang_hell:'Vorhang', tischdecke:'Tischdecke', weiss:'Weiße Fläche', licht:'Lampe', spot:'Deckenstrahler', led:'Lichtleiste', schalter:'Lichtschalter', griff:'Griff', messing:'Messing', leinen:'Stoff', innen:'Schrankinneres', screen:'Fernseher' };
const PLATTEN = { gefleckt:['Gefleckt', 'wie bisher', 'platte_gefleckt', [.8,.8], .38], eiche:['Eiche', 'wie der Boden', 'platte_eiche', [2.4,1.2], .48], schiefer:['Schiefer', 'mein Tipp', 'platte_schiefer', [1.3,1.3], .5], nuss:['Nussbaum', 'dunkles Holz', 'platte_nuss', [2.4,1.2], .46], marmor:['Marmor hell', 'wie gezeichnet', 'platte_marmor', [1.6,1.6], .22], travertin:['Travertin', 'warmer Stein', 'platte_travertin', [1.5,1.5], .4], creme:['Cremeweiß', 'ruhig und hell', '#e6dfd1', null, .4], salbei:['Salbeigrün', 'Ton in Ton', '#8d9b86', null, .45] };
const BALKEN = { sand:['Sandgrau', 0xb3a89b], weiss:['Weiß', 0xefede8], anthrazit:['Anthrazit', 0x34383a], gruen:['Grün', 0x56635a], blau:['Blau wie heute', 0x3c6480] };
const FRONT = { sand:['Sandgrau', 0xb3a89b], gruen:['Grün', 0x56635a], weiss:['Weiß', 0xe6e3dc], creme:['Creme', 0xd9cbb2], salbei:['Salbei', 0x8f9c88], blau:['Taubenblau', 0x5f7280], anthrazit:['Anthrazit', 0x3a3e40] };
const FASSUNGEN = { plan:'Euer Plan', vorschlag:'Mein Vorschlag' };
const menue = { kopfStick:0, ducken:0, tippen:0, geist:0 }; // Schalter im Menü, alle anfangs aus
const zustand = { zeit:'tag', unten:'sand', insel:'sand', haenge:'sand', rueckwand:'marmor', fassung:'plan', platte:{ plan:'eiche', vorschlag:'travertin' }, lampen:{ kueche:1, essen:1, unterbau:1 }, hoch:'gruen', balken:'sand', essboden:'eiche', stein:'weiss' };
const pos = { x:3.35, y:0, z:3.75, gier:.49, nick:-.14 };

''')
er("const sonden = {}, meshes = [], dynamisch = [], tueren = [], mats = new Map(), austausch = { duschwand:[] };","let V = {}, sonden = {}, meshes = [], tueren = [], teile = {}, innen = {}, lampenM = [], glueh = [], teilDaten = [], schalter = [], kol = [], licht = {}, orte = {}; const fassungen = {}; // alles, was zur gezeigten Fassung gehört\nfunction benutzen(v) { V = v; ({ sonden, meshes, tueren, teile, innen, lampenM, glueh, teilDaten, schalter, kol, licht, orte } = v); }")
er("$('los').textContent = `Lädt … ${Math.min(99, Math.round(geladen / groessen.summe * 100))} %`;","fortschritt(Math.min(99, Math.round(geladen / summe * 100)));")
er("let groessen = { summe:1 };","let summe = 1, fortschritt = p => { $('los').textContent = `Lädt … ${p} %`; };")
zw("let teilDaten = [], schalter = []","const winkel = a =>",'''const texturen = {};
const holTextur = n => texturen[n] ||= textur(`tex/${n}.jpg`, true, true).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const texFertig = {}; // schon geladene Texturen, für den Wechsel ohne Warten
async function flaeche(n, gr) { const t = await holTextur(n); t.repeat.set(1/gr[0], 1/gr[1]); texFertig[n] = t; return t; }
async function laden(name) {
  const groessen = await (await fetch('groessen.json')).json(); summe = groessen[name]; geladen = 0; const alt = V;
  const [g, h, him, ...lm] = await Promise.all([hole(`${name}.glb`, 'bin'), hole(`${name}.json`, 'json').then(async j => { await Promise.all([...Object.values(j.material).filter(m => m.tex).map(m => flaeche(m.tex, m.gr)), plattenBild(zustand.platte[name]), name === 'plan' && flaeche('backstein', [1, 1])]); return j; }), himmelU.t.value ? null : textur('../himmel.jpg', true, true), ...['tag','lampe','stimm'].map(k => textur(`${name}_${k}.jpg`, false))]);
  if (him) { himmelU.t.value = him; him.wrapS = THREE.RepeatWrapping; him.generateMipmaps = false; him.minFilter = THREE.LinearFilter; }
  for (const t of lm) t.channel = 1; const glb = await new GLTFLoader().parseAsync(g, ''); await new Promise(r => setTimeout(r, 30));
  const v = { name, sonden:{}, meshes:[], tueren:[], teile:{}, innen:{}, lampenM:[], glueh:[], teilDaten:h.teile, schalter:h.schalter, kol:h.col, licht:h.licht, orte:h.orte, stationen:h.stationen, gruppe:glb.scene, stoffe:{} }; benutzen(v); szene.add(v.gruppe); v.gruppe.updateMatrixWorld(true);
  const alle = [], mats = new Map(); v.gruppe.traverse(o => { if (o.isMesh) alle.push(o); });
  for (const o of alle) {
    let k = o; while (k && !/^(mod|egM|ext|glas|innen)__/.test(k.name)) k = k.parent; if (!k) continue;
    const [art, raum, nr] = k.name.split('__'), tid = parseInt(nr) || 0, mn = o.material.name;
    o.userData = { ...o.userData, art, raum, mat:mn, wurzel:k }; meshes.push(o); o.matrixAutoUpdate = false;
    if (tid) { o.matrixAutoUpdate = true; teilZu(tid, k, o); } else if (art === 'innen') { (innen[raum] ||= []).push(o); o.visible = false; }
    const lm_ = art === 'egM' ? lm : art === 'ext' ? [lm[0]] : null, schl = `${mn}|${raum}|${art}`; let m = mats.get(schl);
    if (!m) {
      const d = h.material[mn]; m = new THREE.MeshStandardMaterial({ color:d.farbe, roughness:d.rauh, metalness:d.metall }); m.name = mn; mats.set(schl, m); if (d.tex) m.map = texFertig[d.tex];
      if (mn === 'glas') { m.transparent = true; m.opacity = .10; m.color.set(0x222628); m.roughness = .02; m.depthWrite = false; m.side = THREE.DoubleSide; }
      if (/^(licht|spot|led)$/.test(mn)) { m.emissive.set(0xfff0d8); m.userData.lampe = mn === 'led' ? 'unterbau' : raum === 'kueche' ? 'kueche' : 'essen'; m.userData.stark = mn === 'licht' ? .55 : 1; lampenM.push(m); }
      if (mn === 'glut') { m.emissive.set(0xff2a08); m.color.set(0); glueh.push(m); } if (mn === 'anzeige') { m.emissive.set(0x9cc8ff); m.emissiveIntensity = .5; m.color.set(0); glueh.push(m); }
      if (mn === 'wasser') { m.transparent = true; m.opacity = .5; m.depthWrite = false; } if (mn === 'glaeser' || mn === 'tassenglas') { m.transparent = true; m.opacity = mn === 'glaeser' ? .45 : .16; m.depthWrite = mn === 'glaeser'; }
      if (art === 'mod' || mn === 'blatt') m.side = THREE.DoubleSide; if (art === 'mod') m.envMapIntensity = 1.25; if (art === 'innen') m.envMapIntensity = .85;
      if (lm_) m.lightMap = lm_[0]; patch(m, raum, !!lm_, lm_ && lm_[1], false, lm_ && lm_[2]); (v.stoffe[mn] ||= []).push(m);
    }
    o.material = m;
  }
  fassungen[name] = v; if (alt.gruppe) { v.gruppe.visible = false; benutzen(alt); }
}
// Schranktüren, Schubladen, Klappen: Teile mit gemeinsamer Nummer bewegen sich zusammen
function teilZu(id, k, o) {
  let t = teile[id]; const d = teilDaten[id];
  if (!t) { t = teile[id] = { ks:[], in:[], w:(d.winkel||0)*Math.PI/180, auf:0, ist:0, name:d.name, typ:d.typ, achse:d.achse || 'y', weg:d.weg, ohne:1, raum:d.room, moebel:1, basis:k.position.clone() }; tueren.push(t); }
  if (!t.ks.includes(k)) t.ks.push(k); o.userData.teil = t; if (o.userData.art === 'innen') { t.in.push(o); o.visible = false; }
}
// ---------- zwischen Plan und Vorschlag wechseln
let wechselt = false;
async function fassungSetzen(n) {
  if (wechselt || n === V.name) return; wechselt = true; if (tour.laeuft) tour.stopp(); gangEnde(false);
  try {
    if (!fassungen[n]) { const f = fortschritt; fortschritt = p => melde(`${FASSUNGEN[n]} lädt … ${p} %`); try { await laden(n); } finally { fortschritt = f; } }
    if (inVr()) return; V.gruppe.visible = false; benutzen(fassungen[n]); V.gruppe.visible = true; zustand.fassung = n;
    tauschen(); tueren.forEach(stelle); letzterRaum = null; bild.n = 0; bedienbar.l = null; if (stoesst(pos.x, pos.z, 0)) { const p = platzBei(wegHaus, pos.x, pos.z, 0, 1.6); if (p) { pos.x = p.x; pos.z = p.z; } }
    lichtSetzen(true); sofort = true; bedienung(); notizenZeichnen(); merken(); melde(n === 'plan' ? 'Das ist euer Plan' : 'Das ist mein Vorschlag');
  } catch (e) { console.error(e); melde('Laden ging nicht, bitte noch einmal versuchen'); } finally { wechselt = false; }
}
// ---------- Spiegelungs-Sonden
const pm = new THREE.PMREMGenerator(renderer), wuerfel = new THREE.WebGLCubeRenderTarget(128, { type:THREE.HalfFloatType }), wk = new THREE.CubeCamera(.05, 120, wuerfel); let offen = [];
const lichtKey = () => [zustand.zeit, zustand.platte[V.name], zustand.hoch, zustand.unten, zustand.insel, zustand.haenge, zustand.rueckwand, zustand.balken, zustand.essboden, zustand.stein, ...Object.values(zustand.lampen)].join();
function sondeRendern(r) {
  const s = sonden[r]; if (!s) return; const key = lichtKey(), da = s.merk.get(key); if (da) { s.rt = da; for (const m of s.mats) m.envMap = da.texture; return; } const weg = [];
  for (const m of meshes) if (m.visible && /^(mod|glas|innen)$/.test(m.userData.art)) { m.visible = false; weg.push(m); }
  wk.position.copy(s.pos); wk.update(renderer, szene); for (const m of weg) m.visible = true;
  const rt = pm.fromCubemap(wuerfel.texture); s.merk.set(key, rt); if (s.merk.size > 4) for (const [k, q] of s.merk) if (k !== key) { s.merk.delete(k); q.dispose(); break; } s.rt = rt; for (const m of s.mats) { if (!m.envMap) m.needsUpdate = true; m.envMap = rt.texture; }
}
// ---------- Licht
let zielExpo = 1, sofort = true;
function lichtSetzen(jetzt) {
  const t = zustand.zeit, L = zustand.lampen, k = t === 'tag' ? .32 : 1; himmelU.abend.value = t === 'tag' ? 0 : t === 'abend' ? 1 : .985;
  U.uTag.value.setRGB(...(t === 'tag' ? [3.2,3.2,3.2] : t === 'abend' ? [.075,.055,.052] : [.004,.006,.012])); U.uTagI.value.copy(U.uTag.value); if (t === 'abend') U.uTagI.value.setRGB(.0006,.0007,.0012);
  U.uWarm.value.setRGB(...(t === 'tag' ? [1.04,.95,.84] : [1.06,.92,.75])); U.uL.value.set(L.kueche, L.essen, L.essen).multiplyScalar(k); U.uS.value.set(L.unterbau, 0, 0).multiplyScalar(k*(t === 'tag' ? 1 : 1.3));
  for (const m of lampenM) m.emissiveIntensity = L[m.userData.lampe] ? (t === 'tag' ? 2.2 : 3)*m.userData.stark : 0; for (const m of glueh) m.emissiveIntensity = (m.name === 'glut' ? .5 : .35)*(t === 'tag' ? 1 : .5);
  offen = Object.keys(sonden); if (jetzt) { while (offen.length) sondeRendern(offen.shift()); } else { const r = raumVon(pos.x, pos.y, pos.z), key = lichtKey(); offen.sort((a, b) => (b === r) - (a === r)); if (offen.every(q => sonden[q].merk.has(key))) while (offen.length) sondeRendern(offen.shift()); }
}
function expo(r) {
  const s = licht[r] || licht.essen, L = zustand.lampen, k = zustand.zeit === 'tag' ? .32 : 1, lum = a => a[0]*.3 + a[1]*.6 + a[2]*.1; // Küche und Essbereich sind offen, deshalb zählt der Nachbar etwas mit
  const e = lum(s.tag)*U.uTagI.value.g + (s.lampe[0]*L.kueche + (s.lampe[1] + s.lampe[2])*L.essen + s.stimm[0]*L.unterbau)*k; return Math.min(zustand.zeit === 'tag' ? 9 : 15, 1.02 / Math.pow(e + .012, .82) * 1.36);
}
// ---------- Raum, Boden, Kollision
function raumVon(x, y, z) { return z < 2.7 ? 'kueche' : z < 6.7 ? 'essen' : 'wohnen'; }
let letzterRaum = null;
const boden = (x, z) => x > -.1 && x < W + .1 && z > -.1 && z < 9.5 ? 0 : -9;
function stoesst(x, z, y, rad = RAD) {
  const u = y + .27, o = y + (geduckt ? 1.05 : 1.7);
  for (const b of kol) { if (b[2] >= o || b[3] <= u) continue; const dx = x - Math.max(b[0], Math.min(x, b[1])), dz = z - Math.max(b[4], Math.min(z, b[5])); if (dx*dx + dz*dz < rad*rad) return true; } return false;
}
function gehe(dx, dz) {
  const n = Math.ceil(Math.hypot(dx, dz) / .06) || 1; dx /= n; dz /= n; const fest = menue.geist || stoesst(pos.x, pos.z, pos.y);
  for (let i = 0; i < n; i++) {
    const frei = (x, z) => boden(x, z) > -1 && (fest || !stoesst(x, z, 0));
    if (frei(pos.x+dx, pos.z+dz)) { pos.x += dx; pos.z += dz; } else if (frei(pos.x+dx, pos.z)) pos.x += dx; else if (frei(pos.x, pos.z+dz)) pos.z += dz; else break;
  }
}
// ---------- Ducken
let geduckt = false;
function ducken(an) {
  if (geduckt && !an) { geduckt = false; if (!menue.geist && stoesst(pos.x, pos.z, pos.y)) { geduckt = true; return melde('Hier ist zu wenig Platz zum Aufstehen'); } }
  geduckt = an; $('bDucken').textContent = an ? 'Aufstehen' : 'Ducken'; $('bDucken').setAttribute('aria-pressed', an);
}
const augenhoehe = () => geduckt ? 1.0 : AUGE;

// ---------- von allein gehen: Antippen und Rundgang nutzen denselben Weg
const wegHaus = { boden, eng:(x, z, y, r) => stoesst(x, z, y, r) }, steigt = false, gesperrt = false;
let gang = null, blickZiel = null, uhr = 0, wecker = [];
const warten = s => new Promise(f => wecker.push([uhr + s, f]));
function gangEnde(ok) { const g = gang; gang = null; zielRing.visible = false; if (g) g.fertig(ok); }
function geheZu(p, wie = {}) { // liefert true, wenn man ankommt
  gangEnde(false); blickZiel = null; const weg = wegSuchen(wegHaus, pos, p); if (!weg) return Promise.resolve(false);
  return new Promise(fertig => { gang = { weg, i:1, tempo:wie.tempo || 1.9, tour:wie.tour, dreht:wie.dreht !== false, v:0, fertig }; if (wie.zeigen) { const e = weg.at(-1); zielRing.position.set(e.x, e.y + .02, e.z); zielRing.visible = true; } });
}
''')
zw("  if (!gang) return; const g = gang; let halt = false;","  let rest = 0;","  if (!gang) return; const g = gang, halt = false;\n")
er("const y = boden(pos.x, pos.z, pos.y); if (y > -1) pos.y = y; }","}")
zw("// Luke auf und hoch","let schrittZeit","")
zeile("  strahl.setFromCamera","  strahl.setFromCamera(new THREE.Vector2(nx, ny), kamera); strahl.far = 40; const l = strahl.intersectObjects(meshes.filter(m => m.visible), false);")
er("return l.find(h => h.object.userData.mat !== 'glas' || h.object.userData.art === 'dyn') || null;","return l.find(h => h.object.userData.mat !== 'glas') || null;")
zeile("const lukeVon"); zeile("const tuerVon","const tuerVon = h => h && h.distance < 3.6 ? h.object.userData.teil || null : null;")
zeile("function umschalten()","function umschalten() { zustand.zeit = zustand.zeit === 'tag' ? 'abend' : 'tag'; for (const k in zustand.lampen) zustand.lampen[k] = 1; lichtSetzen(); bedienung(); merken(); } // der Lichtschalter wechselt zwischen Tag und Abend")
zeile("const betaetigen","const betaetigen = t => { t.auf = t.auf ? 0 : 1; };")
zeile("const zielText","const zielText = z => z.sw ? (zustand.zeit === 'tag' ? 'Licht an, es wird Abend' : 'Licht aus, es wird Tag') : z.name === 'Wasserhahn' ? (z.auf ? 'Wasser zudrehen' : 'Wasser aufdrehen') : z.typ === 'an' ? `${z.name} ${z.auf ? 'ausschalten' : 'einschalten'}` : `${z.name} ${z.auf ? 'schließen' : 'öffnen'}`;")
zeile("  let y = boden(x, z, Math.max","  const y = 0; if (!await geheZu({ x, y, z }, { zeigen:true }) && !gang) melde('Dorthin finde ich keinen Weg'); }")
er("haus-notizen","augustfehn-notizen"); er("haus-menue","augustfehn-menue"); er("haus-ansicht","augustfehn-ansicht-3")
er("zu = notizen.filter(n => n.erledigt), neu = notizen.filter(n => !n.erledigt)","zu = notizen.filter(n => n.erledigt), neu = notizen.filter(n => !n.erledigt)")
er("kl.textContent = `${n.raum}, ${n.flaeche}`; mi.append(p, kl);","kl.textContent = `${n.raum}, ${n.flaeche}, ${FASSUNGEN[n.fassung] || FASSUNGEN.plan}`; mi.append(p, kl);")
er("mach('Hin', () => { hin(n); blattZu(); });","mach('Hin', async () => { blattZu(); await fassungSetzen(n.fassung || 'plan'); hin(n); });")
i=A.index("raum:h.object.userData.raum === 'aussen'"); k=A.index("flaeche:(tuerVon(h)",i); A=A[:i]+"fassung:V.name, raum:h.point.x < -.1 ? 'Draußen' : RAEUME[raumVon(h.point.x, 0, h.point.z)][0], "+A[k:]
er("ansicht:{ zeit:zustand.zeit, dusche:zustand.dusche }","ansicht:{ zeit:zustand.zeit, platte:zustand.platte[V.name] }")
er("Notizen zum Hausrundgang","Notizen zur Küche Augustfehn"); er("${i+1}. ${n.raum}, ${n.flaeche}\\n","${i+1}. ${FASSUNGEN[n.fassung] || FASSUNGEN.plan}, ${n.raum}, ${n.flaeche}\\n")
zw("(async () => {\n  notizen = lokal.lies()","// ---------- Bedienoberflaeche","notizen = lokal.lies(); notizenZeichnen();\n")
er("if (n === 'plan') planZeichnen();","if (n === 'plan') planZeichnen(); if (n === 'licht' || n === 'platten') zurWahl();")
er("const blaetter = ['plan','licht',","const blaetter = ['plan','platten','licht',")
er("$('bLicht').onclick = () => $('licht').hidden ? blatt('licht') : blattZu();","$('bLicht').onclick = () => $('licht').hidden ? blatt('licht') : blattZu(); $('bPlatte').onclick = () => blatt('platten');\nconst zurWahl = () => document.querySelectorAll('.farben').forEach(d => { const b = d.querySelector('[aria-pressed=true]'); if (b) d.scrollLeft = b.offsetLeft - d.offsetLeft - 60; });\n$('gFassung').onclick = e => { const b = e.target.closest('button'); if (b) { blattZu(); fassungSetzen(b.dataset.k); } };")
zeile("const teileVon","const teileVon = l => l.map(q => typeof q === 'number' ? teile[q] : tueren.find(t => t.name === q)).filter(Boolean);")
er("teileVon, steigen, abbrechen","teileVon, steigen:async () => {}, abbrechen"); er("oben:() => pos.y > 5","oben:() => false")
zeile("  async anfang()","  async anfang() { modus(false); blattZu(); nach('ueberblick'); await warten(1.2); },")
er("document.body.classList.add('tour'); tour.start(); };","STATIONEN.length = 0; STATIONEN.push(...V.stationen); document.body.classList.add('tour'); tour.start(); };")
zw("function planZeichnen()","$('plan').addEventListener('click'","""function planZeichnen() {
  const w = -pos.gier*180/Math.PI, k = b => b[3] > 2 ? 'h' : b[3] > 1 ? 'mh' : 'm', wand = b => b[0] < -.05 || b[1] > W + .05 || b[4] < -.05 || (b[4] === 6.6 && b[5] === 6.8) || b[5] > 9.45 || (b[4] === 2.55 && b[5] === 2.8) || b[1] === .3;
  $('plaene').innerHTML = `<svg viewBox="-.3 -.3 4.85 7.35"><path class="boden" d="M0 0H${W}V9H0z"/>${[...kol].sort((a, b) => a[3] - b[3]).map(b => `<rect class="${wand(b) ? 'wand' : k(b)}" x="${b[0]}" y="${b[4]}" width="${b[1]-b[0]}" height="${b[5]-b[4]}"/>`).join('')}<path class="glas" d="M-.1 .85V2.1M-.1 3.75V5.85"/>
   ${Object.entries(orte).map(([o, [n, , , , , x, z]]) => `<g tabindex="0" role="button" aria-label="${n}" data-ort="${o}"><circle cx="${x}" cy="${z}" r=".19"/><text x="${x}" y="${z+.39}">${n}</text></g>`).join('')}
   <g transform="translate(${pos.x} ${pos.z}) rotate(${w})" pointer-events="none"><path d="M0-.28.19.18 0 .07-.19.18z" fill="#fff" stroke="#202325" stroke-width=".02"/></g></svg>`;
}
function nach(o) { const p = orte[o]; if (!p) return; gangEnde(false); pos.x = p[1]; pos.z = p[2]; pos.y = 0; pos.gier = p[3]*Math.PI/180; pos.nick = p[4]; letzterRaum = null; bild.n = 0; sofort = true; blattZu(); }
""")
zw("function tauschen()","function merken()","""const plattenBild = async k => { const p = PLATTEN[k]; return p[3] ? flaeche(p[2], p[3]) : null; };
const jede = (n, f) => { for (const m of V.stoffe[n] || []) f(m); };
function tauschen() {
  const p = PLATTEN[zustand.platte[V.name]]; const wie = m => { const t = p[3] ? texFertig[p[2]] : null; if (!!m.map !== !!t) m.needsUpdate = true; m.map = t; m.color.set(t ? 0xffffff : p[2]); m.roughness = p[4]; }; jede('platte', wie);
  if (V.name !== 'plan') return;
  for (const [n, k] of [['front_h', 'hoch'], ['front_o', 'haenge'], ['front_u', 'unten'], ['front_i', 'insel']]) jede(n, m => m.color.set(FRONT[zustand[k]][1]));
  jede('fliese_m', m => { if (zustand.rueckwand === 'platte') return wie(m); if (!m.map) m.needsUpdate = true; m.map = texFertig.fliese_marmor_gross; m.color.set(0xffffff); m.roughness = .12; }); jede('backstein', m => { m.map = texFertig[zustand.stein === 'rot' ? 'backstein' : 'backstein_weiss']; });
  jede('balken', m => m.color.set(BALKEN[zustand.balken][1])); jede('boden_grau', m => { m.map = texFertig[zustand.essboden === 'grau' ? 'boden_grau' : 'boden_eiche']; });
}
async function platteSetzen(k) { zustand.platte[V.name] = k; merken(); bedienung(); await plattenBild(k); if (zustand.platte[V.name] !== k) return; tauschen(); lichtSetzen(); }
""")
zw("function bedienung()","const stelle = d","""function farbwahl(id, liste, an, f) { // Farbfelder zum Antippen, waagerecht wischbar
  const d = $(id); if (!d.children.length) { d.innerHTML = liste.map(([k, t, , u]) => `<button id="${id}-${k}" data-k="${k}"><i></i><b>${t}</b>${u ? `<small>${u}</small>` : ''}</button>`).join(''); d.onclick = e => { const b = e.target.closest('button'); if (b) f(b.dataset.k); }; }
  liste.forEach(([k, , bg], i) => { const b = d.children[i]; if (b.dataset.bg !== bg) { b.dataset.bg = bg; b.firstChild.style.background = bg; } b.setAttribute('aria-pressed', !!an(k)); });
}
function bedienung() {
  $('gFassung').innerHTML = Object.entries(FASSUNGEN).map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === V.name}">${t}</button>`).join('');
  const css = f => '#' + f.toString(16).padStart(6, '0'), bild = (n, w = 190) => `url(tex/${n}.jpg) center/${w}px`;
  $('platteStand').textContent = PLATTEN[zustand.platte[V.name]][0];
  for (const id of ['gPlatten', 'gPlattenA']) farbwahl(id, Object.entries(PLATTEN).map(([k, p]) => [k, p[0], p[3] ? bild(p[2]) : p[2], p[1]]), k => zustand.platte[V.name] === k, platteSetzen);
  knoepfe('gZeit', [['tag','Tag'],['abend','Abend'],['nacht','Nacht']], k => zustand.zeit === k, k => { zustand.zeit = k; lichtSetzen(); });
  knoepfe('gLampen', [['kueche','Küche'],['essen','Esstisch'],['unterbau','Licht über der Arbeitsplatte']], k => zustand.lampen[k], k => { zustand.lampen[k] = zustand.lampen[k] ? 0 : 1; lichtSetzen(); });
  $('nurPlan').hidden = V.name !== 'plan'; const wahl = (id, f, l) => farbwahl(id, l, k => zustand[f] === k, k => { zustand[f] = k; tauschen(); lichtSetzen(); merken(); bedienung(); }), farben = o => Object.entries(o).map(([k, b]) => [k, b[0], css(b[1])]);
  for (const [id, f] of [['gUnten', 'unten'], ['gInsel', 'insel'], ['gOber', 'haenge'], ['gHoch', 'hoch']]) wahl(id, f, farben(FRONT)); wahl('gBalken', 'balken', farben(BALKEN));
  wahl('gSpiegel', 'rueckwand', [['marmor', 'Marmor', bild('fliese_marmor_gross', 420)], ['platte', 'Wie Arbeitsplatte', PLATTEN[zustand.platte.plan][3] ? bild(PLATTEN[zustand.platte.plan][2]) : PLATTEN[zustand.platte.plan][2]]]);
  wahl('gStein', 'stein', [['weiss', 'Weiß', bild('backstein_weiss', 150)], ['rot', 'Rotbraun', bild('backstein', 150)]]); wahl('gEssboden', 'essboden', [['eiche', 'Eiche wie Küche', bild('boden_eiche', 260)], ['grau', 'Grau wie heute', bild('boden_grau', 260)]]);
  knoepfe('gAlle', [['auf','Alles öffnen'],['zu','Alles schließen']], () => false, k => { for (const t of tueren) if (t.typ !== 'an') t.auf = k === 'auf' ? 1 : 0; });
}
""")
er("const stelle = d => { if (d.luke) return lukeStellen(d); for","const stelle = d => { for")
zeile("function innenZeigen","function innenZeigen(r) { const v = tueren.some(t => t.typ !== 'an' && t.raum === r && (t.ist > .004 || t.auf)); for (const o of innen[r] || []) o.visible = v; }")
zw("// Ein echter Spiegel zur Zeit","// ---------- Schleife","")
er("const v = (letzterRaum === 'aussen' ? 3.4 : 2.1)*","const v = 1.8*"); er("$('raumname').textContent = r === 'aussen' ? (pos.z < 0 ? 'Garten' : 'Vor dem Haus') : RAEUME[r][0];","$('raumname').textContent = RAEUME[r][0];")
er("if (d.luke) d.ist = d.ist + klemm(d.auf - d.ist, -dt/2.3, dt/2.3); else d.ist +=","d.ist +=")
er("  spiegelWahl(); for (const p of pins) p.sprite.visible = notizModus && p_nah(p);","  for (const p of pins) p.sprite.visible = notizModus && (p.n.fassung || 'plan') === V.name && p_nah(p);")
er("  treppenlicht(dt); if (offen.length)","  if (offen.length)"); er("if (xrAn) { ring.visible = false; if (sicht) sichtSetzen(r); } else zielen(t);","if (xrAn) ring.visible = false; else zielen(t);")
zw("let sicht = null","async function vrVorbereiten","const bedienbar = () => bedienbar.l ||= meshes.filter(m => m.userData.mat === 'schalter' || (m.userData.teil && m.userData.art !== 'innen'));\n")
zeile("  for (const zeit of ['abend', 'tag'])","  for (const zeit of ['abend', 'tag']) { zustand.zeit = zeit; for (const l in zustand.lampen) zustand.lampen[l] = 1; lichtSetzen(true); } Object.assign(zustand, JSON.parse(k)); lichtSetzen(true); // beide Lichtstimmungen vorab, damit der Schalter in der Brille nicht ruckelt")
er("rig, pos, tueren, OG,","rig, pos, get tueren() { return tueren; }, OG,"); er("else if (z.luke) vrLuke(); else","else"); er("DECKE:5.66","DECKE:H"); er("sichtSetzen(''); sofort","sofort")
zeile("  try { sicht = ")
zeile("try { const a = JSON.parse(localStorage.getItem('augustfehn-ansicht-3'))","try { const a = JSON.parse(localStorage.getItem('augustfehn-ansicht-3')), g = { zeit:['tag','abend','nacht'], fassung:Object.keys(FASSUNGEN), hoch:Object.keys(FRONT), unten:Object.keys(FRONT), insel:Object.keys(FRONT), haenge:Object.keys(FRONT), rueckwand:['marmor','platte'], balken:Object.keys(BALKEN), stein:['weiss','rot'], essboden:['grau','eiche'] }; if (a) { a.insel ??= a.unten; for (const k in g) if (g[k].includes(a[k])) zustand[k] = a[k]; for (const k in FASSUNGEN) if (PLATTEN[a.platte?.[k]]) zustand.platte[k] = a.platte[k]; for (const k in zustand.lampen) if (a.lampen && k in a.lampen) zustand.lampen[k] = a.lampen[k] ? 1 : 0; } } catch {}")
er("laden().then(() => {","laden(zustand.fassung).then(() => {"); er("'Haus betreten'","'Küche betreten'"); zeile("  const hot = window.claude")
er("im Haus markieren","in der Küche markieren")
i=A.index("window.__haus = "); A=A[:i]+"window.__haus = { THREE, szene, kamera, renderer, get V() { return V; }, get meshes() { return meshes; }, get tueren() { return tueren; }, get sonden() { return sonden; }, get gang() { return gang; }, pos, zustand, nach, lichtSetzen, tauschen, bedienung, fassungSetzen, platteSetzen, stelle, expo, gehe, geheZu, tour, menue, menueAnwenden, modus, boden, stoesst, treffer, zielText, bild, bereit:() => !$('los').disabled, los };\n"
er("function blatt(n) {","const bildRuecken = () => { const b = ['licht', 'platten'].map($).find(e => !e.hidden), h = b ? b.offsetHeight : 0; if (h) kamera.setViewOffset(innerWidth, innerHeight, 0, Math.round(h/2), innerWidth, innerHeight); else kamera.clearViewOffset(); }; addEventListener('resize', () => bildRuecken()); // Auswahl offen: Bild nach oben schieben, damit die Küche darüber zu sehen ist\nfunction blatt(n) {")
er("zurWahl(); L.x","zurWahl(); bildRuecken(); L.x"); er("function blattZu() { for (const b of blaetter) $(b).hidden = true;","function blattZu() { for (const b of blaetter) $(b).hidden = true; bildRuecken();")
import time; VER=time.strftime('%Y%m%d%H%M%S')
er("const r = await fetch(u); if (!r.ok)","const r = await fetch(u + STAND); if (!r.ok)"); er("await fetch('groessen.json')","await fetch('groessen.json' + STAND)")
er("const $ = i => document.getElementById(i);","const $ = i => document.getElementById(i), STAND = new URL(import.meta.url).search; // gleiche Kennung an allen Dateien, damit alte und neue nie gemischt werden")
er("url(tex/${n}.jpg)","url(tex/${n}.jpg${STAND})")
er("from './xr.js'","from './xr.js?v="+VER+"'")
open(R+'augustfehn/app.js','w').write(A)
X=open(R+'xr.js').read()
for a,b in(("new URL('controllers'","new URL('../controllers'"),("x < 2.205 && x > 0 && z > 4.27 && z < 6.595, imHaus = (x, z) => x > -.1 && x < 7.2 && z > -.42 && z < 10.65","false, imHaus = (x, z) => x > -.3 && x < 4.5 && z > -.3 && z < 9.7"),("if (z.sw || z.luke)","if (z.sw || z.typ === 'an')")): assert a in X; X=X.replace(a,b)
open(R+'augustfehn/xr.js','w').write(X)
# ---- Seite
P=open(R+'index.html').read(); B=open(R+'testprojekt/index.html').read()
def pe(a,b): 
    global P
    assert a in P,a; P=P.replace(a,b,1)
P=re.sub(r'<title>.*?</title>','<title>Küche Augustfehn in 3D</title>',P)
a=P.index('.plaene{display:grid'); b=P.index('\n',P.index('.plaene text{')); a2=B.index('.plaene{display:flex'); b2=B.index('\n',B.index('.plaene text{')); P=P[:a]+B[a2:b2].replace('.155px','.18px').replace('.h{fill:#6f5a44}','.h{fill:#5f7263}.mh{fill:#8b7a63}')+P[b:]
pe('</style>','''#gFassung{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#15171a;border-radius:14px;padding:4px;margin-bottom:14px}#gFassung button{background:none;border:0;min-height:46px;padding:0 6px;font-weight:600}#gFassung button[aria-pressed=true]{background:var(--eiche);color:#241a10}
#platten{max-height:none;background:rgba(32,35,37,.93);padding-top:12px}#platten .kopf{margin-bottom:8px}#licht{max-height:52%;background:rgba(32,35,37,.95)}#licht .kopf{position:sticky;top:-16px;z-index:1;background:#202325;margin:-16px -4px 8px;padding:12px 4px 8px}.farben{display:flex;gap:10px;overflow-x:auto;padding:3px 3px 6px;touch-action:pan-x pan-y;scrollbar-width:none}#licht .farben button{width:92px}#licht .farben i{height:58px}.farben::-webkit-scrollbar{display:none}
.farben button{flex:none;width:112px;padding:0 0 8px;background:none;border:0;text-align:left;border-radius:14px;line-height:1.2}.farben i{display:block;height:72px;border-radius:12px;margin-bottom:7px;border:1px solid var(--rand)}.farben b{display:block;font-weight:600;font-size:15px}.farben small{color:var(--leise);font-size:13px}.farben button[aria-pressed=true]{background:none;color:var(--eiche)}.farben button[aria-pressed=true] i{outline:3px solid var(--eiche);outline-offset:-1px}
</style>''')
pfeil='<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 4l6 6-6 6"/></svg>'
pe('  <button id="bTour" class="haupt">','  <div id="gFassung" role="group" aria-label="Küche wählen"></div>\n  <button class="wahl" id="bPlatte"><span>Arbeitsplatte<small id="platteStand">Gefleckt</small></span>'+pfeil+'</button>\n  <button class="wahl" id="bLicht"><span>Ansicht<small>Tageszeit, Lampen und weitere Farben</small></span>'+pfeil+'</button>\n  <button id="bTour" class="haupt">')
i=P.rindex('  <button class="wahl" id="bLicht">'); P=P[:i]+P[P.index('\n',i)+1:]
pe('Geht von allein durch alle Räume und zeigt in jedem etwas.','Geht von allein durch die Küche und öffnet die Schränke.'); pe('Stelle im Haus markieren','Stelle in der Küche markieren'); pe('<span id="raumname">Eingang','<span id="raumname">Küche'); pe('Tippe auf den Boden, Türen öffnen sich selbst','Tippe auf den Boden, dann gehst du dorthin'); pe('3D Ansicht des Hauses','3D Ansicht der Küche')
i=P.index('  <div class="zeile" style="margin-top:14px"><button data-ort="strasse">'); P=P[:i]+P[P.index('\n',i)+1:]
gr=lambda t,i,r='group':f'<div class="gruppe"><h3>{t}</h3><div class="farben" id="{i}" role="group" aria-label="{t}"></div></div>'
pe('<div class="gruppe"><h3>Wand an Dusche und WC</h3><div class="zeile" id="gDusche"></div></div>',gr('Arbeitsplatte','gPlattenA')+'\n  <div id="nurPlan">'+'\n  '.join(gr(t,i) for t,i in(('Unterschränke','gUnten'),('Insel','gInsel'),('Hängeschränke','gOber'),('Hochschränke','gHoch'),('Fliesenspiegel','gSpiegel'),('Backsteintapete','gStein'),('Balken und Pfosten','gBalken'),('Boden im Essbereich','gEssboden')))+'</div>\n  <div class="gruppe"><h3>Türen und Schubladen</h3><div class="zeile" id="gAlle"></div></div>')
# Farben stehen oben, Tageszeit und Lampen darunter
i=P.index('  <div class="gruppe"><h3>Tageszeit</h3>'); k=P.index('<div class="gruppe"><h3>Arbeitsplatte</h3>'); t=P[i:k]; P=P[:i]+'  '+P[k:]; pe('  <div class="gruppe"><h3>Türen und Schubladen</h3>',t.rstrip()+'\n  <div class="gruppe"><h3>Türen und Schubladen</h3>')
pe('Tageszeit, Lampen und weitere Farben','Farben, Tageszeit und Lampen')
pe('<section class="blatt" id="licht"','<section class="blatt" id="platten" hidden aria-label="Arbeitsplatte">\n  <div class="kopf"><h2>Arbeitsplatte</h2><button data-zu>Fertig</button></div>\n  <div id="gPlatten" class="farben" role="group" aria-label="Arbeitsplatte wählen"></div>\n</section>\n<section class="blatt" id="licht"')
pe('Euer Haus, begehbar','Eure neue Küche, begehbar'); pe('Türen öffnest du mit einem Tipp. Am Computer gehen auch WASD und die Maus. Einen geführten Rundgang findest du im Menü oben links.','Schränke, Backofen, Kochfeld und Wasserhahn gehen mit einem Tipp. Arbeitsplatten und meinen Gegenvorschlag findest du im Menü oben links.')
pe('src="app.js"','src="app.js?v='+VER+'"')
open(R+'augustfehn/index.html','w').write(P)
