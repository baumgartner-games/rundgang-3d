// Hausrundgang: three.js, vorberechnetes Licht (Lightmaps) plus Spiegelungs-Sonden je Raum
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { vrBauen, vrMoeglich } from './xr.js';
import { wegSuchen, platzBei } from './weg.js';
import { tourBauen } from './tour.js';
const $ = i => document.getElementById(i);
const OG = 3.06, AUGE = 1.66, RAD = .23;
const RAEUME = { // Boxen: x0,x1,z0,z1,y0,y1 | Startpunkt x,z,Blick (Grad, 0 = Garten, 90 = Haustrennwand)
  wohnen: ['Küche, Essen, Wohnen', [[0,6.84,0,4.1],[3.89,6.84,4.1,6.83]], 0, 2.5, [4.3,3.75,42]],
  flur: ['Flur', [[2.2,3.72,4.27,10.26],[0,2.2,4.27,5.4]], 0, 2.64, [2.95,9.6,0]],
  arbeit: ['Arbeiten', [[3.83,6.84,7,10.26]], 0, 2.64, [4.2,7.95,-130]],
  wc: ['Gäste-WC', [[0,2.09,9.12,10.26]], 0, 2.64, [1.8,9.85,65]],
  hwr: ['HWR', [[0,2.09,5.46,9.01]], 0, 2.64, [1.6,7.0,160]],
  eltern: ['Schlafzimmer', [[0,3.72,0,4.16]], OG, OG+2.6, [3.3,3.3,40]],
  kind2: ['Kinderzimmer 2', [[3.83,6.84,0,5.39]], OG, OG+2.6, [4.3,4.4,-30]],
  kind: ['Kinderzimmer 1', [[3.83,6.84,5.5,10.26]], OG, OG+2.6, [4.4,6.4,-145]],
  bad: ['Bad', [[0,3.72,6.71,10.26]], OG, OG+2.6, [2.6,7.05,168]],
  flurO: ['Flur oben', [[0,3.72,4.27,6.6]], OG, OG+2.6, [3.2,6.2,45]],
  dach: ['Dachboden', [[0,6.84,1.72,8.53]], 5.9, 8.76, [2.93,4.2,-70]],
};
const DRAUSSEN = { strasse: [4.6,18.4,14], garten: [5.2,-7.4,168] };
const SONDE = { wohnen:[4.2,1.35,2.6], flur:[2.95,1.4,7.4], arbeit:[5,1.4,8.6], wc:[1.3,1.4,9.8], hwr:[1.2,1.4,7.8], eltern:[2,OG+1.4,2.7], kind2:[4.9,OG+1.4,3.2], kind:[5,OG+1.4,7.6], bad:[2.3,OG+1.4,8.2], flurO:[2.9,OG+1.4,5.4], dach:[3.4,7.4,5.1], aussen:[9,2.2,14] };
const NAMEN = { putz:'Wand', decke:'Decke', dielen:'Dielenboden', stein80:'Fliese 80 × 80', badfliese:'Badfliese', duschwand:'Wand an Dusche und WC', front:'Küchenfront', eiche:'Holzfläche', nuss:'Waschtisch-Holz', marmor:'Küchenrückwand', keramik:'Sanitärkeramik', klinker:'Klinker', dach:'Dach', glas:'Glas', spiegel:'Spiegel', weiss:'Weiße Fläche', polster:'Polster', teppich:'Teppich', schwarz:'Schwarzes Teil', schwarzglas:'Glasfläche schwarz', pflaster:'Pflaster', terrasse:'Terrasse', rasen:'Rasen', leiste:'Sockelleiste', chrom:'Armatur', griff:'Griff', licht:'Lampe', spot:'Deckenstrahler', sofa:'Ecksofa', berry:'Zierkissen', schalter:'Lichtschalter', dose:'Steckdose', kerneiche:'Wohnwand Runa', runa:'Lowboard Runa', rinde:'Rinde in der Wohnwand', lampenstoff:'Stehlampe', nachtlicht:'Treppenlicht', blatt:'Hängepflanze', stahl:'Edelstahl', rollschicht:'Rollschicht', sichtschutz:'Zaun', zaun:'Zaun', pv:'Solarmodul', anthrazit:'Rahmen anthrazit', hecke:'Hecke', innen:'Schrankinneres', innen_d:'Backofen innen', metallgitter:'Metall', bett:'Bettwäsche', grimo:'Schrankfront Grimo', screen:'Bildschirm', balken:'Sparren', rauspund:'Dachboden Dielen', daemmung:'Dachschräge', pappe:'Umzugskarton', kommodenholz:'Kommode Holz' };
const DACH = { boden:5.9, vorn:4.46, hinten:13.06, steigung:.839, balken:.13, x:[0,6.84], luke:[2.62,3.23,4.77,5.93], angel:[2.925,5.65,4.77], oben:[2.925,4.36], unten:[2.925,6.2] };
const menue = { kopfStick:0, ducken:0, tippen:0, geist:0 }; // Schalter im Menü, alle anfangs aus
const zustand = { zeit:'tag', lampen:{ wohnen:1, flur:1, neben:1, bad:1, schlaf:1 }, decke:1, dusche:'dunkel' };
const pos = { x:2.95, y:0, z:9.6, gier:0, nick:-.04 };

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
const sonden = {}, meshes = [], dynamisch = [], tueren = [], mats = new Map(), austausch = { duschwand:[] };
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
  const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status);
  const rd = r.body.getReader(), teile = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; teile.push(value); geladen += value.length; $('los').textContent = `Lädt … ${Math.min(99, Math.round(geladen / groessen.summe * 100))} %`; }
  const b = new Blob(teile, art === 'jpg' ? { type:'image/jpeg' } : {}); return art === 'json' ? JSON.parse(await b.text()) : art === 'bin' ? b.arrayBuffer() : b;
}
let groessen = { summe:1 };
async function textur(u, srgb, flip = false) {
  const b = await hole(u, 'jpg'), url = URL.createObjectURL(b), img = new Image(); img.src = url; await img.decode();
  const t = new THREE.Texture(img); t.flipY = flip; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t;
}
let teilDaten = [], schalter = [], kol = [], stufen = [], licht = {};
async function laden() {
  groessen = await (await fetch('groessen.json')).json();
  const at = ['egS','egM','ogS','ogM','dgM','ext','gnd'];
  const [g, h, him, relief, reliefN, ...lm] = await Promise.all([hole('haus.glb','bin'), hole('haus.json','json'), textur('himmel.jpg', true, true), textur('relief.jpg', true), textur('relief_n.jpg', false),
    ...at.flatMap(k => { const innen = /^[eod]g/.test(k); return [textur(`lm_${k}_tag.jpg`, false), innen ? textur(`lm_${k}_lampe.jpg`, false) : null, innen ? textur(`lm_${k}_stimm.jpg`, false) : null]; })]);
  schalter = h.schalter || []; teilDaten = h.teile || []; kol = h.col.filter(b => !(Math.abs(b[0]-2.09) < .01 && b[2] > 2.6 && b[2] < 2.7 && b[5] < 6.7)); // Oberkante neben der letzten Treppenstufe frei lassen
  stufen = h.steps; licht = h.licht; himmelU.t.value = him; him.wrapS = THREE.RepeatWrapping; him.generateMipmaps = false; him.minFilter = THREE.LinearFilter;
  for (const t of [relief, reliefN]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const karten = {}; at.forEach((k, i) => { karten[k] = lm.slice(3*i, 3*i+3); for (const t of karten[k]) if (t) t.channel = 1; });
  $('los').textContent = 'Baut das Haus auf …'; await new Promise(r => setTimeout(r, 30));
  const glb = await new GLTFLoader().parseAsync(g, ''); szene.add(glb.scene); glb.scene.updateMatrixWorld(true);
  const alle = []; glb.scene.traverse(o => { if (o.isMesh) alle.push(o); });
  for (const o of alle) {
    let k = o; while (k && !/^(dyn|mod|egS|egM|ogS|ogM|dgM|ext|gnd|glas|spiegel|zaun|innen)__/.test(k.name)) k = k.parent; if (!k) continue;
    const art = k.name.split('__')[0], raum = /^(dyn|mod)$/.test(art) ? k.userData.room : k.name.split('__')[1], tid = /^(dyn|mod)$/.test(art) ? 0 : parseInt(k.name.split('__')[2]) || 0, mn = (o.material.name || '').replace(/\.\d+$/, '');
    o.userData = { ...o.userData, nr:meshes.length, art, raum, mat:mn, wurzel:k }; meshes.push(o); o.matrixAutoUpdate = art === 'dyn';
    if (tid) { o.matrixAutoUpdate = true; teilZu(tid, k, o); } else if (art === 'innen') { (innen[raum] ||= []).push(o); o.visible = false; }
    const og = art[0] === 'o' || art === 'dgM' || ['eltern','kind','kind2','bad','flurO'].includes(raum), lm_ = karten[art], schl = `${mn}|${raum}|${art}|${o.material.uuid}`;
    let m = mats.get(schl);
    if (!m) {
      m = o.material.clone(); m.name = mn; mats.set(schl, m);
      for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 8;
      if (mn === 'glas') { m.transparent = true; m.opacity = .13; m.color.set(0x222628); m.roughness = .02; m.depthWrite = false; m.side = THREE.DoubleSide; }
      if (mn === 'licht' || mn === 'spot') m.emissive.set(0xfff0d8); if (mn === 'lampenstoff') m.emissive.set(0xffc98a); if (mn === 'nachtlicht') { m.emissive.set(0xffd9a0); m.emissiveIntensity = .15; nachtM.push(m); } if (mn === 'zaun') { m.transparent = true; m.opacity = .45; m.side = THREE.DoubleSide; m.depthWrite = false; } if (mn === 'blatt') m.side = THREE.DoubleSide;
      if (mn === 'rasen' || mn === 'hecke') m.color.setRGB(1,.9,.95); if (art === 'mod' || art === 'dyn') m.envMapIntensity = 1.25; if (art === 'innen') { m.envMapIntensity = .8; if (mn === 'glaeser') { m.transparent = true; m.opacity = .45; } } if (art === 'mod') m.side = THREE.DoubleSide;
      if (lm_) { m.lightMap = lm_[0]; }
      patch(m, raum, !!lm_, lm_ && lm_[1], og, lm_ && lm_[2]); if (austausch[mn]) { m.userData.alt = [m.map, m.normalMap]; austausch[mn].push(m); }
      if (mn === 'licht' || mn === 'spot' || mn === 'lampenstoff') { m.userData.spot = mn === 'spot'; m.userData.stoff = mn === 'lampenstoff'; m.userData.lampe = raum; lampenM.push(m); } if (mn === 'fenster_nb') nachbarM.push(m);
    }
    o.material = m;
    if (art === 'dyn') { if (!dynamisch.includes(k)) { dynamisch.push(k); if ((k.userData.typ === 'tuer' || k.userData.typ === 'schub')) tueren.push({ k, w:(k.userData.winkel||0)*Math.PI/180, auf:k.userData.offen ? 1 : 0, ist:k.userData.offen ? 1 : 0, box:k.userData.box, name:k.userData.name, achse:k.userData.achse || 'y', weg:k.userData.weg, ohne:k.userData.ohne, basis:k.position.clone() }); } }
    if (art === 'spiegel') (spiegelTeile[raum] ||= []).push(o);
  }
  lukeBauen(alle);
  for (const [r, os] of Object.entries(spiegelTeile)) spiegelBauen(os, r);
  reliefT = [relief, reliefN];
  for (const r of Object.keys(sonden)) sondenWerte(r);
}
const spiegelTeile = {}, innen = {}, teile = {}, nachtM = [], lampenM = [], nachbarM = [], spiegel = []; let reliefT;
// Schranktueren, Schubladen, Klappen: Teile mit gemeinsamer Nummer bewegen sich zusammen
function teilZu(id, k, o) {
  let t = teile[id]; const d = teilDaten[id];
  if (!t) { t = teile[id] = { ks:[], os:[], in:[], w:(d.winkel||0)*Math.PI/180, auf:0, ist:0, name:d.name, achse:d.achse || 'y', weg:d.weg, ohne:1, raum:d.room, moebel:1, luke:d.luke, basis:k.position.clone() }; tueren.push(t); }
  if (!t.ks.includes(k)) t.ks.push(k); o.userData.teil = t; if (o.userData.art === 'innen') { t.in.push(o); o.visible = false; }
}
// Dachluke: Klappe schwenkt nach unten, danach fahren drei Leiterteile aus
let luke = null;
function lukeBauen(alle) {
  luke = tueren.find(t => t.luke); if (!luke) return; const g = new THREE.Group(); g.position.copy(luke.basis); szene.add(g); luke.gruppe = g; luke.leiter = [];
  for (const o of alle) { let k = o; while (k && !/^mod__leiter/.test(k.name)) k = k.parent; if (!k) continue; o.matrixAutoUpdate = true; o.userData.teil = luke; if (!luke.leiter.includes(k)) { luke.leiter[k.userData.leiter] = k; } }
  for (const k of luke.leiter) { k.position.set(0, 0, 0); k.matrixAutoUpdate = true; g.add(k); }
}
const weich = v => { v = klemm(v, 0, 1); return v*v*(3 - 2*v); };
function lukeStellen(d) { const w = d.w*weich(d.ist/.55), a = weich((d.ist - .5)/.5); for (const k of d.ks) { k.rotation.x = w; k.updateMatrixWorld(true); } d.gruppe.rotation.x = w; d.leiter.forEach((k, i) => k.position.z = .04 + i*.84*a); d.gruppe.updateMatrixWorld(true); }
function spiegelBauen(os, raum) {
  const o = os[0]; o.geometry.computeBoundingBox(); const b = new THREE.Box3(); for (const q of os) { q.geometry.computeBoundingBox(); b.union(q.geometry.boundingBox.clone().applyMatrix4(q.matrixWorld)); }
  const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const nA = o.geometry.attributes.normal, n = new THREE.Vector3(nA.getX(0), nA.getY(0), nA.getZ(0)).transformDirection(o.matrixWorld), w = Math.abs(n.x) > .5 ? s.z : s.x;
  const r = new Reflector(new THREE.PlaneGeometry(w, s.y), { textureWidth:Math.round(640*Math.min(1.6, w/s.y > 1 ? 1.6 : 1)), textureHeight:640, color:0xb9bcbc, clipBias:-.003, multisample:4 });
  r.position.copy(c).addScaledVector(n, .002); r.lookAt(c.clone().add(n)); r.userData = { raum, art:'spiegel', mat:'spiegel' }; r.visible = false; szene.add(r); spiegel.push({ r, os, raum, n:n.clone() }); meshes.push(r);
}
// ---------- Spiegelungs-Sonden
const pm = new THREE.PMREMGenerator(renderer), wuerfel = new THREE.WebGLCubeRenderTarget(128, { type:THREE.HalfFloatType }), wk = new THREE.CubeCamera(.05, 120, wuerfel); let offen = [];
const lichtKey = () => [zustand.zeit, zustand.dusche, zustand.decke, ...Object.values(zustand.lampen)].join(), FEST = /^(tag,\w+,1|abend,\w+,0),1,1,1,1,1$/;
function sondeRendern(r) {
  const s = sonden[r]; if (!s) return; const key = lichtKey(), da = s.merk.get(key); if (da) { s.rt = da; for (const m of s.mats) m.envMap = da.texture; return; } const weg = [];
  for (const m of meshes) if (m.visible && (/^(dyn|mod|glas|spiegel|innen)$/.test(m.userData.art) || m.isReflector)) { m.visible = false; weg.push(m); }
  const vis = gruppenZeigen(null); wk.position.copy(s.pos); wk.update(renderer, szene); vis();
  for (const m of weg) m.visible = true;
  const rt = pm.fromCubemap(wuerfel.texture); s.merk.set(key, rt); if (s.merk.size > 3) for (const [k, q] of s.merk) if (k !== key && !FEST.test(k) || s.merk.size > 5) { s.merk.delete(k); q.dispose(); break; } s.rt = rt; for (const m of s.mats) { if (!m.envMap) m.needsUpdate = true; m.envMap = rt.texture; }
}
function gruppenZeigen() { const alt = meshes.map(m => m.userData.versteckt); for (const m of meshes) if (m.userData.versteckt) m.visible = true; return () => meshes.forEach((m, i) => { if (alt[i]) m.visible = false; }); }

// ---------- Licht
const GR = { wohnen:'wohnen', flur:'flur', flurO:'flur', arbeit:'neben', dach:'flur', wc:'neben', hwr:'neben', bad:'bad', eltern:'schlaf', kind:'schlaf', kind2:'schlaf' };
let zielExpo = 1, sofort = true;
function lichtSetzen(jetzt) {
  const t = zustand.zeit, L = zustand.lampen, k = t === 'tag' ? .32 : 1; himmelU.abend.value = t === 'tag' ? 0 : 1;
  U.uTag.value.setRGB(...(t === 'tag' ? [3.2,3.2,3.2] : t === 'abend' ? [.075,.055,.052] : [.004,.006,.012])); U.uTagI.value.copy(U.uTag.value); if (t === 'abend') U.uTagI.value.setRGB(.0006,.0007,.0012); if (t === 'nacht') himmelU.abend.value = .97;
  U.uWarm.value.setRGB(...(t === 'tag' ? [1.04,.95,.84] : [1.06,.92,.75])); U.uS.value.set(L.wohnen, L.flur, L.neben).multiplyScalar(k); U.uSog.value.set(L.bad, L.flur, L.schlaf).multiplyScalar(k); U.uL.value.copy(U.uS.value).multiplyScalar(zustand.decke); U.uLog.value.copy(U.uSog.value).multiplyScalar(zustand.decke); if (t !== 'tag') { U.uS.value.multiplyScalar(1.4); U.uSog.value.multiplyScalar(1.4); }
  himmel.material.uniforms.abend.value = t === 'tag' ? 0 : t === 'abend' ? 1 : .985;
  for (const m of lampenM) m.emissiveIntensity = L[GR[m.userData.lampe]] && (!m.userData.spot || zustand.decke) ? (t === 'tag' ? 2.2 : 3) * (m.userData.stoff ? .28 : 1) : 0;
  nachbarM.forEach((m, i) => { m.emissive.set(0xffb870); m.emissiveIntensity = t === 'tag' ? 0 : .35; });
  offen = Object.keys(sonden); if (jetzt) { while (offen.length) sondeRendern(offen.shift()); } else { const r = raumVon(pos.x, pos.y, pos.z); offen.sort((a, b) => (b === r) - (a === r)); const key = lichtKey(); if (offen.every(q => sonden[q].merk.has(key))) while (offen.length) sondeRendern(offen.shift()); }
}
function expo(r) {
  const s = licht[r], L = zustand.lampen, k = zustand.zeit === 'tag' ? .32 : 1; if (r === 'aussen' || !s) return zustand.zeit === 'tag' ? 1.0 : zustand.zeit === 'abend' ? 9 : 15;
  const lum = a => a[0]*.3 + a[1]*.6 + a[2]*.1, og = ['eltern','kind','kind2','bad','flurO','dach'].includes(r), g = og ? [L.bad, L.flur, L.schlaf] : [L.wohnen, L.flur, L.neben];
  const e = lum(s.tag)*U.uTagI.value.g + g.reduce((q, v, i) => q + v*(s.lampe[i]*zustand.decke + s.stimm[i]), 0)*k; return Math.min(zustand.zeit === 'tag' ? 9 : 15, 1.02 / Math.pow(e + .012, .82) * 1.6);
}
// ---------- Treppenlicht mit Bewegungsmelder (geht an, wenn man an der Treppe ist)
const nachtL = new THREE.PointLight(0xffc27a, 0, 3.4, 1.6); szene.add(nachtL); let nachtAn = 0;
function treppenlicht(dt) { const da = pos.y < 4.5 && pos.x < 3.6 && pos.x > -.1 && pos.z > 4.1 && pos.z < 6.7; nachtAn += ((da ? 1 : 0) - nachtAn)*(1 - Math.exp(-dt*(da ? 5 : 1.2))); if (pos.y < 1.5) nachtL.position.set(1.69, 1.05, 5.22); else nachtL.position.set(1.35, OG + .16, 5.62); nachtL.intensity = nachtAn*(zustand.zeit === 'tag' ? .25 : .45); for (const m of nachtM) m.emissiveIntensity = .15 + nachtAn*2.5; }
// ---------- Raum, Boden, Kollision
function raumVon(x, y, z) { const h = y + 1.2; if (y > 4.8 && x > -.2 && x < 7.2 && z > 1 && z < 9.2) return 'dach'; if (x < 2.3 && x > -.1 && z > 4.2 && z < 6.6 && y > .1) return y < 1.7 ? 'flur' : 'flurO'; for (const [k, r] of Object.entries(RAEUME)) if (h > r[2] - (k === 'flur' ? 0 : .6) && h < (k === 'flur' ? 3.6 : r[3] + .3)) for (const b of r[1]) if (x >= b[0]-.06 && x <= b[1]+.06 && z >= b[2]-.06 && z <= b[3]+.06) return k; return x > -.2 && x < 7.2 && z > -.2 && z < 10.5 ? letzterRaum : 'aussen'; }
let letzterRaum = 'flur';
function drin(P, x, z) { let c = false; for (let i = 0, j = P.length-1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1]) + P[i][0]) c = !c; return c; }
function boden(x, z, y) {
  if (y > 5.4) return x > DACH.x[0] + .1 && x < DACH.x[1] - .1 && dachHoehe(z) > 1.05 ? DACH.boden : -1; // unter der Schräge ist Schluss, wo man nicht mehr hocken kann
  let b = -1; const nimm = h => { if (h <= y + .45 && h > b) b = h; };
  const haus = x > -.1 && x < 7.2 && z > -.42 && z < 10.65; nimm(haus ? 0 : (z < 0 && z > -2.5 && x > .5 && x < 6 ? -.02 : -.14));
  if (haus && !(x < 2.205 && z > 4.27 && z < 6.595)) nimm(OG); else for (const [P, h] of stufen) if (drin(P, x, z)) nimm(h);
  return b;
}
const dachHoehe = z => Math.min(DACH.vorn + DACH.steigung*z, DACH.hinten - DACH.steigung*z) - DACH.balken - DACH.boden; // lichte Höhe unter den Sparren
const EXTRA = [[0,2.09,1.2,OG,6.595,6.66]];
function stoesst(x, z, y, rad = RAD, ohneTueren = false) {
  const u = y + .27, o = y + (geduckt ? 1.05 : 1.7);
  const t = b => { if (b[2] >= o || b[3] <= u) return false; const dx = x - Math.max(b[0], Math.min(x, b[1])), dz = z - Math.max(b[4], Math.min(z, b[5])); return dx*dx + dz*dz < rad*rad; };
  for (const b of kol) if (t(b)) return true; for (const b of EXTRA) if (t(b)) return true;
  if (!ohneTueren) for (const d of tueren) if (!d.ohne && d.auf < .5 && t(d.box)) return true; return false;
}
function gehe(dx, dz) {
  const n = Math.ceil(Math.hypot(dx, dz) / .06) || 1; dx /= n; dz /= n; const fest = menue.geist || stoesst(pos.x, pos.z, pos.y);
  for (let i = 0; i < n; i++) {
    const frei = (x, z) => { const h = boden(x, z, pos.y); return h > -1 && (fest || !stoesst(x, z, h)); };
    if (frei(pos.x+dx, pos.z+dz)) { pos.x += dx; pos.z += dz; } else if (frei(pos.x+dx, pos.z)) pos.x += dx; else if (frei(pos.x, pos.z+dz)) pos.z += dz; else break;
    pos.y = boden(pos.x, pos.z, pos.y);
  }
}
// ---------- Ducken
let geduckt = false;
function ducken(an) {
  if (geduckt && !an) { geduckt = false; if (!menue.geist && stoesst(pos.x, pos.z, pos.y)) { geduckt = true; return melde('Hier ist zu wenig Platz zum Aufstehen'); } }
  geduckt = an; $('bDucken').textContent = an ? 'Aufstehen' : 'Ducken'; $('bDucken').setAttribute('aria-pressed', an);
}
const augenhoehe = () => { const a = geduckt ? 1.0 : AUGE; return pos.y > 5.4 ? Math.min(a, Math.max(.9, dachHoehe(pos.z) - .12)) : a; }; // unter der Dachschräge zieht man den Kopf von selbst ein

