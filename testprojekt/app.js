// Küchenplanung, gleiche Technik wie der Hausrundgang: three.js, vorberechnetes Licht (Lightmaps) plus Spiegelungs-Sonden je Raum
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { vrBauen, vrMoeglich } from './xr.js';
const $ = i => document.getElementById(i);
const OG = 9, HOEHE = 2.5, AUGE = 1.66, RAD = .21, B = 2.865; // x 0 = Wand hinter der Insel, x 2,865 = Schrankwand, z 0 = Fensterwand
const RAEUME = { kueche: ['Küche', [[0,B,-.19,3.335]], 0, HOEHE, [1.95,3.15,14]], wohnen: ['Wohnbereich', [[0,B,3.335,7.4],[-1.75,B+1.75,3.1,4.5]], 0, HOEHE, [1.75,6.3,6]] };
const ORTE = { ueberblick:['Überblick',1.62,4.55,2,-.16,1.62,4.55], spuele:['Spüle',1.72,1.45,-4,-.5,1.72,.22], herd:['Kochfeld',.72,1.42,176,-.55,.66,2.2], schrank:['Schränke',1.62,1.62,-90,-.1,2.52,1.1], tresen:['Insel',.75,4.35,4,-.4,.66,2.76], ofen:['Backofen',1.62,2.75,-90,-.18,2.52,2.7] }; // Name, Standort x z, Blick, Neigung, Punkt im Grundriss
const SONDE = { kueche:[1.8,1.45,1.35], wohnen:[1.45,1.4,4.6] };
const NAMEN = { putz:'Wand', decke:'Decke', dielen:'Dielenboden', stein80:'Fliese 80 × 80', badfliese:'Badfliese', duschwand:'Wand an Dusche und WC', front:'Front', platte:'Arbeitsplatte', naturstein:'Steinboden', parkett:'Parkett', spuele:'Spüle', messing:'Muschelgriff', eiche:'Holzfläche', nuss:'Waschtisch-Holz', marmor:'Küchenrückwand', keramik:'Sanitärkeramik', klinker:'Klinker', dach:'Dach', glas:'Glas', spiegel:'Spiegel', weiss:'Weiße Fläche', polster:'Polster', teppich:'Teppich', schwarz:'Schwarzes Teil', schwarzglas:'Glasfläche schwarz', pflaster:'Pflaster', terrasse:'Terrasse', rasen:'Rasen', leiste:'Sockelleiste', chrom:'Armatur', griff:'Griff', licht:'Lampe', spot:'Deckenstrahler', sofa:'Ecksofa', berry:'Zierkissen', schalter:'Lichtschalter', dose:'Steckdose', kerneiche:'Wohnwand Runa', runa:'Lowboard Runa', rinde:'Rinde in der Wohnwand', lampenstoff:'Stehlampe', nachtlicht:'Treppenlicht', blatt:'Hängepflanze', stahl:'Edelstahl', rollschicht:'Rollschicht', sichtschutz:'Zaun', zaun:'Zaun', pv:'Solarmodul', anthrazit:'Rahmen anthrazit', hecke:'Hecke', innen:'Schrankinneres', innen_d:'Backofen innen', metallgitter:'Metall', bett:'Bettwäsche', screen:'Bildschirm' };
const zustand = { zeit:'tag', unterbau:1, decke:1, front:'kaschmir', platte:'eiche', griff:'messing' };
const pos = { x:1.62, y:0, z:4.55, gier:.035, nick:-.16 };

// ---------- Renderer
{ const c = THREE.ShaderChunk.tonemapping_pars_fragment, s = 'color = agxDefaultContrastApprox( color );'; // etwas mehr Kontrast und Farbe als AgX pur
  THREE.ShaderChunk.tonemapping_pars_fragment = c.replace(s, s + ' color = pow( color, vec3( 1.28 ) ); color = mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, 1.22 );'); }
const leinwand = $('c'), handy = matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas:leinwand, antialias:true, powerPreference:'high-performance' });
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1;
let dpr = Math.min(devicePixelRatio || 1, handy ? 2 : 1.75); renderer.setPixelRatio(dpr);
const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(68, 1, .04, 140); kamera.rotation.order = 'YXZ';
const rig = new THREE.Group(); rig.add(kamera); szene.add(rig); let vr = null; const inVr = () => renderer.xr.isPresenting; // am Bildschirm steht das Rig auf null
function groesse() { if (renderer.xr.isPresenting) return; const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); kamera.aspect = w/h; kamera.fov = w < h ? 78 : 64; kamera.updateProjectionMatrix(); }
addEventListener('resize', groesse); groesse();

// ---------- gemeinsame Shaderwerte
const U = { uTag:{ value:new THREE.Color(1,1,1) }, uTagI:{ value:new THREE.Color(1,1,1) }, // uTagI = Tageslicht innen, abends schwächer, damit keine Sonnenflecken bleiben
  uL:{ value:new THREE.Vector3() }, uLog:{ value:new THREE.Vector3() }, uS:{ value:new THREE.Vector3() }, uSog:{ value:new THREE.Vector3() }, uWarm:{ value:new THREE.Color(1.08,.90,.70) } };
