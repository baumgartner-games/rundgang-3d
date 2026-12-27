// Küche Augustfehn: gleiche Technik wie der Hausrundgang. Zwei Fassungen im selben Raum, "plan" (Zeichnung) und "vorschlag"
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { vrBauen, vrMoeglich } from './xr.js?v=20261227142722';
import { wegSuchen, platzBei } from '../weg.js';
import { tourBauen, STATIONEN } from '../tour.js';
const $ = i => document.getElementById(i), STAND = new URL(import.meta.url).search; // gleiche Kennung an allen Dateien, damit alte und neue nie gemischt werden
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

// ---------- Renderer
{ const c = THREE.ShaderChunk.tonemapping_pars_fragment, s = 'color = agxDefaultContrastApprox( color );'; // etwas mehr Kontrast und Farbe als AgX pur
  THREE.ShaderChunk.tonemapping_pars_fragment = c.replace(s, s + ' color = pow( color, vec3( 1.28 ) ); color = mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, 1.22 );'); }
const leinwand = $('c'), handy = matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas:leinwand, antialias:true, powerPreference:'high-performance' });
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1;
let dpr = Math.min(devicePixelRatio || 1, handy ? 2 : 1.75); renderer.setPixelRatio(dpr);
const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(68, 1, .04, 140); kamera.rotation.order = 'YXZ';
const rig = new THREE.Group(); rig.add(kamera); szene.add(rig); let vr = null; const inVr = () => renderer.xr.isPresenting; // am Bildschirm steht das Rig auf null
const zielFov = () => { const hoch = innerWidth < innerHeight; return document.body.classList.contains('tour') ? (hoch ? 104 : 82) : hoch ? 78 : 64; }; // im Rundgang Weitwinkel, sonst sieht man auf dem Handy zu wenig
function groesse() { if (renderer.xr.isPresenting) return; const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); kamera.aspect = w/h; kamera.fov = zielFov(); kamera.updateProjectionMatrix(); }
addEventListener('resize', groesse); groesse();

// ---------- gemeinsame Shaderwerte
const U = { uTag:{ value:new THREE.Color(1,1,1) }, uTagI:{ value:new THREE.Color(1,1,1) }, // uTagI = Tageslicht innen, abends schwächer, damit keine Sonnenflecken bleiben
  uL:{ value:new THREE.Vector3() }, uLog:{ value:new THREE.Vector3() }, uS:{ value:new THREE.Vector3() }, uSog:{ value:new THREE.Vector3() }, uWarm:{ value:new THREE.Color(1.08,.90,.70) } };