// ---------- von allein gehen: Antippen, Rundgang und Dachluke nutzen denselben Weg
const wegHaus = { boden, eng:(x, z, y, r) => stoesst(x, z, y, r, true) };
let gang = null, gesperrt = false, blickZiel = null, uhr = 0, wecker = [];
const warten = s => new Promise(f => wecker.push([uhr + s, f]));
function gangEnde(ok) { const g = gang; gang = null; zielRing.visible = false; if (g) { if (g.tour) for (const d of g.tueren) d.auf = 0; g.fertig(ok); } }
function geheZu(p, wie = {}) { // liefert true, wenn man ankommt
  gangEnde(false); blickZiel = null; const weg = wegSuchen(wegHaus, pos, p); if (!weg) return Promise.resolve(false);
  return new Promise(fertig => { gang = { weg, i:1, tempo:wie.tempo || 1.9, tour:wie.tour, dreht:wie.dreht !== false, v:0, tueren:[], fertig }; if (wie.zeigen) { const e = weg.at(-1); zielRing.position.set(e.x, e.y + .02, e.z); zielRing.visible = true; } });
}
const winkel = a => Math.atan2(Math.sin(a), Math.cos(a));
function schauen(p, s = 1.1) { return new Promise(f => { const dx = p[0] - pos.x, dz = p[2] - pos.z; blickZiel = { gier:Math.atan2(-dx, -dz), nick:klemm(Math.atan2(p[1] - hoehe, Math.hypot(dx, dz)), -1.1, .9), bis:uhr + s, f }; }); }
function gangSchritt(dt) {
  if (blickZiel) { const k = 1 - Math.exp(-dt*4.5); pos.gier += winkel(blickZiel.gier - pos.gier)*k; pos.nick += (blickZiel.nick - pos.nick)*k; if (uhr >= blickZiel.bis) { const f = blickZiel.f; blickZiel = null; f(); } }
  if (!gang) return; const g = gang; let halt = false;
  for (const d of tueren) if (!d.ohne) { // geschlossene Türen auf dem Weg gehen auf, im Rundgang danach wieder zu
    const mx = (d.box[0] + d.box[1])/2, mz = (d.box[4] + d.box[5])/2, nah = Math.hypot(mx - pos.x, mz - pos.z); if (Math.abs(d.box[2] - pos.y) > 1 || nah > 1.7) continue;
    let quer = false, a = pos; for (let i = g.i; i < g.weg.length && !quer; i++) { const b = g.weg[i], l = Math.hypot(b.x - a.x, b.z - a.z); for (let t = 0; t <= l; t += .1) { const x = a.x + (b.x - a.x)*t/(l || 1), z = a.z + (b.z - a.z)*t/(l || 1); if (x > d.box[0] - .2 && x < d.box[1] + .2 && z > d.box[4] - .2 && z < d.box[5] + .2) { quer = true; break; } } a = b; }
    if (quer && d.auf < .5) { d.auf = 1; g.tueren.push(d); } if (quer && d.ist < .7 && nah < 1.15) halt = true;
  }
  if (g.tour) g.tueren = g.tueren.filter(d => { if (Math.hypot((d.box[0]+d.box[1])/2 - pos.x, (d.box[4]+d.box[5])/2 - pos.z) < 1.9 || d.ist < .95) return true; d.auf = 0; return false; });
  let rest = 0; for (let i = g.i, a = pos; i < g.weg.length; a = g.weg[i++]) rest += Math.hypot(g.weg[i].x - a.x, g.weg[i].z - a.z);
  g.v += ((halt ? 0 : Math.min(g.tempo, .35 + rest*2.2)) - g.v)*(1 - Math.exp(-dt*6)); let s = g.v*dt;
  while (s > 0 && g.i < g.weg.length) { const b = g.weg[g.i], dx = b.x - pos.x, dz = b.z - pos.z, l = Math.hypot(dx, dz); if (l <= s + .001) { pos.x = b.x; pos.z = b.z; s -= l; g.i++; } else { pos.x += dx/l*s; pos.z += dz/l*s; s = 0; } const y = boden(pos.x, pos.z, pos.y); if (y > -1) pos.y = y; }
  if (g.i >= g.weg.length) return gangEnde(true);
  if (g.dreht) { let voraus = .9, a = pos, q = g.weg[g.i]; for (let i = g.i; i < g.weg.length; i++) { q = g.weg[i]; const l = Math.hypot(q.x - a.x, q.z - a.z); if (l >= voraus) { q = { x:a.x + (q.x - a.x)*voraus/l, z:a.z + (q.z - a.z)*voraus/l }; break; } voraus -= l; a = q; }
    if (Math.hypot(q.x - pos.x, q.z - pos.z) > .25) { const k = 1 - Math.exp(-dt*3.2); pos.gier += winkel(Math.atan2(-(q.x - pos.x), -(q.z - pos.z)) - pos.gier)*k; pos.nick += (-.08 - pos.nick)*k; } }
}
// Luke auf und hoch, oder hinunter und Luke zu
let steigt = false;
async function steigen(hoch) {
  if (steigt || !luke) return; steigt = gesperrt = true; if (geduckt) { geduckt = false; ducken(false); }
  const [x, zO] = DACH.oben, zU = DACH.unten[1], unten = { x, y:OG, z:zU }, oben = { x, y:DACH.boden, z:zO }, s = hoch ? unten : oben;
  try {
    if (!await geheZu(s, { tempo:2.2 })) { pos.x = s.x; pos.y = s.y; pos.z = s.z; } pos.x = s.x; pos.z = s.z;
    if (hoch) { await schauen([x, 5.4, 5], .8); luke.auf = 1; await warten(luke.ist > .98 ? .1 : 2.5); }
    else { luke.auf = 1; await schauen([x, 7.2, 2], .9); }
    const bahn = [[zU, OG], [5.98, OG], [5.09, 5.55], [4.92, DACH.boden], [zO, DACH.boden]]; if (!hoch) bahn.reverse();
    const laenge = bahn.slice(1).map((b, i) => Math.hypot(b[0] - bahn[i][0], b[1] - bahn[i][1])), n0 = pos.nick;
    for (let i = 0; i < laenge.length; i++) for (let w = 0; w < laenge[i];) { await warten(0); w += schrittZeit*(laenge[i] > 1 ? .85 : .9); const t = Math.min(1, w/laenge[i]), a = bahn[i], b = bahn[i+1]; pos.z = a[0] + (b[0] - a[0])*t; pos.y = a[1] + (b[1] - a[1])*t; const k = 1 - Math.exp(-schrittZeit*3), ziel = hoch ? (pos.y > 4.9 ? -.05 : .35) : (pos.y > 4.4 ? -.55 : -.1); pos.gier += winkel(0 - pos.gier)*k; pos.nick += (ziel - pos.nick)*k; }
    pos.y = hoch ? DACH.boden : OG; if (!hoch) luke.auf = 0;
  } finally { steigt = gesperrt = false; }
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
  strahl.setFromCamera(new THREE.Vector2(nx, ny), kamera); strahl.far = 40; const l = strahl.intersectObjects(meshes.filter(m => (m.visible || m.userData.versteckt === false) && !(m.userData.art === 'spiegel' && !m.isReflector)), false);
  return l.find(h => h.object.userData.mat !== 'glas' || h.object.userData.art === 'dyn') || null;
}
const lukeVon = h => luke && !steigt && h && (h.object.userData.wurzel?.name === 'dgM__dach__luke' && h.distance < 4 || pos.y > 5.4 && h.point.y < 6.1 && h.point.x > DACH.luke[0] - .1 && h.point.x < DACH.luke[1] + .1 && h.point.z > DACH.luke[2] - .1 && h.point.z < DACH.luke[3] + .1 && Math.hypot(h.point.x - pos.x, h.point.z - pos.z) < 4) ? luke : null; // von oben zählt das ganze Loch
const tuerVon = h => lukeVon(h) ? luke : h && h.distance < 3.6 ? h.object.userData.teil || (h.object.userData.art === 'dyn' ? tueren.find(t => t.k === h.object.userData.wurzel) : null) : null;
const schalterVon = h => h && h.distance < 4 && h.object.userData.mat === 'schalter' ? schalter.map(s => [s, (s[0]-h.point.x)**2 + (s[1]-h.point.y)**2 + (s[2]-h.point.z)**2]).sort((a, b) => a[1]-b[1])[0][0] : null;
function umschalten() { const an = zustand.zeit === 'tag'; zustand.zeit = an ? 'abend' : 'tag'; zustand.decke = an ? 0 : 1; for (const k in zustand.lampen) zustand.lampen[k] = 1; lichtSetzen(); bedienung(); merken(); } // jeder Lichtschalter: Tag <-> Abend, abends alle Lampen außer den Deckenstrahlern
const betaetigen = t => { if (t.luke) steigen(pos.y < 5); else t.auf = t.auf ? 0 : 1; };
const zielText = z => z.luke ? (pos.y > 5 ? 'Hinuntersteigen' : 'Auf den Dachboden') : z.sw ? (zustand.zeit === 'tag' ? 'Licht an, es wird Abend' : 'Licht aus, es wird Tag') : `${z.name} ${/brett/.test(z.name) ? (z.auf ? 'zurückrollen' : 'herausrollen') : z.auf ? 'schließen' : 'öffnen'}`;
function tipp(x, y) { const n = pins.map(p => ({ p, v:p.sprite.position.clone().project(kamera) })).filter(q => q.v.z < 1 && p_nah(q.p) && Math.hypot((q.v.x+1)/2*innerWidth-x, (1-q.v.y)/2*innerHeight-y) < 26)[0]; if (n && notizModus) return schreiben(n.p.n);
  const tr = treffer(x/innerWidth*2-1, 1-y/innerHeight*2), sw = schalterVon(tr); if (sw && !notizModus) return umschalten(sw); if (gesperrt) return; const t = tuerVon(tr); if (t && !notizModus) return betaetigen(t);
  if (menue.tippen && !notizModus && tr) hinTippen(tr); }