const sonden = {}, meshes = [], dynamisch = [], tueren = [], mats = new Map(), faerben = { front:[], fuge:[], platte:[], messing:[] };
function sondenWerte(r) {
  if (sonden[r]) return sonden[r];
  const p = SONDE[r], b = RAEUME[r]; let mn, mx;
  if (b) { const q = b[1]; mn = new THREE.Vector3(Math.min(...q.map(a=>a[0])), b[2], Math.min(...q.map(a=>a[2]))); mx = new THREE.Vector3(Math.max(...q.map(a=>a[1])), b[3], Math.max(...q.map(a=>a[3]))); mn.set(0, 0, -.19); mx.set(B, HOEHE, 7.4); }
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
  const at = ['egS','egM'];
  const [g, h, him, ...lm] = await Promise.all([hole('kueche.glb','bin'), hole('kueche.json','json'), textur('himmel.jpg', true, true),
    ...at.flatMap(k => { const innen = /^[eo]g/.test(k); return [textur(`lm_${k}_tag.jpg`, false), innen ? textur(`lm_${k}_lampe.jpg`, false) : null, innen ? textur(`lm_${k}_stimm.jpg`, false) : null]; })]);
  schalter = h.schalter || []; teilDaten = h.teile || []; kol = h.col;
  stufen = h.steps; licht = h.licht; himmelU.t.value = him; him.wrapS = THREE.RepeatWrapping; him.generateMipmaps = false; him.minFilter = THREE.LinearFilter;
  const karten = {}; at.forEach((k, i) => { karten[k] = lm.slice(3*i, 3*i+3); for (const t of karten[k]) if (t) t.channel = 1; });
  $('los').textContent = 'Baut die Küche auf …'; await new Promise(r => setTimeout(r, 30));
  const glb = await new GLTFLoader().parseAsync(g, ''); szene.add(glb.scene); glb.scene.updateMatrixWorld(true);
  const alle = []; glb.scene.traverse(o => { if (o.isMesh) alle.push(o); });
  for (const o of alle) {
    let k = o; while (k && !/^(dyn|mod|egS|egM|ogS|ogM|ext|gnd|glas|spiegel|zaun|innen)__/.test(k.name)) k = k.parent; if (!k) continue;
    const art = k.name.split('__')[0], raum = /^(dyn|mod)$/.test(art) ? k.userData.room : k.name.split('__')[1], tid = /^(dyn|mod)$/.test(art) ? 0 : parseInt(k.name.split('__')[2]) || 0, mn = (o.material.name || '').replace(/\.\d+$/, '');
    o.userData = { ...o.userData, nr:meshes.length, art, raum, mat:mn, wurzel:k }; meshes.push(o); o.matrixAutoUpdate = art === 'dyn';
    if (tid) { o.matrixAutoUpdate = true; teilZu(tid, k, o); } else if (art === 'innen') { (innen[raum] ||= []).push(o); o.visible = false; }
    const og = false, lm_ = karten[art], schl = `${mn}|${raum}|${art}|${o.material.uuid}`;
    let m = mats.get(schl);
    if (!m) {
      m = o.material.clone(); m.name = mn; mats.set(schl, m);
      for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 8;
      if (mn === 'glas') { m.transparent = true; m.opacity = .13; m.color.set(0x222628); m.roughness = .02; m.depthWrite = false; m.side = THREE.DoubleSide; }
      if (mn === 'licht' || mn === 'spot') m.emissive.set(0xfff0d8); if (mn === 'lampenstoff') m.emissive.set(0xffc98a); if (mn === 'nachtlicht') { m.emissive.set(0xffd9a0); m.emissiveIntensity = .15; nachtM.push(m); } if (mn === 'zaun') { m.transparent = true; m.opacity = .45; m.side = THREE.DoubleSide; m.depthWrite = false; } if (mn === 'blatt') m.side = THREE.DoubleSide;
      if (mn === 'rasen' || mn === 'hecke') m.color.setRGB(1,.9,.95); if (art === 'mod' || art === 'dyn') m.envMapIntensity = 1.25; if (art === 'innen') { m.envMapIntensity = mn === 'front' ? 1.5 : .8; if (mn === 'glaeser') { m.transparent = true; m.opacity = .45; } } if (art === 'mod') m.side = THREE.DoubleSide;
      if (lm_) { m.lightMap = lm_[0]; }
      patch(m, raum, !!lm_, lm_ && lm_[1], og, lm_ && lm_[2]); if (faerben[mn]) { m.userData.alt = [m.color.clone(), m.map, m.roughness, m.metalness]; faerben[mn].push(m); }
      if (/^(glut|ofenlicht|ofenfenster)$/.test(mn)) { m.emissive.set(mn === 'glut' ? 0xff2a08 : 0xff9a3c); m.color.set(0);  glueh.push(m); } if (mn === 'wasser') { m.transparent = true; m.opacity = .5; m.roughness = .05; m.depthWrite = false; }
      if (mn === 'licht' || mn === 'spot' || mn === 'lampenstoff') { m.userData.spot = mn === 'spot'; m.userData.stoff = mn === 'lampenstoff'; m.userData.lampe = raum; lampenM.push(m); } if (mn === 'fenster_nb') nachbarM.push(m);
    }
    o.material = m;
    if (art === 'dyn') { if (!dynamisch.includes(k)) { dynamisch.push(k); if ((k.userData.typ === 'tuer' || k.userData.typ === 'schub')) tueren.push({ k, w:(k.userData.winkel||0)*Math.PI/180, auf:k.userData.offen ? 1 : 0, ist:k.userData.offen ? 1 : 0, box:k.userData.box, name:k.userData.name, achse:k.userData.achse || 'y', weg:k.userData.weg, ohne:k.userData.ohne, basis:k.position.clone() }); } }
    if (art === 'spiegel') (spiegelTeile[raum] ||= []).push(o);
  }
  for (const [r, os] of Object.entries(spiegelTeile)) spiegelBauen(os, r);
  for (const r of Object.keys(sonden)) sondenWerte(r);
}
const glueh = [], spiegelTeile = {}, innen = {}, teile = {}, nachtM = [], lampenM = [], nachbarM = [], spiegel = [];
// Schranktueren, Schubladen, Klappen: Teile mit gemeinsamer Nummer bewegen sich zusammen
function teilZu(id, k, o) {
  let t = teile[id]; const d = teilDaten[id];
  if (!t) { t = teile[id] = { ks:[], os:[], in:[], w:(d.winkel||0)*Math.PI/180, auf:0, ist:0, name:d.name, typ:d.typ, achse:d.achse || 'y', weg:d.weg, ohne:1, raum:d.room, moebel:1, basis:k.position.clone() }; tueren.push(t); }
  if (!t.ks.includes(k)) t.ks.push(k); o.userData.teil = t; if (o.userData.art === 'innen') { t.in.push(o); o.visible = false; }
}
function spiegelBauen(os, raum) {
  const o = os[0]; o.geometry.computeBoundingBox(); const b = new THREE.Box3(); for (const q of os) { q.geometry.computeBoundingBox(); b.union(q.geometry.boundingBox.clone().applyMatrix4(q.matrixWorld)); }
  const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const nA = o.geometry.attributes.normal, n = new THREE.Vector3(nA.getX(0), nA.getY(0), nA.getZ(0)).transformDirection(o.matrixWorld), w = Math.abs(n.x) > .5 ? s.z : s.x;
  const r = new Reflector(new THREE.PlaneGeometry(w, s.y), { textureWidth:Math.round(640*Math.min(1.6, w/s.y > 1 ? 1.6 : 1)), textureHeight:640, color:0xb9bcbc, clipBias:-.003, multisample:4 });
  r.position.copy(c).addScaledVector(n, .002); r.lookAt(c.clone().add(n)); r.userData = { raum, art:'spiegel', mat:'spiegel' }; r.visible = false; szene.add(r); spiegel.push({ r, os, raum, n:n.clone() }); meshes.push(r);
}
// ---------- Spiegelungs-Sonden
const pm = new THREE.PMREMGenerator(renderer), wuerfel = new THREE.WebGLCubeRenderTarget(128, { type:THREE.HalfFloatType }), wk = new THREE.CubeCamera(.05, 120, wuerfel); let offen = [];
const lichtKey = () => [zustand.zeit, zustand.front, zustand.platte, zustand.decke, zustand.unterbau].join(), FEST = /^(tag|abend),kaschmir,eiche,1,1$/;
function sondeRendern(r) {
  const s = sonden[r]; if (!s) return; const key = lichtKey(), da = s.merk.get(key); if (da) { s.rt = da; for (const m of s.mats) m.envMap = da.texture; return; } const weg = [];
  for (const m of meshes) if (m.visible && (/^(dyn|mod|glas|spiegel|innen)$/.test(m.userData.art) || m.isReflector)) { m.visible = false; weg.push(m); }
  const vis = gruppenZeigen(null); wk.position.copy(s.pos); wk.update(renderer, szene); vis();
  for (const m of weg) m.visible = true;
  const rt = pm.fromCubemap(wuerfel.texture); s.merk.set(key, rt); if (s.merk.size > 3) for (const [k, q] of s.merk) if (k !== key && !FEST.test(k) || s.merk.size > 5) { s.merk.delete(k); q.dispose(); break; } s.rt = rt; for (const m of s.mats) { if (!m.envMap) m.needsUpdate = true; m.envMap = rt.texture; }
}
function gruppenZeigen() { const alt = meshes.map(m => m.userData.versteckt); for (const m of meshes) if (m.userData.versteckt) m.visible = true; return () => meshes.forEach((m, i) => { if (alt[i]) m.visible = false; }); }