let V = {}, sonden = {}, meshes = [], tueren = [], teile = {}, innen = {}, lampenM = [], glueh = [], teilDaten = [], schalter = [], kol = [], licht = {}, orte = {}; const fassungen = {}; // alles, was zur gezeigten Fassung gehört
function benutzen(v) { V = v; ({ sonden, meshes, tueren, teile, innen, lampenM, glueh, teilDaten, schalter, kol, licht, orte } = v); }
function sondenWerte(r) {
  if (sonden[r]) return sonden[r];
  const p = SONDE[r], b = RAEUME[r]; let mn, mx;
  if (b) { const q = b[1]; mn = new THREE.Vector3(Math.min(...q.map(a=>a[0])), b[2], Math.min(...q.map(a=>a[2]))); mx = new THREE.Vector3(Math.max(...q.map(a=>a[1])), b[3], Math.max(...q.map(a=>a[3]))); }
  else { mn = new THREE.Vector3(-300,-300,-300); mx = new THREE.Vector3(300,300,300); }
  return sonden[r] = { pos:new THREE.Vector3(...p), mn, mx, mats:[], rt:null, merk:new Map() };
}
function patch(m, raum, tag, lampe, og, stimm) { // lampe = Deckenstrahler, stimm = alle übrigen Lampen, je drei Gruppen in RGB
  const s = sondenWerte(raum); s.mats.push(m);
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uTag:lampe ? U.uTagI : U.uTag, uL:og ? U.uLog : U.uL, uS:og ? U.uSog : U.uS, tStimm:{ value:stimm }, uWarm:U.uWarm, tLampe:{ value:lampe }, bMin:{ value:s.mn }, bMax:{ value:s.mx }, bPos:{ value:s.pos } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec3 uTag,uL,uS,uWarm,bMin,bMax,bPos;uniform sampler2D tLampe,tStimm;')
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',
        'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );\nvec3 a_=(bMax-vW)/reflectVec,b_=(bMin-vW)/reflectVec;vec3 c_=max(a_,b_);float d_=max(min(min(c_.x,c_.y),c_.z),.01);reflectVec=normalize(vW+reflectVec*d_-bPos);'));
    if (tag) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', `
      vec3 lT=pow(texture2D(lightMap,vLightMapUv).rgb,vec3(3.5))*5.*uTag;
      ${lampe ? 'lT+=uWarm*dot(pow(texture2D(tLampe,vLightMapUv).rgb,vec3(3.5))*4.,uL)+uWarm*dot(pow(texture2D(tStimm,vLightMapUv).rgb,vec3(3.5))*2.,uS);' : ''}
      irradiance+=lT*PI;
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        float vk=clamp(dot(lT,vec3(.33))*6.,.25,1.); radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*vk;
      #endif`);
  };
  m.customProgramCacheKey = () => (tag ? 'L' : 'D') + (lampe ? 'l' : '');
}
// ---------- Himmel
const himmelU = { t:{ value:null }, f:U.uTag, abend:{ value:0 } };
const himmel = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, uniforms:himmelU,
  vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform sampler2D t;uniform vec3 f;uniform float abend;void main(){vec3 n=normalize(d);float u=atan(n.z,n.x)*.15915494+.5;vec4 a=textureGrad(t,vec2(u,asin(clamp(n.y,-1.,1.))*.31830989+.5),vec2(0.),vec2(0.));
   vec3 c=a.rgb*1.35; float l=dot(c,vec3(.3,.6,.1)); vec3 glut=mix(vec3(.62,.30,.16),vec3(.10,.15,.32),smoothstep(-.02,.45,n.y)); c=mix(c*f,l*glut*.16+glut*.045*smoothstep(-.05,.1,n.y),abend); gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }` }));
himmel.frustumCulled = false; himmel.renderOrder = -10; szene.add(himmel);

// ---------- Laden mit echtem Fortschritt
let geladen = 0;
async function hole(u, art) {
  const r = await fetch(u + STAND); if (!r.ok) throw new Error(u + ' ' + r.status);
  const rd = r.body.getReader(), teile = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; teile.push(value); geladen += value.length; fortschritt(Math.min(99, Math.round(geladen / summe * 100))); }
  const b = new Blob(teile, art === 'jpg' ? { type:'image/jpeg' } : {}); return art === 'json' ? JSON.parse(await b.text()) : art === 'bin' ? b.arrayBuffer() : b;
}
let summe = 1, fortschritt = p => { $('los').textContent = `Lädt … ${p} %`; };
async function textur(u, srgb, flip = false) {
  const b = await hole(u, 'jpg'), url = URL.createObjectURL(b), img = new Image(); img.src = url; await img.decode();
  const t = new THREE.Texture(img); t.flipY = flip; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const texturen = {};
const holTextur = n => texturen[n] ||= textur(`tex/${n}.jpg`, true, true).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const texFertig = {}; // schon geladene Texturen, für den Wechsel ohne Warten
async function flaeche(n, gr) { const t = await holTextur(n); t.repeat.set(1/gr[0], 1/gr[1]); texFertig[n] = t; return t; }
async function laden(name) {
  const groessen = await (await fetch('groessen.json' + STAND)).json(); summe = groessen[name]; geladen = 0; const alt = V;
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
const winkel = a => Math.atan2(Math.sin(a), Math.cos(a));
function schauen(p, s = 1.1) { return new Promise(f => { const dx = p[0] - pos.x, dz = p[2] - pos.z; blickZiel = { gier:Math.atan2(-dx, -dz), nick:klemm(Math.atan2(p[1] - hoehe, Math.hypot(dx, dz)), -1.1, .9), bis:uhr + s, f }; }); }
function gangSchritt(dt) {
  if (blickZiel) { const k = 1 - Math.exp(-dt*4.5); pos.gier += winkel(blickZiel.gier - pos.gier)*k; pos.nick += (blickZiel.nick - pos.nick)*k; if (uhr >= blickZiel.bis) { const f = blickZiel.f; blickZiel = null; f(); } }
  if (!gang) return; const g = gang, halt = false;
  let rest = 0; for (let i = g.i, a = pos; i < g.weg.length; a = g.weg[i++]) rest += Math.hypot(g.weg[i].x - a.x, g.weg[i].z - a.z);
  g.v += ((halt ? 0 : Math.min(g.tempo, .35 + rest*2.2)) - g.v)*(1 - Math.exp(-dt*6)); let s = g.v*dt;
  while (s > 0 && g.i < g.weg.length) { const b = g.weg[g.i], dx = b.x - pos.x, dz = b.z - pos.z, l = Math.hypot(dx, dz); if (l <= s + .001) { pos.x = b.x; pos.z = b.z; s -= l; g.i++; } else { pos.x += dx/l*s; pos.z += dz/l*s; s = 0; } }
  if (g.i >= g.weg.length) return gangEnde(true);
  if (g.dreht) { let voraus = .9, a = pos, q = g.weg[g.i]; for (let i = g.i; i < g.weg.length; i++) { q = g.weg[i]; const l = Math.hypot(q.x - a.x, q.z - a.z); if (l >= voraus) { q = { x:a.x + (q.x - a.x)*voraus/l, z:a.z + (q.z - a.z)*voraus/l }; break; } voraus -= l; a = q; }
    if (Math.hypot(q.x - pos.x, q.z - pos.z) > .25) { const k = 1 - Math.exp(-dt*3.2); pos.gier += winkel(Math.atan2(-(q.x - pos.x), -(q.z - pos.z)) - pos.gier)*k; pos.nick += (-.08 - pos.nick)*k; } }
}
let schrittZeit = .016;
// ---------- Eingabe: zwei Sticks, Wischen, Maus, Tasten, Gamepad
const L = { x:0, y:0 }, R = { x:0, y:0 }, tasten = {}; let blattOffen = false;
function stick(el, a) {
  let id = null; const k = el.firstElementChild;
  const setz = e => { const r = el.getBoundingClientRect(), m = r.width/2 - 14; let x = e.clientX - r.left - r.width/2, y = e.clientY - r.top - r.height/2; const l = Math.hypot(x, y); if (l > m) { x *= m/l; y *= m/l; } k.style.transform = `translate(${x}px,${y}px)`; a.x = x/m; a.y = y/m; };
  el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); setz(e); e.preventDefault(); });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) setz(e); });
  for (const n of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(n, e => { if (e.pointerId === id) { id = null; a.x = a.y = 0; k.style.transform = ''; } });
}
stick($('sl'), L); stick($('sr'), R);
const zeiger = new Map();
leinwand.addEventListener('pointerdown', e => { zeiger.set(e.pointerId, { x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, t:performance.now() }); leinwand.setPointerCapture(e.pointerId); leinwand.focus({ preventScroll:true }); });
leinwand.addEventListener('pointermove', e => { const p = zeiger.get(e.pointerId); if (!p || steigt) return; if (gang && !gang.tour && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 9) gang.dreht = false; if (blickZiel && !gesperrt) { const f = blickZiel.f; blickZiel = null; f(); } const f = e.pointerType === 'mouse' ? .0038 : .0052; pos.gier += (e.clientX - p.x)*f; pos.nick = klemm(pos.nick + (e.clientY - p.y)*f, -1.35, 1.35); p.x = e.clientX; p.y = e.clientY; });
leinwand.addEventListener('pointerup', e => { const p = zeiger.get(e.pointerId); zeiger.delete(e.pointerId); if (p && Math.hypot(e.clientX-p.x0, e.clientY-p.y0) < 9 && performance.now()-p.t < 400) tipp(e.clientX, e.clientY); });
leinwand.addEventListener('pointercancel', e => zeiger.delete(e.pointerId));
for (const n of ['gesturestart','contextmenu']) document.addEventListener(n, e => e.preventDefault());
addEventListener('keydown', e => { if (/TEXTAREA|INPUT/.test(e.target.tagName)) return; if (e.key === 'Escape') blattZu(); if (e.code === 'KeyC' && !e.repeat && !gesperrt) ducken(!geduckt); tasten[e.code] = 1; if (e.code === 'KeyE' && ziel && !blattOffen) ausfuehren(); if (/^Arrow|Space/.test(e.code) && !blattOffen) e.preventDefault(); });
addEventListener('keyup', e => tasten[e.code] = 0); addEventListener('blur', () => { for (const k in tasten) tasten[k] = 0; });
const klemm = (v, a, b) => Math.max(a, Math.min(b, v)), tot = v => Math.abs(v) < .1 ? 0 : (v - Math.sign(v)*.1)/.9;

// ---------- Blickstrahl, Tueren, Notizen
const strahl = new THREE.Raycaster(); let ziel = null, notizModus = false;
function treffer(nx, ny) {
  strahl.setFromCamera(new THREE.Vector2(nx, ny), kamera); strahl.far = 40; const l = strahl.intersectObjects(meshes.filter(m => m.visible), false);
  return l.find(h => h.object.userData.mat !== 'glas') || null;
}
const tuerVon = h => h && h.distance < 3.6 ? h.object.userData.teil || null : null;
const schalterVon = h => h && h.distance < 4 && h.object.userData.mat === 'schalter' ? schalter.map(s => [s, (s[0]-h.point.x)**2 + (s[1]-h.point.y)**2 + (s[2]-h.point.z)**2]).sort((a, b) => a[1]-b[1])[0][0] : null;
function umschalten() { zustand.zeit = zustand.zeit === 'tag' ? 'abend' : 'tag'; for (const k in zustand.lampen) zustand.lampen[k] = 1; lichtSetzen(); bedienung(); merken(); } // der Lichtschalter wechselt zwischen Tag und Abend
const betaetigen = t => { t.auf = t.auf ? 0 : 1; };
const zielText = z => z.sw ? (zustand.zeit === 'tag' ? 'Licht an, es wird Abend' : 'Licht aus, es wird Tag') : z.name === 'Wasserhahn' ? (z.auf ? 'Wasser zudrehen' : 'Wasser aufdrehen') : z.typ === 'an' ? `${z.name} ${z.auf ? 'ausschalten' : 'einschalten'}` : `${z.name} ${z.auf ? 'schließen' : 'öffnen'}`;
function tipp(x, y) { const n = pins.map(p => ({ p, v:p.sprite.position.clone().project(kamera) })).filter(q => q.v.z < 1 && p_nah(q.p) && Math.hypot((q.v.x+1)/2*innerWidth-x, (1-q.v.y)/2*innerHeight-y) < 26)[0]; if (n && notizModus) return schreiben(n.p.n);
  const tr = treffer(x/innerWidth*2-1, 1-y/innerHeight*2), sw = schalterVon(tr); if (sw && !notizModus) return umschalten(sw); if (gesperrt) return; const t = tuerVon(tr); if (t && !notizModus) return betaetigen(t);
  if (menue.tippen && !notizModus && tr) hinTippen(tr); }
async function hinTippen(tr) { // Boden: genau dorthin. Wand oder Möbel: davor
  if (tour.laeuft) return; const p = tr.point, n = tr.face ? tr.face.normal.clone().transformDirection(tr.object.matrixWorld) : new THREE.Vector3(0, 1, 0); if (n.dot(strahl.ray.direction) > 0) n.negate(); const flach = n.y > .6, x = p.x + (flach ? 0 : n.x*.35), z = p.z + (flach ? 0 : n.z*.35);
  const y = 0; if (!await geheZu({ x, y, z }, { zeigen:true }) && !gang) melde('Dorthin finde ich keinen Weg'); }
const p_nah = p => kamera.position.distanceTo(p.sprite.position) < 9;
const zielRing = new THREE.Mesh(new THREE.RingGeometry(.13, .17, 40).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({ color:0xe2b27a, toneMapped:false, transparent:true, opacity:.9, side:THREE.DoubleSide, depthWrite:false })); zielRing.visible = false; zielRing.renderOrder = 18; szene.add(zielRing);
const ring = new THREE.Mesh(new THREE.RingGeometry(.085, .105, 40), new THREE.MeshBasicMaterial({ color:0xe2b27a, toneMapped:false, depthTest:false, transparent:true, opacity:.95, side:THREE.DoubleSide })); ring.visible = false; ring.renderOrder = 20; szene.add(ring);
let zielZeit = 0, letztTreffer = null;
function zielen(t) {
  if (t - zielZeit < 90) return; zielZeit = t; const h = treffer(0, 0); letztTreffer = h; const tuer = tuerVon(h), sw = schalterVon(h); ziel = tuer || (sw ? { sw } : null); const b = $('tat');
  if (notizModus) { b.hidden = !h; b.textContent = 'Notiz hier'; if (h) { const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0,1,0); if (n.dot(strahl.ray.direction) > 0) n.negate(); h.n = n; ring.position.copy(h.point).addScaledVector(n, .006); ring.lookAt(ring.position.clone().add(n)); ring.scale.setScalar(klemm(h.distance*.45, .5, 3)); } ring.visible = !!h; }
  else { ring.visible = false; b.hidden = !tuer && !sw || gesperrt || tour.laeuft; if (ziel) b.textContent = zielText(ziel); }
}
function ausfuehren() { if (gesperrt) return; if (notizModus) { if (letztTreffer) schreiben(null, letztTreffer); } else if (ziel?.sw) umschalten(ziel.sw); else if (ziel) betaetigen(ziel); }
$('tat').addEventListener('click', ausfuehren);
let notizen = [], pins = [], db = null, inArbeit = null;
const lokal = { lies() { try { return JSON.parse(localStorage.getItem('augustfehn-notizen') || '[]'); } catch { return []; } }, schreib() { try { localStorage.setItem('augustfehn-notizen', JSON.stringify(notizen)); } catch {} } };
function melde(s) { const m = $('meldung'); m.textContent = s; m.hidden = false; clearTimeout(melde.t); melde.t = setTimeout(() => m.hidden = true, 3200); }
function pinBild(nr) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(48,48,46,0,7); g.fill(); g.fillStyle = '#c4623f'; g.beginPath(); g.arc(48,48,39,0,7); g.fill(); g.fillStyle = '#fff'; g.font = '700 46px Figtree,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nr, 48, 51); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function notizenZeichnen() {
  for (const p of pins) { szene.remove(p.sprite); p.sprite.material.map.dispose(); p.sprite.material.dispose(); } pins = [];
  notizen.sort((a, b) => a.zeit - b.zeit); const ul = $('liste'); ul.textContent = ''; $('fertig').textContent = '';
  const zu = notizen.filter(n => n.erledigt), neu = notizen.filter(n => !n.erledigt); $('fertigbox').hidden = !zu.length; $('fertigkopf').textContent = `Erledigt (${zu.length})`;
  for (const n of zu) { const li = document.createElement('li'); li.textContent = `${n.raum}: ${n.text}`; if (n.antwort) { const s = document.createElement('small'); s.textContent = n.antwort; li.append(s); } $('fertig').append(li); }
  neu.forEach((n, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:pinBild(i+1), toneMapped:false, depthTest:true, transparent:true })); s.position.set(...n.punkt).addScaledVector(new THREE.Vector3(...n.normale), .05); s.scale.setScalar(.13); s.renderOrder = 19; szene.add(s); pins.push({ sprite:s, n });
    const li = document.createElement('li'), nr = document.createElement('b'), mi = document.createElement('div'), p = document.createElement('p'), kl = document.createElement('small'), kn = document.createElement('div'); nr.textContent = i+1; p.textContent = n.text; kl.textContent = `${n.raum}, ${n.flaeche}, ${FASSUNGEN[n.fassung] || FASSUNGEN.plan}`; mi.append(p, kl);
    const mach = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; kn.append(b); }; mach('Hin', async () => { blattZu(); await fassungSetzen(n.fassung || 'plan'); hin(n); }); mach('Ändern', () => schreiben(n)); li.append(nr, mi, kn); ul.append(li);
  });
  $('leer').hidden = neu.length > 0; $('kopieren').hidden = !neu.length; $('notizTitel').textContent = neu.length ? `Notizen (${neu.length})` : 'Notizen';
}
function hin(n) { [pos.x, pos.y, pos.z] = n.stand; pos.gier = n.blick[0]; pos.nick = n.blick[1]; sofort = true; }
function schreiben(n, h) {
  inArbeit = n ? { ...n } : { id:'n' + Date.now().toString(36) + Math.random().toString(36).slice(2,6), zeit:Date.now(), text:'', fassung:V.name, raum:h.point.x < -.1 ? 'Draußen' : RAEUME[raumVon(h.point.x, 0, h.point.z)][0], flaeche:(tuerVon(h) || {}).name || NAMEN[h.object.userData.mat] || (h.object.userData.art === 'mod' ? 'Dekoration' : 'Gegenstand'), material:h.object.userData.mat || h.object.userData.art, punkt:h.point.toArray().map(v => +v.toFixed(3)), normale:h.n.toArray().map(v => +v.toFixed(3)), stand:[pos.x,pos.y,pos.z].map(v => +v.toFixed(3)), blick:[+pos.gier.toFixed(3), +pos.nick.toFixed(3)], ansicht:{ zeit:zustand.zeit, platte:zustand.platte[V.name] } };
  $('sTitel').textContent = n ? 'Notiz ändern' : 'Neue Notiz'; $('wo').textContent = `${inArbeit.raum}, ${inArbeit.flaeche}`; $('notiztext').value = entwurf && !n ? entwurf : inArbeit.text; loeschen.hidden = !n; blatt('schreiben'); $('notiztext').focus();
}
let entwurf = ''; $('notiztext').addEventListener('input', e => { entwurf = e.target.value; });
const loeschen = document.createElement('button'); loeschen.textContent = 'Löschen'; $('sichern').after(loeschen);
loeschen.onclick = async () => { const id = inArbeit.id; notizen = notizen.filter(n => n.id !== id); entwurf = ''; lokal.schreib(); notizenZeichnen(); blattZu(); try { if (db) await db.doc('notizen/' + id).delete(); melde('Notiz gelöscht'); } catch { melde('Löschen ging nicht, bitte noch einmal versuchen'); } };
$('sichern').onclick = async () => {
  const t = $('notiztext').value.trim(); if (!t) return melde('Schreib kurz, was anders werden soll'); const n = { ...inArbeit, text:t }; notizen = notizen.filter(q => q.id !== n.id).concat(n); entwurf = ''; lokal.schreib(); notizenZeichnen(); blattZu();
  if (!db) return melde('Notiz auf diesem Gerät gesichert'); try { await db.doc('notizen/' + n.id).set(n); melde('Notiz gesichert'); } catch { melde('Nur auf diesem Gerät gesichert, bitte am Ende kopieren'); }
};
const offeneN = () => notizen.filter(n => !n.erledigt), alsText = () => `Notizen zur Küche Augustfehn (${offeneN().length})\n\n` + offeneN().map((n, i) => `${i+1}. ${FASSUNGEN[n.fassung] || FASSUNGEN.plan}, ${n.raum}, ${n.flaeche}\n${n.text}\n[Punkt x ${n.punkt[0]} h ${n.punkt[1]} z ${n.punkt[2]}, Material ${n.material}, Standort ${n.stand.join(' ')}, Blick ${n.blick.join(' ')}]`).join('\n\n');
$('kopieren').onclick = async () => { const t = alsText(), f = $('export'); f.value = t; try { await navigator.clipboard.writeText(t); melde('Alle Notizen kopiert'); } catch { f.hidden = false; f.focus(); f.select(); melde('Text markiert, bitte kopieren'); } };
notizen = lokal.lies(); notizenZeichnen();
// ---------- Bedienoberflaeche
const blaetter = ['plan','platten','licht','schreiben','sammlung','menue'];
const bildRuecken = () => { const b = ['licht', 'platten'].map($).find(e => !e.hidden), h = b ? b.offsetHeight : 0; if (h) kamera.setViewOffset(innerWidth, innerHeight, 0, Math.round(h/2), innerWidth, innerHeight); else kamera.clearViewOffset(); }; addEventListener('resize', () => bildRuecken()); // Auswahl offen: Bild nach oben schieben, damit die Küche darüber zu sehen ist
function blatt(n) { for (const b of blaetter) $(b).hidden = b !== n; $('schleier').hidden = n !== 'menue'; $('bMenue').setAttribute('aria-expanded', n === 'menue'); blattOffen = true; if (n === 'plan') planZeichnen(); if (n === 'licht' || n === 'platten') zurWahl(); bildRuecken(); L.x = L.y = R.x = R.y = 0; }
function blattZu() { for (const b of blaetter) $(b).hidden = true; bildRuecken(); $('schleier').hidden = true; $('bMenue').setAttribute('aria-expanded', false); blattOffen = false; document.activeElement?.blur?.(); }
document.querySelectorAll('[data-zu]').forEach(b => b.onclick = () => { entwurf = ''; blattZu(); });
$('raum').onclick = () => $('plan').hidden ? blatt('plan') : blattZu(); $('bLicht').onclick = () => $('licht').hidden ? blatt('licht') : blattZu(); $('bPlatte').onclick = () => blatt('platten');
const zurWahl = () => document.querySelectorAll('.farben').forEach(d => { const b = d.querySelector('[aria-pressed=true]'); if (b) d.scrollLeft = b.offsetLeft - d.offsetLeft - 60; });
$('gFassung').onclick = e => { const b = e.target.closest('button'); if (b) { blattZu(); fassungSetzen(b.dataset.k); } };
// ---------- Menü links
$('bMenue').onclick = () => $('menue').hidden ? blatt('menue') : blattZu(); $('schleier').onclick = blattZu;
function menueAnwenden() {
  document.querySelectorAll('#menue [data-schalter]').forEach(b => b.setAttribute('aria-checked', !!menue[b.dataset.schalter]));
  $('sr').hidden = !menue.kopfStick; if (!menue.kopfStick) R.x = R.y = 0; $('bDucken').hidden = !menue.ducken; document.body.classList.toggle('kopfstick', !!menue.kopfStick); if (!menue.ducken && geduckt) ducken(false);
}
$('menue').addEventListener('click', e => { const b = e.target.closest('[data-schalter]'); if (!b) return; const k = b.dataset.schalter; menue[k] = menue[k] ? 0 : 1; if (k === 'tippen' && !menue[k] && gang && !gang.tour && !steigt) gangEnde(false); menueAnwenden(); try { localStorage.setItem('augustfehn-menue', JSON.stringify(menue)); } catch {} });
try { const a = JSON.parse(localStorage.getItem('augustfehn-menue')); for (const k in menue) if (a && k in a) menue[k] = a[k] ? 1 : 0; } catch {}
$('bDucken').onclick = () => ducken(!geduckt);
// ---------- Geführter Rundgang
const teileVon = l => l.map(q => typeof q === 'number' ? teile[q] : tueren.find(t => t.name === q)).filter(Boolean);
const tour = tourBauen({
  geheZu:p => geheZu(p, { tempo:1.5, tour:true }), schauen, warten, teileVon, steigen:async () => {}, abbrechen:() => { if (gang?.tour) gangEnde(false); }, oben:() => false, unterbrochen:() => tour.pause || tourHalt,
  mitte:l => { const b = new THREE.Box3(); for (const t of l) for (const k of t.ks || [t.k]) b.expandByObject(k); return b.getCenter(new THREE.Vector3()).toArray(); },
  async anfang() { modus(false); blattZu(); nach('ueberblick'); await warten(1.2); },
  melden() { $('tour').hidden = false; tourKnopf(); },
  ende(fertig) { $('tour').hidden = true; document.body.classList.remove('tour'); if (gang?.tour) gangEnde(false); melde(fertig ? 'Das war der Rundgang. Schau dich gern weiter um' : 'Rundgang beendet'); },
});
let tourHalt = false; const tourKnopf = () => { $('tourPause').setAttribute('aria-pressed', tour.pause); $('tourPause').setAttribute('aria-label', tour.pause ? 'Rundgang fortsetzen' : 'Pause'); };
const tourAnhalten = an => { if (!tour.laeuft || steigt) return; tourHalt = an; tour.anhalten(an); if (an && gang?.tour) gangEnde(false); tourKnopf(); };
$('bTour').onclick = () => { if (steigt) return; STATIONEN.length = 0; STATIONEN.push(...V.stationen); document.body.classList.add('tour'); tour.start(); };
$('tourPause').onclick = () => tourAnhalten(!tour.pause); $('tourWeiter').onclick = () => { tourHalt = false; tour.weiter(); tourKnopf(); }; $('tourEnde').onclick = () => tour.stopp();
function modus(an) { notizModus = an; document.body.classList.toggle('notiz', an); $('bNotiz').setAttribute('aria-pressed', an); $('notizStand').textContent = an ? 'Notizmodus ist an, hier geht es zur Liste' : 'Stelle in der Küche markieren und aufschreiben'; zielZeit = 0; }
$('bNotiz').onclick = () => { if (!notizModus) { if (tour.laeuft) tour.stopp(); blattZu(); modus(true); melde('Schau auf eine Stelle und tippe „Notiz hier“'); } else $('sammlung').hidden ? blatt('sammlung') : blattZu(); };
$('beenden').onclick = () => { modus(false); blattZu(); };
function planZeichnen() {
  const w = -pos.gier*180/Math.PI, k = b => b[3] > 2 ? 'h' : b[3] > 1 ? 'mh' : 'm', wand = b => b[0] < -.05 || b[1] > W + .05 || b[4] < -.05 || (b[4] === 6.6 && b[5] === 6.8) || b[5] > 9.45 || (b[4] === 2.55 && b[5] === 2.8) || b[1] === .3;
  $('plaene').innerHTML = `<svg viewBox="-.3 -.3 4.85 7.35"><path class="boden" d="M0 0H${W}V9H0z"/>${[...kol].sort((a, b) => a[3] - b[3]).map(b => `<rect class="${wand(b) ? 'wand' : k(b)}" x="${b[0]}" y="${b[4]}" width="${b[1]-b[0]}" height="${b[5]-b[4]}"/>`).join('')}<path class="glas" d="M-.1 .85V2.1M-.1 3.75V5.85"/>
   ${Object.entries(orte).map(([o, [n, , , , , x, z]]) => `<g tabindex="0" role="button" aria-label="${n}" data-ort="${o}"><circle cx="${x}" cy="${z}" r=".19"/><text x="${x}" y="${z+.39}">${n}</text></g>`).join('')}
   <g transform="translate(${pos.x} ${pos.z}) rotate(${w})" pointer-events="none"><path d="M0-.28.19.18 0 .07-.19.18z" fill="#fff" stroke="#202325" stroke-width=".02"/></g></svg>`;
}
function nach(o) { const p = orte[o]; if (!p) return; gangEnde(false); pos.x = p[1]; pos.z = p[2]; pos.y = 0; pos.gier = p[3]*Math.PI/180; pos.nick = p[4]; letzterRaum = null; bild.n = 0; sofort = true; blattZu(); }
$('plan').addEventListener('click', e => { const g = e.target.closest('[data-ort]'); if (g) { if (tour.laeuft) tour.stopp(); nach(g.dataset.ort); } }); $('plan').addEventListener('keydown', e => { if (e.key === 'Enter') { const g = e.target.closest('g[data-ort]'); if (g) nach(g.dataset.ort); } });
function knoepfe(id, liste, an, f) { const d = $(id); d.innerHTML = liste.map(([k, t]) => `<button id="${id}-${k}" data-k="${k}">${t}</button>`).join(''); const z = () => d.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!an(b.dataset.k))); d.onclick = e => { const b = e.target.closest('button'); if (b) { f(b.dataset.k); z(); merken(); } }; z(); }
const plattenBild = async k => { const p = PLATTEN[k]; return p[3] ? flaeche(p[2], p[3]) : null; };
const jede = (n, f) => { for (const m of V.stoffe[n] || []) f(m); };
function tauschen() {
  const p = PLATTEN[zustand.platte[V.name]]; const wie = m => { const t = p[3] ? texFertig[p[2]] : null; if (!!m.map !== !!t) m.needsUpdate = true; m.map = t; m.color.set(t ? 0xffffff : p[2]); m.roughness = p[4]; }; jede('platte', wie);
  if (V.name !== 'plan') return;
  for (const [n, k] of [['front_h', 'hoch'], ['front_o', 'haenge'], ['front_u', 'unten'], ['front_i', 'insel']]) jede(n, m => m.color.set(FRONT[zustand[k]][1]));
  jede('fliese_m', m => { if (zustand.rueckwand === 'platte') return wie(m); if (!m.map) m.needsUpdate = true; m.map = texFertig.fliese_marmor_gross; m.color.set(0xffffff); m.roughness = .12; }); jede('backstein', m => { m.map = texFertig[zustand.stein === 'rot' ? 'backstein' : 'backstein_weiss']; });
  jede('balken', m => m.color.set(BALKEN[zustand.balken][1])); jede('boden_grau', m => { m.map = texFertig[zustand.essboden === 'grau' ? 'boden_grau' : 'boden_eiche']; });
}
async function platteSetzen(k) { zustand.platte[V.name] = k; merken(); bedienung(); await plattenBild(k); if (zustand.platte[V.name] !== k) return; tauschen(); lichtSetzen(); }
function merken() { try { localStorage.setItem('augustfehn-ansicht-3', JSON.stringify(zustand)); } catch {} }
function farbwahl(id, liste, an, f) { // Farbfelder zum Antippen, waagerecht wischbar
  const d = $(id); if (!d.children.length) { d.innerHTML = liste.map(([k, t, , u]) => `<button id="${id}-${k}" data-k="${k}"><i></i><b>${t}</b>${u ? `<small>${u}</small>` : ''}</button>`).join(''); d.onclick = e => { const b = e.target.closest('button'); if (b) f(b.dataset.k); }; }
  liste.forEach(([k, , bg], i) => { const b = d.children[i]; if (b.dataset.bg !== bg) { b.dataset.bg = bg; b.firstChild.style.background = bg; } b.setAttribute('aria-pressed', !!an(k)); });
}
function bedienung() {
  $('gFassung').innerHTML = Object.entries(FASSUNGEN).map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === V.name}">${t}</button>`).join('');
  const css = f => '#' + f.toString(16).padStart(6, '0'), bild = (n, w = 190) => `url(tex/${n}.jpg${STAND}) center/${w}px`;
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
const stelle = d => { for (const k of d.ks || [d.k]) { if (d.weg) k.position.set(d.basis.x + d.weg[0]*d.ist, d.basis.y + d.weg[1]*d.ist, d.basis.z + d.weg[2]*d.ist); else k.rotation[d.achse] = d.w*d.ist; if (d.moebel) k.updateMatrixWorld(true); } if (d.moebel) { const v = d.ist > .004; for (const o of d.in) o.visible = v; innenZeigen(d.raum); } };
function innenZeigen(r) { const v = tueren.some(t => t.typ !== 'an' && t.raum === r && (t.ist > .004 || t.auf)); for (const o of innen[r] || []) o.visible = v; }
// ---------- Schleife
let alt = 0, langsam = 0, gut = 0, hoehe = AUGE, wipp = 0, vL = [0,0];
function bild(t, frame) {
  const dt = Math.min(.05, (t - alt)/1000 || .016); const roh = t - alt; alt = t;
  let gx = 0, gy = 0, rx = 0, ry = 0; try { for (const g of navigator.getGamepads?.() || []) if (g) { gx += tot(g.axes[0]||0); gy += tot(g.axes[1]||0); rx += tot(g.axes[2]||0); ry += tot(g.axes[3]||0); if (g.buttons[0]?.pressed && !bild.k) ausfuehren(); bild.k = g.buttons[0]?.pressed; } } catch {}
  schrittZeit = dt; uhr += dt; if (wecker.length) { const l = wecker; wecker = []; for (const w of l) if (w[0] <= uhr) w[1](); else wecker.push(w); }
  const xrAn = inVr(); if (xrAn && !vr.schritt(t, dt, frame)) return;
  if (!xrAn && !(blattOffen && tour.laeuft)) gangSchritt(dt);
  if (!blattOffen && !xrAn && !gesperrt) {
    const dreh = menue.kopfStick ? 0 : tot(L.x); // ohne Kopf Stick dreht der linke Stick den Blick, vor und zurück ist gehen
    let vx = (menue.kopfStick ? tot(L.x) : 0) + gx + (tasten.KeyD||0) - (tasten.KeyA||0), vz = tot(L.y) + gy + (tasten.KeyS||tasten.ArrowDown||0) - (tasten.KeyW||tasten.ArrowUp||0); const l = Math.hypot(vx, vz); if (l > 1) { vx /= l; vz /= l; } const will = Math.max(l, Math.abs(dreh)); if (will > .15 && gang) { if (gang.tour) tourAnhalten(true); else gangEnde(false); } else if (will > .15 && tour.laeuft && !tour.pause) tourAnhalten(true);
    const v = 1.8*(geduckt ? .55 : 1), g = 1 - Math.exp(-dt*11); vL[0] += (vx*v - vL[0])*g; vL[1] += (vz*v - vL[1])*g;
    const s = Math.sin(pos.gier), c = Math.cos(pos.gier); if (Math.hypot(...vL) > .02) gehe((vL[0]*c + vL[1]*s)*dt, (-vL[0]*s + vL[1]*c)*dt);
    const q = a => a*Math.abs(a); pos.gier -= (q(tot(R.x) + rx) *2.6 + q(dreh)*2.1 + ((tasten.ArrowRight||0) - (tasten.ArrowLeft||0))*1.8)*dt; pos.nick = klemm(pos.nick - q(tot(R.y) + ry)*1.8*dt, -1.35, 1.35);
  }
  if (xrAn) hoehe = pos.y + AUGE; else if (sofort) hoehe = pos.y + augenhoehe(); else hoehe += (pos.y + augenhoehe() - hoehe)*(1 - Math.exp(-dt*(steigt ? 16 : 12)));
  if (!xrAn) { const f = zielFov(); if (Math.abs(kamera.fov - f) > .05) { kamera.fov += (f - kamera.fov)*(1 - Math.exp(-dt*4)); kamera.updateProjectionMatrix(); }
    kamera.position.set(pos.x, hoehe, pos.z); kamera.rotation.set(pos.nick, pos.gier, 0); } himmel.position.copy(xrAn ? vr.kopf : kamera.position);
  const r = raumVon(pos.x, pos.y, pos.z); if (r !== letzterRaum || !bild.n) { letzterRaum = r; bild.n = 1; $('raumname').textContent = RAEUME[r][0]; }
  zielExpo = expo(r); renderer.toneMappingExposure = sofort ? zielExpo : renderer.toneMappingExposure * Math.pow(zielExpo/renderer.toneMappingExposure, 1 - Math.exp(-dt*3)); sofort = false;
  for (const d of tueren) if (Math.abs(d.auf - d.ist) > .001) { d.ist += (d.auf - d.ist)*(1 - Math.exp(-dt*6)); stelle(d); }
  for (const p of pins) p.sprite.visible = notizModus && (p.n.fassung || 'plan') === V.name && p_nah(p);
  if (offen.length) sondeRendern(offen.shift()); if (xrAn) ring.visible = false; else zielen(t); renderer.render(szene, kamera);
  if (xrAn) { if (roh < 200) { langsam = langsam*.97 + roh*.03; if (langsam > 19 && ++gut > 120) vr.sparen = true; } return; }
  if (roh < 200) { langsam = langsam*.96 + roh*.04; if (langsam > 27 && dpr > 1 && ++gut > 50) { dpr = Math.max(1, dpr - .25); renderer.setPixelRatio(dpr); groesse(); gut = 0; langsam = 16; } }
}
// ---------- VR (Einzelheiten in xr.js)
const bedienbar = () => bedienbar.l ||= meshes.filter(m => m.userData.mat === 'schalter' || (m.userData.teil && m.userData.art !== 'innen'));
async function vrVorbereiten() {
  if (!await vrMoeglich()) return; const k = JSON.stringify(zustand);
  for (const zeit of ['abend', 'tag']) { zustand.zeit = zeit; for (const l in zustand.lampen) zustand.lampen[l] = 1; lichtSetzen(true); } Object.assign(zustand, JSON.parse(k)); lichtSetzen(true); // beide Lichtstimmungen vorab, damit der Schalter in der Brille nicht ruckelt
  vr = vrBauen({ szene, renderer, kamera, rig, pos, get tueren() { return tueren; }, OG, boden, stoesst, stelle, kol:() => kol, bedienbar, zielVon:t => { const s = schalterVon(t); return s ? { sw:s } : tuerVon(t); }, text:zielText, tun:z => { if (z.sw) umschalten(); else z.auf = z.auf ? 0 : 1; }, DECKE:H, sonde:() => sonden[letzterRaum]?.rt?.texture, ende:() => { sofort = true; langsam = gut = 0; groesse(); } });
  $('vrHilfe').hidden = false; for (const b of [$('losVr'), $('bVr')]) { b.hidden = false; b.onclick = async () => { try { if (!inVr()) blattZu(); if (tour.laeuft) tour.stopp(); gangEnde(false); ducken(false); modus(false); langsam = gut = 0; await vr.starten(); los(); } catch (e) { console.warn(e); melde(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'Der Browser hat VR hier nicht erlaubt' : 'VR ließ sich nicht starten'); } }; }
}
// ---------- Start
addEventListener('error', e => { if ($('start') && !$('start').classList.contains('weg')) $('los').textContent = 'Fehler beim Laden, bitte neu öffnen'; });
try { const a = JSON.parse(localStorage.getItem('augustfehn-ansicht-3')), g = { zeit:['tag','abend','nacht'], fassung:Object.keys(FASSUNGEN), hoch:Object.keys(FRONT), unten:Object.keys(FRONT), insel:Object.keys(FRONT), haenge:Object.keys(FRONT), rueckwand:['marmor','platte'], balken:Object.keys(BALKEN), stein:['weiss','rot'], essboden:['grau','eiche'] }; if (a) { a.insel ??= a.unten; for (const k in g) if (g[k].includes(a[k])) zustand[k] = a[k]; for (const k in FASSUNGEN) if (PLATTEN[a.platte?.[k]]) zustand.platte[k] = a.platte[k]; for (const k in zustand.lampen) if (a.lampen && k in a.lampen) zustand.lampen[k] = a.lampen[k] ? 1 : 0; } } catch {}
function los() { $('start').classList.add('weg'); $('hud').hidden = false; $('ziel').hidden = false; leinwand.focus({ preventScroll:true }); setTimeout(() => $('start').hidden = true, 700); }
laden(zustand.fassung).then(() => {
  tauschen(); tueren.forEach(stelle); menueAnwenden(); bedienung(); lichtSetzen(true); vrVorbereiten(); renderer.setAnimationLoop(bild);
  $('los').disabled = false; $('los').textContent = 'Küche betreten'; $('los').onclick = los;
}).catch(e => { console.error(e); $('los').textContent = 'Laden ging nicht. Bitte Seite neu öffnen'; });
window.__haus = { THREE, szene, kamera, renderer, get V() { return V; }, get meshes() { return meshes; }, get tueren() { return tueren; }, get sonden() { return sonden; }, get gang() { return gang; }, pos, zustand, nach, lichtSetzen, tauschen, bedienung, fassungSetzen, platteSetzen, stelle, expo, gehe, geheZu, tour, menue, menueAnwenden, modus, boden, stoesst, treffer, zielText, bild, bereit:() => !$('los').disabled, los };