async function hinTippen(tr) { // Boden: genau dorthin. Wand oder Möbel: davor
  if (tour.laeuft) return; const p = tr.point, n = tr.face ? tr.face.normal.clone().transformDirection(tr.object.matrixWorld) : new THREE.Vector3(0, 1, 0); if (n.dot(strahl.ray.direction) > 0) n.negate(); const flach = n.y > .6, x = p.x + (flach ? 0 : n.x*.35), z = p.z + (flach ? 0 : n.z*.35);
  let y = boden(x, z, Math.max(p.y, pos.y > 5.4 ? 5.9 : -9)); if (y <= -1) y = pos.y; if (!await geheZu({ x, y, z }, { zeigen:true }) && !gang) melde('Dorthin finde ich keinen Weg'); }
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
const lokal = { lies() { try { return JSON.parse(localStorage.getItem('haus-notizen') || '[]'); } catch { return []; } }, schreib() { try { localStorage.setItem('haus-notizen', JSON.stringify(notizen)); } catch {} } };
function melde(s) { const m = $('meldung'); m.textContent = s; m.hidden = false; clearTimeout(melde.t); melde.t = setTimeout(() => m.hidden = true, 3200); }
function pinBild(nr) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(48,48,46,0,7); g.fill(); g.fillStyle = '#c4623f'; g.beginPath(); g.arc(48,48,39,0,7); g.fill(); g.fillStyle = '#fff'; g.font = '700 46px Figtree,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nr, 48, 51); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function notizenZeichnen() {
  for (const p of pins) { szene.remove(p.sprite); p.sprite.material.map.dispose(); p.sprite.material.dispose(); } pins = [];
  notizen.sort((a, b) => a.zeit - b.zeit); const ul = $('liste'); ul.textContent = ''; $('fertig').textContent = '';
  const zu = notizen.filter(n => n.erledigt), neu = notizen.filter(n => !n.erledigt); $('fertigbox').hidden = !zu.length; $('fertigkopf').textContent = `Erledigt (${zu.length})`;
  for (const n of zu) { const li = document.createElement('li'); li.textContent = `${n.raum}: ${n.text}`; if (n.antwort) { const s = document.createElement('small'); s.textContent = n.antwort; li.append(s); } $('fertig').append(li); }
  neu.forEach((n, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:pinBild(i+1), toneMapped:false, depthTest:true, transparent:true })); s.position.set(...n.punkt).addScaledVector(new THREE.Vector3(...n.normale), .05); s.scale.setScalar(.13); s.renderOrder = 19; szene.add(s); pins.push({ sprite:s, n });
    const li = document.createElement('li'), nr = document.createElement('b'), mi = document.createElement('div'), p = document.createElement('p'), kl = document.createElement('small'), kn = document.createElement('div'); nr.textContent = i+1; p.textContent = n.text; kl.textContent = `${n.raum}, ${n.flaeche}`; mi.append(p, kl);
    const mach = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; kn.append(b); }; mach('Hin', () => { hin(n); blattZu(); }); mach('Ändern', () => schreiben(n)); li.append(nr, mi, kn); ul.append(li);
  });
  $('leer').hidden = neu.length > 0; $('kopieren').hidden = !neu.length; $('notizTitel').textContent = neu.length ? `Notizen (${neu.length})` : 'Notizen';
}
function hin(n) { [pos.x, pos.y, pos.z] = n.stand; pos.gier = n.blick[0]; pos.nick = n.blick[1]; sofort = true; }
function schreiben(n, h) {
  inArbeit = n ? { ...n } : { id:'n' + Date.now().toString(36) + Math.random().toString(36).slice(2,6), zeit:Date.now(), text:'', raum:h.object.userData.raum === 'aussen' ? 'Draußen' : (RAEUME[raumVon(h.point.x + h.n.x*.2, h.point.y + h.n.y*.2 - 1.2 + (h.n.y > .5 ? 1 : 0), h.point.z + h.n.z*.2)] || RAEUME[h.object.userData.raum] || ['Draußen'])[0], flaeche:(tuerVon(h) || {}).name || NAMEN[h.object.userData.mat] || (h.object.userData.art === 'mod' ? 'Dekoration' : 'Gegenstand'), material:h.object.userData.mat || h.object.userData.art, punkt:h.point.toArray().map(v => +v.toFixed(3)), normale:h.n.toArray().map(v => +v.toFixed(3)), stand:[pos.x,pos.y,pos.z].map(v => +v.toFixed(3)), blick:[+pos.gier.toFixed(3), +pos.nick.toFixed(3)], ansicht:{ zeit:zustand.zeit, dusche:zustand.dusche } };
  $('sTitel').textContent = n ? 'Notiz ändern' : 'Neue Notiz'; $('wo').textContent = `${inArbeit.raum}, ${inArbeit.flaeche}`; $('notiztext').value = entwurf && !n ? entwurf : inArbeit.text; loeschen.hidden = !n; blatt('schreiben'); $('notiztext').focus();
}
let entwurf = ''; $('notiztext').addEventListener('input', e => { entwurf = e.target.value; });
const loeschen = document.createElement('button'); loeschen.textContent = 'Löschen'; $('sichern').after(loeschen);
loeschen.onclick = async () => { const id = inArbeit.id; notizen = notizen.filter(n => n.id !== id); entwurf = ''; lokal.schreib(); notizenZeichnen(); blattZu(); try { if (db) await db.doc('notizen/' + id).delete(); melde('Notiz gelöscht'); } catch { melde('Löschen ging nicht, bitte noch einmal versuchen'); } };
$('sichern').onclick = async () => {
  const t = $('notiztext').value.trim(); if (!t) return melde('Schreib kurz, was anders werden soll'); const n = { ...inArbeit, text:t }; notizen = notizen.filter(q => q.id !== n.id).concat(n); entwurf = ''; lokal.schreib(); notizenZeichnen(); blattZu();
  if (!db) return melde('Notiz auf diesem Gerät gesichert'); try { await db.doc('notizen/' + n.id).set(n); melde('Notiz gesichert'); } catch { melde('Nur auf diesem Gerät gesichert, bitte am Ende kopieren'); }
};
const offeneN = () => notizen.filter(n => !n.erledigt), alsText = () => `Notizen zum Hausrundgang (${offeneN().length})\n\n` + offeneN().map((n, i) => `${i+1}. ${n.raum}, ${n.flaeche}\n${n.text}\n[Punkt x ${n.punkt[0]} h ${n.punkt[1]} z ${n.punkt[2]}, Material ${n.material}, Standort ${n.stand.join(' ')}, Blick ${n.blick.join(' ')}]`).join('\n\n');
$('kopieren').onclick = async () => { const t = alsText(), f = $('export'); f.value = t; try { await navigator.clipboard.writeText(t); melde('Alle Notizen kopiert'); } catch { f.hidden = false; f.focus(); f.select(); melde('Text markiert, bitte kopieren'); } };
(async () => {
  notizen = lokal.lies(); notizenZeichnen(); try { db = await window.claude?.use?.('db') || null; } catch {} if (!db) return;
  let erst = true; db.collection('notizen').onSnapshot(s => { if (s.metadata?.fromCache && !s.docs.length) return; const da = s.docs.map(d => ({ ...d.data(), id:d.id })).filter(n => Array.isArray(n.punkt) && Array.isArray(n.normale) && Array.isArray(n.stand) && Array.isArray(n.blick)); if (erst) { erst = false; for (const n of notizen) if (!da.some(q => q.id === n.id) && !n.fern) db.doc('notizen/' + n.id).set(n).catch(() => {}), da.push(n); } notizen = da.map(n => ({ ...n, fern:true })); lokal.schreib(); notizenZeichnen(); }, () => {});
})();
// ---------- Bedienoberflaeche
const blaetter = ['plan','licht','schreiben','sammlung','menue'];
function blatt(n) { for (const b of blaetter) $(b).hidden = b !== n; $('schleier').hidden = n !== 'menue'; $('bMenue').setAttribute('aria-expanded', n === 'menue'); blattOffen = true; if (n === 'plan') planZeichnen(); L.x = L.y = R.x = R.y = 0; }
function blattZu() { for (const b of blaetter) $(b).hidden = true; $('schleier').hidden = true; $('bMenue').setAttribute('aria-expanded', false); blattOffen = false; document.activeElement?.blur?.(); }
document.querySelectorAll('[data-zu]').forEach(b => b.onclick = () => { entwurf = ''; blattZu(); });
$('raum').onclick = () => $('plan').hidden ? blatt('plan') : blattZu(); $('bLicht').onclick = () => $('licht').hidden ? blatt('licht') : blattZu();
// ---------- Menü links
$('bMenue').onclick = () => $('menue').hidden ? blatt('menue') : blattZu(); $('schleier').onclick = blattZu;
function menueAnwenden() {
  document.querySelectorAll('#menue [data-schalter]').forEach(b => b.setAttribute('aria-checked', !!menue[b.dataset.schalter]));
  $('sr').hidden = !menue.kopfStick; if (!menue.kopfStick) R.x = R.y = 0; $('bDucken').hidden = !menue.ducken; document.body.classList.toggle('kopfstick', !!menue.kopfStick); if (!menue.ducken && geduckt) ducken(false);
}
$('menue').addEventListener('click', e => { const b = e.target.closest('[data-schalter]'); if (!b) return; const k = b.dataset.schalter; menue[k] = menue[k] ? 0 : 1; if (k === 'tippen' && !menue[k] && gang && !gang.tour && !steigt) gangEnde(false); menueAnwenden(); try { localStorage.setItem('haus-menue', JSON.stringify(menue)); } catch {} });
try { const a = JSON.parse(localStorage.getItem('haus-menue')); for (const k in menue) if (a && k in a) menue[k] = a[k] ? 1 : 0; } catch {}
$('bDucken').onclick = () => ducken(!geduckt);
// ---------- Geführter Rundgang
const teileVon = l => l.flatMap(q => typeof q === 'number' ? [teile[q]] : q === 'Kommode' ? tueren.filter(t => t.raum === 'eltern' && t.weg && t.basis.x < .6) : tueren.filter(t => t.name === q)).filter(Boolean);
const tour = tourBauen({
  geheZu:p => geheZu(p, { tempo:1.5, tour:true }), schauen, warten, teileVon, steigen, abbrechen:() => { if (gang?.tour) gangEnde(false); }, oben:() => pos.y > 5, unterbrochen:() => tour.pause || tourHalt,
  mitte:l => { const b = new THREE.Box3(); for (const t of l) for (const k of t.ks || [t.k]) b.expandByObject(k); return b.getCenter(new THREE.Vector3()).toArray(); },
  async anfang() { modus(false); blattZu(); if (pos.y > 5) await steigen(false); nach('strasse'); pos.x = 2.95; pos.z = 13.2; pos.gier = 0; await warten(.8); },
  melden() { $('tour').hidden = false; tourKnopf(); },
  ende(fertig) { $('tour').hidden = true; document.body.classList.remove('tour'); if (gang?.tour) gangEnde(false); melde(fertig ? 'Das war der Rundgang. Schau dich gern weiter um' : 'Rundgang beendet'); },
});
let tourHalt = false; const tourKnopf = () => { $('tourPause').setAttribute('aria-pressed', tour.pause); $('tourPause').setAttribute('aria-label', tour.pause ? 'Rundgang fortsetzen' : 'Pause'); };
const tourAnhalten = an => { if (!tour.laeuft || steigt) return; tourHalt = an; tour.anhalten(an); if (an && gang?.tour) gangEnde(false); tourKnopf(); };
$('bTour').onclick = () => { if (steigt) return; document.body.classList.add('tour'); tour.start(); };
$('tourPause').onclick = () => tourAnhalten(!tour.pause); $('tourWeiter').onclick = () => { tourHalt = false; tour.weiter(); tourKnopf(); }; $('tourEnde').onclick = () => tour.stopp();
function modus(an) { notizModus = an; document.body.classList.toggle('notiz', an); $('bNotiz').setAttribute('aria-pressed', an); $('notizStand').textContent = an ? 'Notizmodus ist an, hier geht es zur Liste' : 'Stelle im Haus markieren und aufschreiben'; zielZeit = 0; }
$('bNotiz').onclick = () => { if (!notizModus) { if (tour.laeuft) tour.stopp(); blattZu(); modus(true); melde('Schau auf eine Stelle und tippe „Notiz hier“'); } else $('sammlung').hidden ? blatt('sammlung') : blattZu(); };
$('beenden').onclick = () => { modus(false); blattZu(); };
function planZeichnen() {
  const da = raumVon(pos.x, pos.y, pos.z); $('plaene').innerHTML = [['Erdgeschoss', ['wohnen','flur','arbeit','wc','hwr']], ['Obergeschoss', ['eltern','kind2','flurO','kind','bad']]].map(([t, rs], e) => {
    const ich = da !== 'aussen' && (pos.y > 1.6) === !!e, w = -pos.gier*180/Math.PI;
    return `<figure><figcaption>${t}</figcaption><svg viewBox="-.1 -.1 7.04 10.46">${rs.map(r => { const b = RAEUME[r][1], g = b[0], T = { wohnen:['Küche, Essen',3.4,1.9,'Wohnen',5.35,5.6], flur:['Flur',2.95,7.3], arbeit:['Arbeiten',5.33,8.7], wc:['WC',1.05,9.8], hwr:['HWR',1.05,7.4], eltern:['Schlafen',1.86,2.2], kind2:['Kind 2',5.33,2.8], kind:['Kind 1',5.33,8], bad:['Bad',1.86,8.6], flurO:['Flur',2.95,5.55] }[r]; return `<g tabindex="0" role="button" aria-label="${RAEUME[r][0]}" data-ort="${r}" class="${r === da ? 'da' : ''}">${b.map(q => `<rect x="${q[0]}" y="${q[2]}" width="${q[1]-q[0]}" height="${q[3]-q[2]}"/>`).join('')}<text x="${T[1]}" y="${T[2]}">${T[0]}</text>${T[3] ? `<text x="${T[4]}" y="${T[5]}">${T[3]}</text>` : ''}</g>`; }).join('')}${ich ? `<g transform="translate(${pos.x} ${pos.z}) rotate(${w})" pointer-events="none"><path d="M0-.42.27.26 0 .1-.27.26z" fill="#fff"/></g>` : ''}</svg></figure>`; }).join('');
}
function nach(o) { const p = DRAUSSEN[o] || RAEUME[o]?.[4]; if (!p || steigt) return; gangEnde(false); if (luke) { luke.auf = luke.ist = o === 'dach' ? 1 : 0; stelle(luke); } pos.x = p[0]; pos.z = p[1]; pos.y = DRAUSSEN[o] ? -.14 : RAEUME[o][2]; pos.gier = p[2]*Math.PI/180; pos.nick = -.05; letzterRaum = DRAUSSEN[o] ? 'aussen' : null; bild.n = 0; sofort = true; blattZu(); }
$('plan').addEventListener('click', e => { const g = e.target.closest('[data-ort]'); if (g) { if (tour.laeuft) tour.stopp(); nach(g.dataset.ort); } }); $('plan').addEventListener('keydown', e => { if (e.key === 'Enter') { const g = e.target.closest('g[data-ort]'); if (g) nach(g.dataset.ort); } });
function knoepfe(id, liste, an, f) { const d = $(id); d.innerHTML = liste.map(([k, t]) => `<button id="${id}-${k}" data-k="${k}">${t}</button>`).join(''); const z = () => d.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!an(b.dataset.k))); d.onclick = e => { const b = e.target.closest('button'); if (b) { f(b.dataset.k); z(); merken(); } }; z(); }
function tauschen() {
  for (const m of austausch.duschwand) { const r = zustand.dusche === 'relief'; m.map = r ? reliefT[0] : m.userData.alt[0]; m.normalMap = r ? reliefT[1] : m.userData.alt[1]; m.roughness = r ? .3 : .42; }
}
function merken() { try { localStorage.setItem('haus-ansicht', JSON.stringify(zustand)); } catch {} }
function bedienung() {
  knoepfe('gZeit', [['tag','Tag'],['abend','Abend'],['nacht','Nacht']], k => zustand.zeit === k, k => { zustand.zeit = k; zustand.decke = k === 'tag' ? 1 : 0; lichtSetzen(); bedienung(); });
  knoepfe('gLampen', [['decke','Deckenstrahler'],['wohnen','Küche und Wohnen'],['flur','Flure und Treppe'],['neben','Arbeiten, HWR, WC'],['bad','Bad'],['schlaf','Schlafzimmer']], k => k === 'decke' ? zustand.decke : zustand.lampen[k], k => { if (k === 'decke') zustand.decke = zustand.decke ? 0 : 1; else zustand.lampen[k] = zustand.lampen[k] ? 0 : 1; lichtSetzen(); });
  knoepfe('gDusche', [['dunkel','Dunkel'],['relief','Weiß mit Relief']], k => zustand.dusche === k, k => { zustand.dusche = k; tauschen(); lichtSetzen(); });
}
const stelle = d => { if (d.luke) return lukeStellen(d); for (const k of d.ks || [d.k]) { if (d.weg) k.position.set(d.basis.x + d.weg[0]*d.ist, d.basis.y + d.weg[1]*d.ist, d.basis.z + d.weg[2]*d.ist); else k.rotation[d.achse] = d.w*d.ist; if (d.moebel) k.updateMatrixWorld(true); } if (d.moebel) { const v = d.ist > .004; for (const o of d.in) o.visible = v; innenZeigen(d.raum); } };
function innenZeigen(r) { const v = tueren.some(t => t.moebel && t.raum === r && (t.ist > .004 || t.auf)); for (const o of innen[r] || []) o.visible = v; }
// Ein echter Spiegel zur Zeit: der naechste vor der Kamera, auch wenn man im Nachbarraum steht
const vS = new THREE.Vector3(), fr = new THREE.Frustum(), pmx = new THREE.Matrix4();
function spiegelWahl() {
  kamera.updateMatrixWorld(); const auge = inVr() ? vr.kopf : kamera.position; pmx.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse); fr.setFromProjectionMatrix(pmx); let best = null, bd = inVr() ? (vr.sparen ? 0 : 4) : 9;
  for (const s of spiegel) { vS.subVectors(auge, s.r.position); const d = vS.length(); s.vorn = vS.dot(s.n) > .02 && Math.abs(vS.y) < 2 && fr.intersectsObject(s.r) && !s.os.some(o => o.userData.teil && o.userData.teil.ist > .01); if (s.vorn && d < bd) { bd = d; best = s; } }
  for (const s of spiegel) { const e = s === best; s.r.visible = e; for (const o of s.os) o.visible = !e; }
}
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
    const v = (letzterRaum === 'aussen' ? 3.4 : 2.1)*(geduckt ? .55 : 1), g = 1 - Math.exp(-dt*11); vL[0] += (vx*v - vL[0])*g; vL[1] += (vz*v - vL[1])*g;
    const s = Math.sin(pos.gier), c = Math.cos(pos.gier); if (Math.hypot(...vL) > .02) gehe((vL[0]*c + vL[1]*s)*dt, (-vL[0]*s + vL[1]*c)*dt);
    const q = a => a*Math.abs(a); pos.gier -= (q(tot(R.x) + rx) *2.6 + q(dreh)*2.1 + ((tasten.ArrowRight||0) - (tasten.ArrowLeft||0))*1.8)*dt; pos.nick = klemm(pos.nick - q(tot(R.y) + ry)*1.8*dt, -1.35, 1.35);
  }
  if (xrAn) hoehe = pos.y + AUGE; else if (sofort) hoehe = pos.y + augenhoehe(); else hoehe += (pos.y + augenhoehe() - hoehe)*(1 - Math.exp(-dt*(steigt ? 16 : 12)));
  if (!xrAn) { const f = zielFov(); if (Math.abs(kamera.fov - f) > .05) { kamera.fov += (f - kamera.fov)*(1 - Math.exp(-dt*4)); kamera.updateProjectionMatrix(); }
    kamera.position.set(pos.x, hoehe, pos.z); kamera.rotation.set(pos.nick, pos.gier, 0); } himmel.position.copy(xrAn ? vr.kopf : kamera.position);
  const r = raumVon(pos.x, pos.y, pos.z); if (r !== letzterRaum || !bild.n) { letzterRaum = r; bild.n = 1; $('raumname').textContent = r === 'aussen' ? (pos.z < 0 ? 'Garten' : 'Vor dem Haus') : RAEUME[r][0]; }
  zielExpo = expo(r); renderer.toneMappingExposure = sofort ? zielExpo : renderer.toneMappingExposure * Math.pow(zielExpo/renderer.toneMappingExposure, 1 - Math.exp(-dt*3)); sofort = false;
  for (const d of tueren) if (Math.abs(d.auf - d.ist) > .001) { if (d.luke) d.ist = d.ist + klemm(d.auf - d.ist, -dt/2.3, dt/2.3); else d.ist += (d.auf - d.ist)*(1 - Math.exp(-dt*6)); stelle(d); }
  spiegelWahl(); for (const p of pins) p.sprite.visible = notizModus && p_nah(p);
  treppenlicht(dt); if (offen.length) sondeRendern(offen.shift()); if (xrAn) { ring.visible = false; if (sicht) sichtSetzen(r); } else zielen(t); renderer.render(szene, kamera);
  if (xrAn) { if (roh < 200) { langsam = langsam*.97 + roh*.03; if (langsam > 19 && ++gut > 120) vr.sparen = true; } return; }
  if (roh < 200) { langsam = langsam*.96 + roh*.04; if (langsam > 27 && dpr > 1 && ++gut > 50) { dpr = Math.max(1, dpr - .25); renderer.setPixelRatio(dpr); groesse(); gut = 0; langsam = 16; } }
}
// ---------- VR (Einzelheiten in xr.js)
let sicht = null, sichtRaum = ''; // je Raum: was man von dort überhaupt sehen kann, spart in der Brille die Hälfte der Arbeit
function sichtSetzen(r) { if (r === sichtRaum) return; sichtRaum = r; const s = r && sicht[r]; for (const m of meshes) m.layers.set(!s || m.userData.nr === undefined || s.has(m.userData.nr) ? 0 : 5); }
const bedienbar = () => bedienbar.l ||= meshes.filter(m => m.userData.mat === 'schalter' || m.userData.wurzel?.name === 'dgM__dach__luke' || (m.userData.teil && m.userData.art !== 'innen') || (m.userData.art === 'dyn' && tueren.some(t => t.k === m.userData.wurzel)));
async function vrLuke() { if (steigt) return; steigt = true; const hoch = pos.y < 5, w = s => new Promise(f => setTimeout(f, s)); if (hoch) { luke.auf = 1; await w(2500); vr.versetzen(DACH.oben[0], DACH.boden, DACH.oben[1]); } else { vr.versetzen(DACH.unten[0], OG, DACH.unten[1]); await w(300); luke.auf = 0; } steigt = false; } // in der Brille mit kurzer Blende statt Kamerafahrt
async function vrVorbereiten() {
  if (!await vrMoeglich()) return; const k = JSON.stringify(zustand);
  for (const zeit of ['abend', 'tag']) { zustand.zeit = zeit; zustand.decke = zeit === 'tag' ? 1 : 0; for (const l in zustand.lampen) zustand.lampen[l] = 1; lichtSetzen(true); } Object.assign(zustand, JSON.parse(k)); lichtSetzen(true); // beide Lichtstimmungen vorab, damit der Schalter in der Brille nicht ruckelt
  vr = vrBauen({ szene, renderer, kamera, rig, pos, tueren, OG, boden, stoesst, stelle, kol:() => kol, bedienbar, zielVon:t => { const s = schalterVon(t); return s ? { sw:s } : tuerVon(t); }, text:zielText, tun:z => { if (z.sw) umschalten(); else if (z.luke) vrLuke(); else z.auf = z.auf ? 0 : 1; }, DECKE:5.66, sonde:() => sonden[letzterRaum]?.rt?.texture, ende:() => { sichtSetzen(''); sofort = true; langsam = gut = 0; groesse(); } });
  try { sicht = Object.fromEntries(Object.entries(await (await fetch('sicht.json')).json()).map(([r, l]) => [r, new Set(l)])); } catch {}
  $('vrHilfe').hidden = false; for (const b of [$('losVr'), $('bVr')]) { b.hidden = false; b.onclick = async () => { try { if (!inVr()) blattZu(); if (tour.laeuft) tour.stopp(); gangEnde(false); ducken(false); modus(false); langsam = gut = 0; await vr.starten(); los(); } catch (e) { console.warn(e); melde(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'Der Browser hat VR hier nicht erlaubt' : 'VR ließ sich nicht starten'); } }; }
}
// ---------- Start
addEventListener('error', e => { if ($('start') && !$('start').classList.contains('weg')) $('los').textContent = 'Fehler beim Laden, bitte neu öffnen'; });
try { const a = JSON.parse(localStorage.getItem('haus-ansicht')); if (a?.lampen) { Object.assign(zustand.lampen, a.lampen); for (const k of ['zeit','dusche']) if (a[k]) zustand[k] = a[k]; zustand.decke = a.decke ?? (zustand.zeit === 'tag' ? 1 : 0); } } catch {}
function los() { $('start').classList.add('weg'); $('hud').hidden = false; $('ziel').hidden = false; leinwand.focus({ preventScroll:true }); setTimeout(() => $('start').hidden = true, 700); }
laden().then(() => {
  tauschen(); tueren.forEach(stelle); menueAnwenden(); bedienung(); lichtSetzen(true); vrVorbereiten(); renderer.setAnimationLoop(bild);
  $('los').disabled = false; $('los').textContent = 'Haus betreten'; $('los').onclick = los;
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ pos:{ ...pos }, notizModus, entwurf, laeuft:$('start').classList.contains('weg') })); hot?.ready?.(d => { if (d?.pos) { Object.assign(pos, d.pos); entwurf = d.entwurf || ''; sofort = true; if (d.laeuft) los(); if (d.notizModus) modus(true); } });
}).catch(e => { console.error(e); $('los').textContent = 'Laden ging nicht. Bitte Seite neu öffnen'; });
window.__haus = { get schalter() { return schalter; }, THREE, szene, kamera, rig, meshes, get vr() { return vr; }, get sicht() { return sicht; }, sichtSetzen, pos, zustand, nach, lichtSetzen, tauschen, modus, tueren, stelle, expo, gehe, geheZu, steigen, tour, menue, menueAnwenden, ducken, DACH, get luke() { return luke; }, get gang() { return gang; }, get steigt() { return steigt; }, renderer, sonden, boden, stoesst, raumVon, bereit:() => !$('los').disabled, los, notizen:() => notizen };