// ---------- Licht
let zielExpo = 1, sofort = true;
function lichtSetzen(jetzt) {
  const t = zustand.zeit, k = t === 'tag' ? .32 : 1; himmelU.abend.value = t === 'tag' ? 0 : 1;
  U.uTag.value.setRGB(...(t === 'tag' ? [3.2,3.2,3.2] : t === 'abend' ? [.075,.055,.052] : [.004,.006,.012])); U.uTagI.value.copy(U.uTag.value); if (t === 'abend') U.uTagI.value.setRGB(.0006,.0007,.0012); if (t === 'nacht') himmelU.abend.value = .97;
  U.uWarm.value.setRGB(...(t === 'tag' ? [1.04,.95,.84] : [1.06,.92,.75])); U.uS.value.set(zustand.unterbau, 0, 0).multiplyScalar(k*(t === 'tag' ? 1 : 1.3)); U.uL.value.set(1, 1, 0).multiplyScalar(k*zustand.decke);
  himmel.material.uniforms.abend.value = t === 'tag' ? 0 : t === 'abend' ? 1 : .985;
  for (const m of lampenM) m.emissiveIntensity = (m.userData.spot ? zustand.decke : zustand.unterbau) ? (t === 'tag' ? 2.2 : 3) : 0; for (const m of glueh) m.emissiveIntensity = (m.name === 'glut' ? .34 : .22)*(t === 'tag' ? 1 : .5);
  nachbarM.forEach((m, i) => { m.emissive.set(0xffb870); m.emissiveIntensity = t === 'tag' ? 0 : .35; });
  offen = Object.keys(sonden); if (jetzt) { while (offen.length) sondeRendern(offen.shift()); } else { const r = raumVon(pos.x, pos.y, pos.z); offen.sort((a, b) => (b === r) - (a === r)); const key = lichtKey(); if (offen.every(q => sonden[q].merk.has(key))) while (offen.length) sondeRendern(offen.shift()); }
}
function expo(r) {
  const q = licht.kueche, w = licht.wohnen, k = zustand.zeit === 'tag' ? .32 : 1; if (!q || !w) return 1; const s = { tag:q.tag.map((v, i) => (v + w.tag[i])/2), lampe:q.lampe.map((v, i) => (v + w.lampe[i])/2), stimm:q.stimm.map((v, i) => r === 'kueche' ? v : (v + w.stimm[i])/2) };
  const lum = a => a[0]*.3 + a[1]*.6 + a[2]*.1, e = lum(s.tag)*U.uTagI.value.g + ((s.lampe[0] + s.lampe[1])*zustand.decke + s.stimm[0]*zustand.unterbau)*k; return Math.min(zustand.zeit === 'tag' ? 9 : 15, 1.02 / Math.pow(e + .012, .82) * 1.6);
}
// ---------- Raum, Boden, Kollision
function raumVon(x, y, z) { return x > -.05 && x < B + .05 && z < 3.335 ? 'kueche' : 'wohnen'; }
let letzterRaum = 'wohnen';
function boden(x, z) { return (x > -.1 && x < B + .1 && z > -.05 && z < 7.5) || (x > -1.8 && x < B + 1.8 && z > 3.05 && z < 4.55) ? 0 : -9; }
function stoesst(x, z, y) {
  const u = y + .27, o = y + 1.7;
  const t = b => { if (b[2] >= o || b[3] <= u) return false; const dx = x - Math.max(b[0], Math.min(x, b[1])), dz = z - Math.max(b[4], Math.min(z, b[5])); return dx*dx + dz*dz < RAD*RAD; };
  for (const b of kol) if (t(b)) return true;
  for (const d of tueren) if (!d.ohne && d.auf < .5 && t(d.box)) return true; return false;
}
function gehe(dx, dz) {
  const n = Math.ceil(Math.hypot(dx, dz) / .06) || 1; dx /= n; dz /= n; const fest = stoesst(pos.x, pos.z, pos.y);
  for (let i = 0; i < n; i++) {
    const frei = (x, z) => { const h = boden(x, z, pos.y); return h > -1 && (fest || !stoesst(x, z, h)); };
    if (frei(pos.x+dx, pos.z+dz)) { pos.x += dx; pos.z += dz; } else if (frei(pos.x+dx, pos.z)) pos.x += dx; else if (frei(pos.x, pos.z+dz)) pos.z += dz; else break;
    pos.y = boden(pos.x, pos.z, pos.y);
  }
}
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
leinwand.addEventListener('pointermove', e => { const p = zeiger.get(e.pointerId); if (!p) return; const f = e.pointerType === 'mouse' ? .0038 : .0052; pos.gier += (e.clientX - p.x)*f; pos.nick = klemm(pos.nick + (e.clientY - p.y)*f, -1.35, 1.35); p.x = e.clientX; p.y = e.clientY; });
leinwand.addEventListener('pointerup', e => { const p = zeiger.get(e.pointerId); zeiger.delete(e.pointerId); if (p && Math.hypot(e.clientX-p.x0, e.clientY-p.y0) < 9 && performance.now()-p.t < 400) tipp(e.clientX, e.clientY); });
leinwand.addEventListener('pointercancel', e => zeiger.delete(e.pointerId));
for (const n of ['gesturestart','contextmenu']) document.addEventListener(n, e => e.preventDefault());
addEventListener('keydown', e => { if (/TEXTAREA|INPUT/.test(e.target.tagName)) return; if (e.key === 'Escape') blattZu(); tasten[e.code] = 1; if (e.code === 'KeyE' && ziel && !blattOffen) ausfuehren(); if (/^Arrow|Space/.test(e.code) && !blattOffen) e.preventDefault(); });
addEventListener('keyup', e => tasten[e.code] = 0); addEventListener('blur', () => { for (const k in tasten) tasten[k] = 0; });
const klemm = (v, a, b) => Math.max(a, Math.min(b, v)), tot = v => Math.abs(v) < .1 ? 0 : (v - Math.sign(v)*.1)/.9;

