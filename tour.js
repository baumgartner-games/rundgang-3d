// Geführter Rundgang: Stationen in Laufreihenfolge. steh = [x, z], blick = Punkt, auf = Teile (Nummer in haus.json) oder Türen (Name), die gezeigt werden
const EG = 0, OG = 3.06;
export const STATIONEN = [
  { ort:'Flur', text:'Willkommen. Hinter den schmalen Türen rechts sitzen Hausanschluss und Zählerschrank.', y:EG, steh:[2.85, 8.9], auf:['Zählerschrank', 'Zählerschrank rechts'] },
  { ort:'Gäste-WC', text:'Handwaschbecken mit 45 cm Breite auf einem schmalen Schrank mit einer Tür.', y:EG, steh:[1.45, 9.95], auf:[50] },
  { ort:'HWR', text:'Waschmaschine und Trockner. Die Klappe unten ist für den Saugroboter.', y:EG, steh:[1.45, 7.3], auf:[51, 52] },
  { ort:'Arbeiten', text:'Das Büro mit Schiebetürenschrank.', y:EG, steh:[5.9, 9.0], blick:[6.35, 1.25, 7.4], auf:[49] },
  { ort:'Küche', text:'Der Kühlschrank ist eingebaut, daneben rollt das Kaffeebrett heraus.', y:EG, steh:[3.1, 2.2], auf:[23, 'Kaffeebrett'] },
  { ort:'Wohnen', text:'Die Wohnwand mit Schubladen und Klappe. Essen und Küche liegen im selben Raum zum Garten hin.', y:EG, steh:[5.7, 4.5], blick:[4.2, 1.05, 5.6], auf:[38] },
  { ort:'Schlafzimmer', text:'Eckschrank mit graugrünen Fronten. Beide Ecktüren gehen nach außen auf.', y:OG, steh:[2.0, 2.65], auf:[64, 70] },
  { ort:'Schlafzimmer', text:'In der Ecke am Kniestock steht die Kommode mit drei Schubladen.', y:OG, steh:[1.1, 1.5], blick:[.4, OG + .6, .77], auf:['Kommode'] },
  { ort:'Kinderzimmer 2', text:'Kinderzimmer zum Garten mit Kleiderschrank.', y:OG, steh:[5.2, 3.4], auf:[71, 72] },
  { ort:'Kinderzimmer 1', text:'Das größere Kinderzimmer zur Straße.', y:OG, steh:[5.2, 7.4], auf:[74] },
  { ort:'Bad', text:'Zwei Becken mit 60 cm Breite. Unter der Platte sind vier Auszüge, im Spiegelschrank ist Stauraum.', y:OG, steh:[2.7, 8.4], blick:[1.5, OG + .85, 8.4], auf:[77, 79, 80] },
  { ort:'Bad', text:'Die Badewanne ist 180 mal 80 cm groß und liegt am Fenster.', y:OG, steh:[2.2, 8.7], blick:[3.4, OG + .3, 9.4], auf:[] },
  { ort:'Dachboden', text:'Über die Luke im Flur geht es auf den Dachboden. In der Mitte kann man bequem stehen.', dach:true },
];

// h: geheZu(punkt) -> Promise, schauen(punkt) -> Promise, teileVon(liste), warten(s), steigen(hoch), anfang(), melden(station, nr, anzahl), ende(fertig)
export function tourBauen(h) {
  let marke = 0, laeuft = false, pause = false, sprung = 0;
  const STOPP = Symbol('stopp');
  async function fahren(m) {
    const pruefen = async () => { while (pause && m === marke) await h.warten(.1); if (m !== marke) throw STOPP; };
    const ruhe = async s => { for (let t = 0; t < s && !sprung; t += .1) { await pruefen(); await h.warten(.1); } await pruefen(); };
    const hin = async p => { for (let i = 0; i < 4; i++) { await pruefen(); if (await h.geheZu(p)) return true; const halt = h.unterbrochen(); await pruefen(); if (sprung || !halt) return false; } return false; };
    let offen = [];
    const zu = () => { for (const t of offen) t.auf = 0; offen = []; };
    try {
      await h.anfang(); await pruefen();
      for (let i = 0; i < STATIONEN.length; i++) {
        const s = STATIONEN[i]; sprung = 0; h.melden(s, i + 1, STATIONEN.length);
        if (h.oben() && !s.dach) await h.steigen(false);
        if (s.dach) {
          await h.steigen(true); await pruefen(); await h.geheZu({ x:3.4, y:5.9, z:5.1 }).catch(() => {}); await pruefen();
          for (const p of [[6.6, 6.6, 5.1], [3.4, 6.2, 8], [.2, 6.6, 5.1]]) { if (sprung) break; await h.schauen(p); await ruhe(1.6); }
          await pruefen(); await h.steigen(false); continue;
        }
        const teile = h.teileVon(s.auf); await hin({ x:s.steh[0], y:s.y, z:s.steh[1] }); await pruefen(); if (sprung) continue;
        await h.schauen(s.blick || h.mitte(teile)); await pruefen(); await ruhe(.4);
        for (const t of teile) { if (!t.auf) { t.auf = 1; offen.push(t); } await ruhe(.35); }
        await ruhe(4.2); zu(); await ruhe(.7);
      }
      if (m === marke) { laeuft = false; h.ende(true); }
    } catch (e) { zu(); if (e !== STOPP) { console.error(e); if (m === marke) { laeuft = false; h.ende(false); } } }
  }
  return {
    start() { marke++; pause = false; sprung = 0; laeuft = true; fahren(marke); },
    stopp() { if (!laeuft) return; marke++; laeuft = pause = false; h.ende(false); },
    anhalten(an) { if (laeuft) pause = an; }, weiter() { sprung = 1; pause = false; h.abbrechen(); },
    get laeuft() { return laeuft; }, get pause() { return pause; }, STATIONEN,
  };
}
