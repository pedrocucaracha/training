// Daten und Regeln, ohne Oberfläche.
//
// daten = {
//   format: 'trainings-app', version: 1,
//   uebungen: [{ id, name, gewicht, schritt, geloescht? }]   gewicht = Empfehlung fürs nächste Mal
//   verlauf:  [{ uebungId, tag, zeit, geplant, gewicht, saetze, bewertung, empfehlung }]
//   heute:    { tag, offen: { [uebungId]: { saetze, gewicht } }, aktiv }   angefangene Übungen
// }
const Logik = {
  leer: () => ({ format: 'trainings-app', version: 1, uebungen: [], verlauf: [], heute: null }),

  rund: (n) => Math.round(n * 100) / 100,
  zahl: (n) => String(Logik.rund(n)).replace('.', ','),

  // "52,5" -> 52.5, sonst null
  lies(text) {
    const t = String(text).trim().replace(',', '.');
    return /^\d{1,4}(\.\d{1,2})?$/.test(t) ? parseFloat(t) : null;
  },

  // Trainingstag JJJJ-MM-TT. Er endet erst um 4 Uhr, damit spätes Training nicht zerfällt.
  tag(jetzt = new Date()) {
    const d = new Date(jetzt.getTime() - 4 * 3600e3), z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  },

  eintrag: (daten, id, tag) => daten.verlauf.find((v) => v.uebungId === id && v.tag === tag),

  letzter(daten, id, vorTag) {
    let l = null;
    for (const v of daten.verlauf) if (v.uebungId === id && v.tag < vorTag && (!l || v.tag > l.tag)) l = v;
    return l;
  },

  // gut: ein Schritt mehr. mittel: gleich. schlecht: gleich, beim zweiten Mal in Folge ein Schritt weniger.
  empfehlung(bewertung, gewicht, schritt, letzter) {
    if (bewertung === 'gut') return Logik.rund(gewicht + schritt);
    if (bewertung === 'schlecht' && letzter && letzter.bewertung === 'schlecht' && letzter.empfehlung >= letzter.gewicht)
      return Math.max(0, Logik.rund(gewicht - schritt));
    return gewicht;
  },

  // Prüft eine Sicherung und gibt saubere Daten zurück, sonst null
  pruefe(roh) {
    const zahl = (n) => typeof n === 'number' && isFinite(n) && n >= 0, text = (t) => typeof t === 'string' && t !== '';
    if (!roh || roh.format !== 'trainings-app' || roh.version !== 1) return null;
    if (!Array.isArray(roh.uebungen) || !Array.isArray(roh.verlauf)) return null;
    const uebungen = [], verlauf = [], ids = new Set();
    for (const u of roh.uebungen) {
      if (!u || !text(u.id) || ids.has(u.id) || !text(u.name) || !zahl(u.gewicht) || !zahl(u.schritt) || !u.schritt) return null;
      ids.add(u.id);
      uebungen.push({ id: u.id, name: u.name, gewicht: u.gewicht, schritt: u.schritt, ...(u.geloescht ? { geloescht: true } : {}) });
    }
    for (const v of roh.verlauf) {
      if (!v || !ids.has(v.uebungId) || !/^\d{4}-\d\d-\d\d$/.test(v.tag) || !text(v.zeit)) return null;
      if (![v.geplant, v.gewicht, v.saetze, v.empfehlung].every(zahl) || !['gut', 'mittel', 'schlecht'].includes(v.bewertung)) return null;
      const { uebungId, tag, zeit, geplant, gewicht, saetze, bewertung, empfehlung } = v;
      verlauf.push({ uebungId, tag, zeit, geplant, gewicht, saetze, bewertung, empfehlung });
    }
    return { ...Logik.leer(), uebungen, verlauf };
  },

  // Sicherung: Name steht zusätzlich im Verlauf, damit die Datei auch für sich lesbar ist
  sicherung(daten) {
    const name = Object.fromEntries(daten.uebungen.map((u) => [u.id, u.name]));
    return JSON.stringify({
      format: daten.format, version: daten.version, erstellt: new Date().toISOString(),
      uebungen: daten.uebungen, verlauf: daten.verlauf.map((v) => ({ uebung: name[v.uebungId], ...v }))
    }, null, 1);
  }
};
if (typeof module !== 'undefined') module.exports = Logik;