// ---------- Blickstrahl, Tueren, Notizen
const strahl = new THREE.Raycaster(); let ziel = null, notizModus = false;
function treffer(nx, ny) {
  strahl.setFromCamera(new THREE.Vector2(nx, ny), kamera); strahl.far = 40; const l = strahl.intersectObjects(meshes.filter(m => (m.visible || m.userData.versteckt === false) && !(m.userData.art === 'spiegel' && !m.isReflector)), false);
  return l.find(h => h.object.userData.mat !== 'glas' || h.object.userData.art === 'dyn') || null;
}
const tuerVon = h => h && h.distance < 3.6 ? h.object.userData.teil || (h.object.userData.art === 'dyn' ? tueren.find(t => t.k === h.object.userData.wurzel) : null) : null;
const schalterVon = h => h && h.distance < 4 && h.object.userData.mat === 'schalter' ? schalter.map(s => [s, (s[0]-h.point.x)**2 + (s[1]-h.point.y)**2 + (s[2]-h.point.z)**2]).sort((a, b) => a[1]-b[1])[0][0] : null;
function umschalten() { const an = zustand.zeit === 'tag'; zustand.zeit = an ? 'abend' : 'tag'; zustand.decke = an ? 0 : 1; zustand.decke = zustand.unterbau = 1; lichtSetzen(); bedienung(); merken(); } // jeder Lichtschalter: Tag <-> Abend
const VERB = { an:['einschalten','ausschalten'], hahn:['aufdrehen','zudrehen'], hoch:['hochfahren','versenken'] };
const zielText = z => z.typ === 'fest' ? 'Blindfront, fest verbaut' : !z.sw && (z.typ === 'an' || /Steckdose/.test(z.name)) ? `${z.name} ${VERB[z.name === 'Wasserhahn' ? 'hahn' : z.typ === 'an' ? 'an' : 'hoch'][z.auf ? 1 : 0]}` : z.name === 'Fenster gekippt' ? (z.auf ? 'Fenster schließen' : 'Fenster kippen') : z.sw ? (zustand.zeit === 'tag' ? 'Licht an, es wird Abend' : 'Licht aus, es wird Tag') : `${z.name} ${/brett/.test(z.name) ? (z.auf ? 'zurückrollen' : 'herausrollen') : z.auf ? 'schließen' : 'öffnen'}`;
function tipp(x, y) { const n = pins.map(p => ({ p, v:p.sprite.position.clone().project(kamera) })).filter(q => q.v.z < 1 && p_nah(q.p) && Math.hypot((q.v.x+1)/2*innerWidth-x, (1-q.v.y)/2*innerHeight-y) < 26)[0]; if (n && notizModus) return schreiben(n.p.n);
  const tr = treffer(x/innerWidth*2-1, 1-y/innerHeight*2), sw = schalterVon(tr); if (sw && !notizModus) return umschalten(sw); const t = tuerVon(tr); if (t) tun(t); }
const tun = t => { if (t.typ === 'fest') return melde('Blindfront: hier ist laut Plan nur eine Blende'); t.auf = t.auf ? 0 : 1; };
const p_nah = p => kamera.position.distanceTo(p.sprite.position) < 9;
const ring = new THREE.Mesh(new THREE.RingGeometry(.085, .105, 40), new THREE.MeshBasicMaterial({ color:0xe2b27a, toneMapped:false, depthTest:false, transparent:true, opacity:.95, side:THREE.DoubleSide })); ring.visible = false; ring.renderOrder = 20; szene.add(ring);
let zielZeit = 0, letztTreffer = null;
function zielen(t) {
  if (t - zielZeit < 90) return; zielZeit = t; const h = treffer(0, 0); letztTreffer = h; const tuer = tuerVon(h), sw = schalterVon(h); ziel = tuer || (sw ? { sw } : null); const b = $('tat');
  if (notizModus) { b.hidden = !h; b.textContent = 'Notiz hier'; if (h) { const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0,1,0); if (n.dot(strahl.ray.direction) > 0) n.negate(); h.n = n; ring.position.copy(h.point).addScaledVector(n, .006); ring.lookAt(ring.position.clone().add(n)); ring.scale.setScalar(klemm(h.distance*.45, .5, 3)); } ring.visible = !!h; }
  else { ring.visible = false; b.hidden = !tuer && !sw; if (ziel) b.textContent = zielText(ziel); }
}
function ausfuehren() { if (notizModus) { if (letztTreffer) schreiben(null, letztTreffer); } else if (ziel?.sw) umschalten(ziel.sw); else if (ziel) tun(ziel); }
$('tat').addEventListener('click', ausfuehren);
let notizen = [], pins = [], db = null, inArbeit = null;
const lokal = { lies() { try { return JSON.parse(localStorage.getItem('testprojekt-notizen') || '[]'); } catch { return []; } }, schreib() { try { localStorage.setItem('testprojekt-notizen', JSON.stringify(notizen)); } catch {} } };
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
  $('leer').hidden = neu.length > 0; $('kopieren').hidden = !neu.length; $('bNotiz').textContent = neu.length ? `Notizen ${neu.length}` : 'Notizen';
}
function hin(n) { [pos.x, pos.y, pos.z] = n.stand; pos.gier = n.blick[0]; pos.nick = n.blick[1]; sofort = true; }
function schreiben(n, h) {
  inArbeit = n ? { ...n } : { id:'n' + Date.now().toString(36) + Math.random().toString(36).slice(2,6), zeit:Date.now(), text:'', raum:RAEUME[raumVon(h.point.x, 0, h.point.z)][0], flaeche:(tuerVon(h) || {}).name || NAMEN[h.object.userData.mat] || (h.object.userData.art === 'mod' ? 'Dekoration' : 'Gegenstand'), material:h.object.userData.mat || h.object.userData.art, punkt:h.point.toArray().map(v => +v.toFixed(3)), normale:h.n.toArray().map(v => +v.toFixed(3)), stand:[pos.x,pos.y,pos.z].map(v => +v.toFixed(3)), blick:[+pos.gier.toFixed(3), +pos.nick.toFixed(3)], ansicht:{ zeit:zustand.zeit, front:zustand.front, platte:zustand.platte, griff:zustand.griff } };
  $('sTitel').textContent = n ? 'Notiz ändern' : 'Neue Notiz'; $('wo').textContent = `${inArbeit.raum}, ${inArbeit.flaeche}`; $('notiztext').value = entwurf && !n ? entwurf : inArbeit.text; loeschen.hidden = !n; blatt('schreiben'); $('notiztext').focus();
}
let entwurf = ''; $('notiztext').addEventListener('input', e => { entwurf = e.target.value; });
const loeschen = document.createElement('button'); loeschen.textContent = 'Löschen'; $('sichern').after(loeschen);
loeschen.onclick = async () => { const id = inArbeit.id; notizen = notizen.filter(n => n.id !== id); entwurf = ''; lokal.schreib(); notizenZeichnen(); blattZu(); try { if (db) await db.doc('notizen/' + id).delete(); melde('Notiz gelöscht'); } catch { melde('Löschen ging nicht, bitte noch einmal versuchen'); } };
$('sichern').onclick = async () => {
  const t = $('notiztext').value.trim(); if (!t) return melde('Schreib kurz, was anders werden soll'); const n = { ...inArbeit, text:t }; notizen = notizen.filter(q => q.id !== n.id).concat(n); entwurf = ''; lokal.schreib(); notizenZeichnen(); blattZu();
  if (!db) return melde('Notiz auf diesem Gerät gesichert'); try { await db.doc('notizen/' + n.id).set(n); melde('Notiz gesichert'); } catch { melde('Nur auf diesem Gerät gesichert, bitte am Ende kopieren'); }
};
const offeneN = () => notizen.filter(n => !n.erledigt), alsText = () => `Notizen zur Küche (${offeneN().length})\n\n` + offeneN().map((n, i) => `${i+1}. ${n.raum}, ${n.flaeche}\n${n.text}\n[Punkt x ${n.punkt[0]} h ${n.punkt[1]} z ${n.punkt[2]}, Material ${n.material}, Standort ${n.stand.join(' ')}, Blick ${n.blick.join(' ')}]`).join('\n\n');
$('kopieren').onclick = async () => { const t = alsText(), f = $('export'); f.value = t; try { await navigator.clipboard.writeText(t); melde('Alle Notizen kopiert'); } catch { f.hidden = false; f.focus(); f.select(); melde('Text markiert, bitte kopieren'); } };
notizen = lokal.lies(); notizenZeichnen();
// ---------- Bedienoberflaeche
const blaetter = ['plan','licht','schreiben','sammlung'];
function blatt(n) { for (const b of blaetter) $(b).hidden = b !== n; blattOffen = true; if (n === 'plan') planZeichnen(); L.x = L.y = R.x = R.y = 0; }
function blattZu() { for (const b of blaetter) $(b).hidden = true; blattOffen = false; document.activeElement?.blur?.(); }
document.querySelectorAll('[data-zu]').forEach(b => b.onclick = () => { entwurf = ''; blattZu(); });
$('raum').onclick = () => $('plan').hidden ? blatt('plan') : blattZu(); $('bLicht').onclick = () => $('licht').hidden ? blatt('licht') : blattZu();
function modus(an) { notizModus = an; document.body.classList.toggle('notiz', an); $('bNotiz').setAttribute('aria-pressed', an); zielZeit = 0; }
$('bNotiz').onclick = () => { if (!notizModus) { modus(true); melde('Schau auf eine Stelle und tippe „Notiz hier“'); } else $('sammlung').hidden ? blatt('sammlung') : blattZu(); };
$('beenden').onclick = () => { modus(false); blattZu(); };
function planZeichnen() {
  const w = -pos.gier*180/Math.PI, R = (x, z, b, t, k = 'm') => `<rect class="${k}" x="${x}" y="${z}" width="${b}" height="${t}"/>`;
  $('plaene').innerHTML = `<svg viewBox="-.35 -.5 3.565 6.2"><path class="boden" d="M0 0H${B}V7.4H0z"/><path class="wand" d="M-.3-.42H0V3.335H-.3zM${B}-.42h.3V3.335h-.3zM0-.42H${B}V0H2.556V-.186H.279V0H0zM-.3 4.27H0V7.4H-.3zM${B} 4.27h.3V7.4h-.3z"/><path class="glas" d="M.433-.3H2.453"/>
   ${R(.279,-.186,2.277,.19)}${R(0,-.0,B,.6)}${R(B-.6,.6,.6,1.271)}${R(B-.6,1.871,.6,1.314,'h')}${R(0,1.985,1.314,1.2)}${R(1.216,.043,1.009,.51,'s')}${R(.267,2.05,.78,.512,'k')}
   ${Object.entries(ORTE).map(([k, [n, , , , , x, z]]) => `<g tabindex="0" role="button" aria-label="${n}" data-ort="${k}"><circle cx="${x}" cy="${z}" r=".17"/><text x="${x}" y="${z+.34}">${n}</text></g>`).join('')}
   <g transform="translate(${pos.x} ${pos.z}) rotate(${w})" pointer-events="none"><path d="M0-.24.16.15 0 .06-.16.15z" fill="#fff" stroke="#202325" stroke-width=".02"/></g></svg>`;
}
function nach(o) { const p = ORTE[o]; if (!p) return; pos.x = p[1]; pos.z = p[2]; pos.y = 0; pos.gier = p[3]*Math.PI/180; pos.nick = p[4]; letzterRaum = null; bild.n = 0; sofort = true; blattZu(); }
$('plan').addEventListener('click', e => { const g = e.target.closest('[data-ort]'); if (g) nach(g.dataset.ort); }); $('plan').addEventListener('keydown', e => { if (e.key === 'Enter') { const g = e.target.closest('g[data-ort]'); if (g) nach(g.dataset.ort); } });
function knoepfe(id, liste, an, f) { const d = $(id); d.innerHTML = liste.map(([k, t]) => `<button id="${id}-${k}" data-k="${k}">${t}</button>`).join(''); const z = () => d.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!an(b.dataset.k))); d.onclick = e => { const b = e.target.closest('button'); if (b) { f(b.dataset.k); z(); merken(); } }; z(); }
const FARBEN = { front:{ kaschmir:['Kaschmir (Plan)', null], weiss:['Weiß', 0xe9e7e1], salbei:['Salbei', 0x9aa592], blau:['Taubenblau', 0x74889a], anthrazit:['Anthrazit', 0x43474a] },
  platte:{ eiche:['Eiche (Plan)', null], hell:['Eiche hell', [1.42,1.45,1.42]], dunkel:['Nussbaum', [.52,.43,.38]], stein:['Heller Stein', 0xd8d4cb], schwarz:['Schwarz', 0x2b2b2c] },
  griff:{ messing:['Messing (Plan)', null], schwarz:['Schwarz', 0x17181a], stahl:['Edelstahl', 0xc6c8ca] } };
function tauschen() {
  for (const m of faerben.front) { const f = FARBEN.front[zustand.front][1]; f === null ? m.color.copy(m.userData.alt[0]) : m.color.set(f); }
  for (const m of faerben.fuge) { const f = FARBEN.front[zustand.front][1]; f === null ? m.color.copy(m.userData.alt[0]) : m.color.set(f).multiplyScalar(.4); }
  for (const m of faerben.platte) { const f = FARBEN.platte[zustand.platte][1], uni = typeof f === 'number', vor = m.map; m.map = uni ? null : m.userData.alt[1]; m.roughness = uni ? .3 : m.userData.alt[2]; f === null ? m.color.copy(m.userData.alt[0]) : uni ? m.color.set(f) : m.color.setRGB(...f); if (vor !== m.map) m.needsUpdate = true; }
  for (const m of faerben.messing) { const f = FARBEN.griff[zustand.griff][1]; f === null ? m.color.copy(m.userData.alt[0]) : m.color.set(f); m.roughness = zustand.griff === 'schwarz' ? .5 : m.userData.alt[2]; m.metalness = zustand.griff === 'schwarz' ? .2 : m.userData.alt[3]; }
}
function merken() { try { localStorage.setItem('testprojekt-ansicht', JSON.stringify(zustand)); } catch {} }
function bedienung() {
  knoepfe('gZeit', [['tag','Tag'],['abend','Abend'],['nacht','Nacht']], k => zustand.zeit === k, k => { zustand.zeit = k; lichtSetzen(); });
  knoepfe('gLampen', [['decke','Deckenstrahler'],['unterbau','Licht unter den Hängeschränken']], k => zustand[k], k => { zustand[k] = zustand[k] ? 0 : 1; lichtSetzen(); });
  for (const [id, k] of [['gFront','front'],['gPlatte','platte'],['gGriff','griff']]) knoepfe(id, Object.entries(FARBEN[k]).map(([a, b]) => [a, b[0]]), a => zustand[k] === a, a => { zustand[k] = a; tauschen(); lichtSetzen(); });
  knoepfe('gPlan', [['masse','Maße'],['anschluesse','Strom und Wasser']], k => ebenen[k].visible, k => { ebenen[k].visible = !ebenen[k].visible; });
  knoepfe('gAlle', [['auf','Alles öffnen'],['zu','Alles schließen']], () => false, k => { for (const t of tueren) if (t.typ !== 'fest' && (k === 'zu' || t.typ !== 'an')) t.auf = k === 'auf' ? 1 : 0; });
}
// ---------- Ebenen aus dem Plan: Maße und Anschlüsse
const ebenen = { masse:new THREE.Group(), anschluesse:new THREE.Group() }; for (const g of Object.values(ebenen)) { g.visible = false; szene.add(g); }
function schildchen(text, farbe, p, hoch, gruppe, tief) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), f = '600 44px Figtree,system-ui,sans-serif'; g.font = f; const w = Math.ceil(g.measureText(text).width) + 44; c.width = w; c.height = 72; g.font = f; g.fillStyle = farbe; g.beginPath(); g.roundRect(0, 0, w, 72, 20); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w/2, 38);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:t, toneMapped:false, depthTest:!!tief, sizeAttenuation:false, transparent:true })); s.scale.set(hoch*w/72, hoch, 1); s.position.set(...p); s.renderOrder = 18; gruppe.add(s);
}
{ const strich = new THREE.MeshBasicMaterial({ color:0xc8321e, toneMapped:false, depthWrite:false }), dazu = (a, b, d) => { const A = new THREE.Vector3(...a), E = new THREE.Vector3(...b), l = A.distanceTo(E), m = new THREE.Mesh(new THREE.BoxGeometry(d, d, l), strich); m.position.copy(A).lerp(E, .5); m.lookAt(E); m.renderOrder = 17; ebenen.masse.add(m); };
  const mass = (a, b, text, q, wo = .5) => { dazu(a, b, .007); for (const p of [a, b]) dazu(p.map((v, i) => v - q[i]*.05), p.map((v, i) => v + q[i]*.05), .007); schildchen(text, '#b52c1a', a.map((v, i) => v + (b[i] - v)*wo + (i === 1 ? .03 : 0)), .042, ebenen.masse, true); };
  mass([0,.02,1.75], [B,.02,1.75], '2,865 m', [0,0,1], .72); mass([1.48,.02,0], [1.48,.02,3.335], '3,335 m', [1,0,0], .28); mass([.35,.02,.6], [.35,.02,1.985], '1,385 m', [1,0,0]); mass([1.314,.02,2.75], [B-.6,.02,2.75], '95 cm', [0,0,1]);
  mass([0,.93,3.12], [1.314,.93,3.12], '1,314 m', [0,0,1]); mass([1.25,.93,1.985], [1.25,.93,3.185], '1,20 m', [1,0,0]); mass([1.40,0,3.25], [1.40,.908,3.25], '90,8 cm', [1,0,0]); mass([2.24,0,3.26], [2.24,2.052,3.26], '2,052 m', [0,0,1]); mass([2.60,.908,1.10], [2.60,1.414,1.10], '50,6 cm', [0,0,1]);
  const S = '#a8281a', W = '#1f55b5', an = (t, f, ...p) => { const k = new THREE.Mesh(new THREE.SphereGeometry(.016, 14, 10), new THREE.MeshBasicMaterial({ color:f, toneMapped:false, depthTest:false, transparent:true })); k.position.set(p[0], p[1], p[2]); k.renderOrder = 17; ebenen.anschluesse.add(k); if (t) schildchen(t, f, [p[0], p[1] + (p[3] || .055), p[2]], .034, ebenen.anschluesse); };
  for (const [t, f, x, y, z, h] of [['2 Steckdosen, 1,10 m',S,.205,1.1,.02],['2 Steckdosen, 1,10 m',S,2.66,1.1,.02],['2 Steckdosen, 35 cm',S,1.75,.35,.02],['Abwasser, 50 cm',W,1.93,.5,.02,-.05],['Kalt und warm',W,1.845,.545,.02],['',W,2.015,.545,.02],['3 Steckdosen, 1,10 m',S,B-.02,1.1,.3],['3 Steckdosen, 1,10 m',S,B-.02,1.1,1.58],['2 Steckdosen, 35 cm',S,B-.02,.35,2.21],['2 Steckdosen, 35 cm',S,B-.02,.35,2.85],['Steckdose, 1,90 m',S,B-.02,1.9,2.85],['2 Steckdosen, 1,10 m',S,.02,1.1,2.885],['Steckdose, 47 cm',S,.02,.47,2.585],['Herdanschluss, 35 cm',S,.02,.35,2.585]]) an(t, f, x, y, z, h);
}
const stelle = d => { for (const k of d.ks || [d.k]) { if (d.weg) k.position.set(d.basis.x + d.weg[0]*d.ist, d.basis.y + d.weg[1]*d.ist, d.basis.z + d.weg[2]*d.ist); else k.rotation[d.achse] = d.w*d.ist; if (d.moebel) k.updateMatrixWorld(true); } if (d.moebel) { const v = d.ist > .004; for (const o of d.in) o.visible = v; innenZeigen(d.raum); } };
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
  const xrAn = inVr(); if (xrAn && !vr.schritt(t, dt, frame)) return;
  if (!blattOffen && !xrAn) {
    let vx = tot(L.x) + gx + (tasten.KeyD||0) - (tasten.KeyA||0), vz = tot(L.y) + gy + (tasten.KeyS||tasten.ArrowDown||0) - (tasten.KeyW||tasten.ArrowUp||0); const l = Math.hypot(vx, vz); if (l > 1) { vx /= l; vz /= l; }
    const v = 1.7, g = 1 - Math.exp(-dt*11); vL[0] += (vx*v - vL[0])*g; vL[1] += (vz*v - vL[1])*g;
    const s = Math.sin(pos.gier), c = Math.cos(pos.gier); if (Math.hypot(...vL) > .02) gehe((vL[0]*c + vL[1]*s)*dt, (-vL[0]*s + vL[1]*c)*dt);
    const q = a => a*Math.abs(a); pos.gier -= (q(tot(R.x) + rx) *2.6 + ((tasten.ArrowRight||0) - (tasten.ArrowLeft||0))*1.8)*dt; pos.nick = klemm(pos.nick - q(tot(R.y) + ry)*1.8*dt, -1.35, 1.35);
  }
  if (xrAn) hoehe = pos.y + AUGE; else if (sofort) hoehe = pos.y + AUGE; else hoehe += (pos.y + AUGE - hoehe)*(1 - Math.exp(-dt*12));
  if (!xrAn) { kamera.position.set(pos.x, hoehe, pos.z); kamera.rotation.set(pos.nick, pos.gier, 0); } himmel.position.copy(xrAn ? vr.kopf : kamera.position);
  const r = raumVon(pos.x, pos.y, pos.z); if (r !== letzterRaum || !bild.n) { letzterRaum = r; bild.n = 1; $('raumname').textContent = RAEUME[r][0]; }
  zielExpo = expo(r); renderer.toneMappingExposure = sofort ? zielExpo : renderer.toneMappingExposure * Math.pow(zielExpo/renderer.toneMappingExposure, 1 - Math.exp(-dt*3)); sofort = false;
  for (const d of tueren) if (Math.abs(d.auf - d.ist) > .001) { d.ist += (d.auf - d.ist)*(1 - Math.exp(-dt*6)); stelle(d); }
  const ot = bild.ot ||= tueren.find(t => t.name === 'Backofentür'), of = bild.of ||= tueren.find(t => t.name === 'Backofen'); if (of) for (const o of of.in) if (o.userData.mat === 'ofenfenster') o.visible = of.ist > .004 && ot.ist < .02;
  spiegelWahl(); for (const p of pins) p.sprite.visible = notizModus && p_nah(p);
  if (offen.length) sondeRendern(offen.shift()); if (xrAn) { ring.visible = false; if (sicht) sichtSetzen(r); } else zielen(t); renderer.render(szene, kamera);
  if (xrAn) { if (roh < 200) { langsam = langsam*.97 + roh*.03; if (langsam > 19 && ++gut > 120) vr.sparen = true; } return; }
  if (roh < 200) { langsam = langsam*.96 + roh*.04; if (langsam > 27 && dpr > 1 && ++gut > 50) { dpr = Math.max(1, dpr - .25); renderer.setPixelRatio(dpr); groesse(); gut = 0; langsam = 16; } }
}
// ---------- VR (Einzelheiten in xr.js)
let sicht = null, sichtRaum = ''; // je Raum: was man von dort überhaupt sehen kann, spart in der Brille die Hälfte der Arbeit
function sichtSetzen(r) { if (r === sichtRaum) return; sichtRaum = r; const s = r && sicht[r]; for (const m of meshes) m.layers.set(!s || m.userData.nr === undefined || s.has(m.userData.nr) ? 0 : 5); }
const bedienbar = () => bedienbar.l ||= meshes.filter(m => m.userData.mat === 'schalter' || (m.userData.teil && m.userData.art !== 'innen') || (m.userData.art === 'dyn' && tueren.some(t => t.k === m.userData.wurzel)));
async function vrVorbereiten() {
  if (!await vrMoeglich()) return; const k = JSON.stringify(zustand);
  for (const zeit of ['abend', 'tag']) { zustand.zeit = zeit; zustand.decke = zustand.unterbau = 1; lichtSetzen(true); } Object.assign(zustand, JSON.parse(k)); lichtSetzen(true); // beide Lichtstimmungen vorab, damit der Schalter in der Brille nicht ruckelt
  vr = vrBauen({ szene, renderer, kamera, rig, pos, tueren, OG, boden, stoesst, stelle, kol:() => kol, bedienbar, zielVon:t => { const s = schalterVon(t); return s ? { sw:s } : tuerVon(t); }, text:zielText, tun:z => { if (z.sw) umschalten(); else tun(z); }, sonde:() => sonden[letzterRaum]?.rt?.texture, ende:() => { sichtSetzen(''); sofort = true; langsam = gut = 0; groesse(); } });

  $('vrHilfe').hidden = false; for (const b of [$('losVr'), $('bVr')]) { b.hidden = false; b.onclick = async () => { try { if (!inVr()) blattZu(); modus(false); langsam = gut = 0; await vr.starten(); los(); } catch (e) { console.warn(e); melde(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'Der Browser hat VR hier nicht erlaubt' : 'VR ließ sich nicht starten'); } }; }
}
// ---------- Start
addEventListener('error', e => { if ($('start') && !$('start').classList.contains('weg')) $('los').textContent = 'Fehler beim Laden, bitte neu öffnen'; });
try { const a = JSON.parse(localStorage.getItem('testprojekt-ansicht')); if (a) { if (['tag','abend','nacht'].includes(a.zeit)) zustand.zeit = a.zeit; for (const k of ['front','platte','griff']) if (FARBEN[k][a[k]]) zustand[k] = a[k]; for (const k of ['decke','unterbau']) if (k in a) zustand[k] = a[k] ? 1 : 0; } } catch {}
function los() { $('start').classList.add('weg'); $('hud').hidden = false; $('ziel').hidden = false; leinwand.focus({ preventScroll:true }); setTimeout(() => $('start').hidden = true, 700); }
laden().then(() => {
  tauschen(); tueren.forEach(stelle); bedienung(); lichtSetzen(true); vrVorbereiten(); renderer.setAnimationLoop(bild);
  $('los').disabled = false; $('los').textContent = 'Rundgang starten'; $('los').onclick = los;
}).catch(e => { console.error(e); $('los').textContent = 'Laden ging nicht. Bitte Seite neu öffnen'; });
window.__haus = { get schalter() { return schalter; }, THREE, szene, kamera, rig, meshes, get vr() { return vr; }, get sicht() { return sicht; }, sichtSetzen, pos, zustand, nach, lichtSetzen, tauschen, modus, tueren, gehe, renderer, sonden, boden, stoesst, raumVon, bereit:() => !$('los').disabled, los, notizen:() => notizen, ebenen, tun, treffer };
