(() => {
  // Der Schlüssel darf sich nie ändern, sonst sind die Daten auf dem iPhone nicht mehr auffindbar.
  const SCHLUESSEL = 'trainings-app';
  const SCHRITTE = [1, 2.5, 5, 10], SAETZE = 3;
  const $ = (id) => document.getElementById(id);
  const app = $('app'), { zahl } = Logik;
  const sauber = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const icon = (pfad, g = 24) => `<svg aria-hidden="true" width="${g}" height="${g}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${pfad}"/></svg>`;

  let daten = Logik.leer(), kaputt = false, formular = null, seite = 'start';

  // ---------- Speicher ----------
  try {
    const roh = localStorage.getItem(SCHLUESSEL);
    if (roh) {
      const alles = JSON.parse(roh), gut = Logik.pruefe(alles);
      if (gut) daten = { ...gut, heute: alles.heute ?? null };
      else kaputt = true;
    }
  } catch { kaputt = true; }
  // Unlesbare Daten nie überschreiben, sondern beiseitelegen
  if (kaputt) try { localStorage.setItem(SCHLUESSEL + '-unlesbar', localStorage.getItem(SCHLUESSEL)); } catch {}

  function sichern() {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(daten)); }
    catch { frage('Speichern hat nicht geklappt. Bitte sichere deine Daten und prüfe den freien Speicher.', 'OK'); }
  }

  // ---------- Heute ----------
  function heute() {
    const tag = Logik.tag();
    if (daten.heute?.tag !== tag) daten.heute = { tag, offen: {}, aktiv: null };
    return daten.heute;
  }
  const liste = () => daten.uebungen.filter((u) => !u.geloescht);
  const finde = (id) => liste().find((u) => u.id === id);
  // Stand einer Übung heute: bewertet (eintrag), angefangen (offen) oder unberührt
  function stand(u) {
    const h = heute(), eintrag = Logik.eintrag(daten, u.id, h.tag), offen = h.offen[u.id];
    return {
      eintrag,
      saetze: offen?.saetze ?? eintrag?.saetze ?? 0,
      gewicht: offen?.gewicht ?? eintrag?.gewicht ?? u.gewicht,
      letzter: Logik.letzter(daten, u.id, h.tag)
    };
  }
  const merke = (u, neu) => { const s = stand(u); heute().offen[u.id] = { saetze: s.saetze, gewicht: s.gewicht, ...neu }; };

  // ---------- Seiten ----------
  function start() {
    const alle = liste(), fertig = alle.filter((u) => stand(u).eintrag).length;
    const imBrowser = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches;
    return `
      <div class="kopf"><h1 tabindex="-1">Training</h1>
        ${alle.length ? `<span>${fertig === alle.length ? 'Fertig für heute' : `${fertig} von ${alle.length}`}</span>` : ''}</div>
      ${alle.map((u) => {
        const s = stand(u), kopf = `data-tu="oeffnen" data-wert="${sauber(u.id)}"`;
        return s.eintrag
          ? `<button class="zeile fertig" ${kopf} aria-label="${sauber(u.name)}, erledigt, nächstes Mal ${zahl(u.gewicht)} kg">${icon('M5 12.5l4.5 4.5L19 7.5')}<span class="name">${sauber(u.name)}</span><span class="kg">nächstes Mal ${zahl(u.gewicht)} kg</span></button>`
          : `<button class="zeile" ${kopf}><span class="name">${sauber(u.name)}</span><span class="zahl">${zahl(s.gewicht)}</span><span class="kg">kg</span></button>`;
      }).join('')}
      <button class="plus" data-tu="neu">Übung hinzufügen</button>
      ${alle.length ? '' : '<p class="leer">Leg deine Geräte in der Reihenfolge an, in der du trainierst.</p>'}
      ${kaputt ? '<p class="hinweis">Die gespeicherten Daten waren nicht lesbar. Lade deine letzte Sicherung.</p>' : ''}
      ${imBrowser ? '<p class="hinweis">Leg die App zuerst auf den Homescreen: Teilen antippen, dann „Zum Home-Bildschirm“. Trag deine Übungen erst dort ein, denn Safari speichert getrennt.</p>' : ''}
      <div class="daten">${daten.uebungen.length ? '<button class="link" data-tu="export">Daten sichern</button>' : '<span></span>'}<button class="link" data-tu="import">Daten laden</button></div>`;
  }

  function uebung(u) {
    const s = stand(u), text = zahl(s.gewicht), breite = text.length > 5 ? 'z6' : text.length > 4 ? 'z5' : '';
    const noten = [['gut', 'Gut'], ['mittel', 'Mittel'], ['schlecht', 'Schlecht']];
    return `
      <div class="leiste"><button class="link" data-tu="zurueck">Zurück</button><button class="link" data-tu="bearbeiten">Bearbeiten</button></div>
      <h1 tabindex="-1">${sauber(u.name)}</h1>
      <div class="mitte">
        <div class="gewicht">
          <button class="rund" data-tu="gewicht" data-wert="-1" aria-label="Weniger Gewicht">${icon('M5 12h14')}</button>
          <span class="zahl ${breite}">${text}</span>
          <button class="rund" data-tu="gewicht" data-wert="1" aria-label="Mehr Gewicht">${icon('M5 12h14M12 5v14')}</button>
        </div>
        <span class="kg">kg</span>
        <span>${s.letzter ? `Letztes Mal ${zahl(s.letzter.gewicht)} kg` : 'Erstes Mal'}</span>
      </div>
      <div class="unten">${s.saetze < SAETZE ? `
        <div class="saetze">${Array.from({ length: SAETZE }, (_, i) =>
          `<button data-tu="satz" data-wert="${i < s.saetze ? i : i + 1}" class="${i < s.saetze ? 'an' : ''}" aria-label="Satz ${i + 1}, ${i < s.saetze ? 'geschafft' : 'offen'}"><i></i></button>`).join('')}</div>
        <button class="gross" data-tu="satz" data-wert="${s.saetze + 1}">Satz ${s.saetze + 1} geschafft</button>` : `
        <div class="frage"><h2>Wie lief es?</h2><button class="link" data-tu="satz" data-wert="${SAETZE - 1}">Satz zurück</button></div>
        <div class="noten">${noten.map(([wert, name]) =>
          `<button data-tu="bewerten" data-wert="${wert}" aria-pressed="${s.eintrag?.bewertung === wert}"><b>${name}</b><span>dann ${zahl(Logik.empfehlung(wert, s.gewicht, u.schritt, s.letzter))} kg</span></button>`).join('')}</div>`}
      </div>`;
  }

  function form() {
    const f = formular, alle = liste(), platz = alle.findIndex((u) => u.id === f.id);
    return `
      <div class="leiste"><button class="link" data-tu="zurueck">Abbrechen</button></div>
      <h1 tabindex="-1">${f.id ? 'Übung bearbeiten' : 'Neue Übung'}</h1>
      <label>Name<input type="text" id="name" value="${sauber(f.name)}" placeholder="Name des Geräts" maxlength="40" autocomplete="off" enterkeyhint="done"></label>
      <label>Gewicht in kg<input type="text" id="kg" class="zahl" value="${sauber(f.gewicht)}" placeholder="0" inputmode="decimal" autocomplete="off"></label>
      <div class="titel">Kleinste Steigerung am Gerät</div>
      <div class="schritte">${SCHRITTE.map((s) => `<button data-tu="schritt" data-wert="${s}" aria-pressed="${s === f.schritt}">${zahl(s)}</button>`).join('')}</div>
      ${f.id && alle.length > 1 ? `<div class="platz"><span>Platz ${platz + 1} von ${alle.length}</span><div>
        <button data-tu="platz" data-wert="-1" aria-label="Nach oben" ${platz === 0 ? 'disabled' : ''}>${icon('M12 19V5M6 11l6-6 6 6')}</button>
        <button data-tu="platz" data-wert="1" aria-label="Nach unten" ${platz === alle.length - 1 ? 'disabled' : ''}>${icon('M12 5v14M6 13l6 6 6-6')}</button></div></div>` : ''}
      <div class="ende">${f.id ? '<button class="weg" data-tu="loeschen">Übung löschen</button>' : ''}<button class="gross" data-tu="speichern">Speichern</button></div>`;
  }

  function zeige(neueSeite) {
    const u = finde(heute().aktiv);
    seite = formular ? 'form' : u ? 'uebung' : 'start';
    const vorher = document.activeElement?.dataset ?? {};
    app.className = seite;
    app.innerHTML = seite === 'form' ? form() : seite === 'uebung' ? uebung(u) : start();
    document.documentElement.classList.toggle('blau', seite === 'uebung');
    document.querySelector('meta[name=theme-color]').content = seite === 'uebung' ? '#224870' : '#ffffff';
    if (neueSeite) { scrollTo(0, 0); app.querySelector('h1').focus({ preventScroll: true }); }
    else if (vorher.tu) [...app.querySelectorAll(`[data-tu="${vorher.tu}"]`)].find((b) => b.dataset.wert === vorher.wert)?.focus({ preventScroll: true });
  }

  // ---------- Rückfrage ----------
  let antwort = null;
  function frage(text, ja, dann) {
    $('dialogText').textContent = text; $('dialogJa').textContent = ja;
    $('dialogNein').hidden = !dann; antwort = dann ?? null;
    if (!$('dialog').open) $('dialog').showModal();
  }
  $('dialogNein').onclick = () => $('dialog').close();
  $('dialogJa').onclick = () => { $('dialog').close(); antwort?.(); };

  // ---------- Aktionen ----------
  const tu = {
    oeffnen(id) { heute().aktiv = id; sichern(); zeige(true); },
    zurueck() { if (formular) formular = null; else heute().aktiv = null; sichern(); zeige(true); },
    gewicht(richtung) {
      const u = finde(heute().aktiv);
      merke(u, { gewicht: Math.max(0, Logik.rund(stand(u).gewicht + richtung * u.schritt)) });
      sichern(); zeige();
    },
    satz(anzahl) {
      const u = finde(heute().aktiv), s = stand(u);
      merke(u, { saetze: +anzahl });
      if (s.eintrag) { // Bewertung zurücknehmen
        u.gewicht = s.eintrag.geplant;
        daten.verlauf = daten.verlauf.filter((v) => v !== s.eintrag);
      }
      sichern(); zeige();
    },
    bewerten(bewertung) {
      const h = heute(), u = finde(h.aktiv), s = stand(u);
      const empfehlung = Logik.empfehlung(bewertung, s.gewicht, u.schritt, s.letzter);
      const neu = { uebungId: u.id, tag: h.tag, zeit: s.eintrag?.zeit ?? new Date().toISOString(), geplant: s.eintrag?.geplant ?? u.gewicht, gewicht: s.gewicht, saetze: s.saetze, bewertung, empfehlung };
      daten.verlauf = [...daten.verlauf.filter((v) => v !== s.eintrag), neu];
      u.gewicht = empfehlung;
      delete h.offen[u.id]; h.aktiv = null;
      sichern(); zeige(true);
    },
    neu() { formular = { id: null, name: '', gewicht: '', schritt: 2.5 }; zeige(true); $('name').focus(); },
    bearbeiten() {
      const u = finde(heute().aktiv), s = stand(u);
      formular = { id: u.id, name: u.name, gewicht: zahl(s.eintrag ? u.gewicht : s.gewicht), schritt: u.schritt };
      zeige(true);
    },
    schritt(wert) { formular.schritt = +wert; zeige(); },
    platz(richtung) {
      const alle = liste(), i = alle.findIndex((u) => u.id === formular.id), a = daten.uebungen;
      const x = a.indexOf(alle[i]), y = a.indexOf(alle[i + +richtung]);
      if (y < 0) return;
      [a[x], a[y]] = [a[y], a[x]];
      sichern(); zeige();
    },
    speichern() {
      const name = formular.name.trim(), gewicht = formular.gewicht.trim() === '' ? 0 : Logik.lies(formular.gewicht);
      $('name').classList.toggle('falsch', !name); $('kg').classList.toggle('falsch', gewicht === null);
      if (!name) return $('name').focus();
      if (gewicht === null) return $('kg').focus();
      if (formular.id) {
        const u = finde(formular.id), offen = heute().offen[u.id];
        Object.assign(u, { name, gewicht, schritt: formular.schritt });
        if (offen && !stand(u).eintrag) offen.gewicht = gewicht;
      } else {
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        daten.uebungen.push({ id, name, gewicht, schritt: formular.schritt });
      }
      formular = null; kaputt = false;
      navigator.storage?.persist?.().catch(() => {});
      sichern(); zeige(true);
    },
    loeschen() {
      const u = finde(formular.id);
      frage(`„${u.name}“ löschen? Der Verlauf bleibt in deinen Daten erhalten.`, 'Löschen', () => {
        u.geloescht = true; heute().aktiv = null; formular = null;
        sichern(); zeige(true);
      });
    },
    async export() {
      const datei = new File([Logik.sicherung(daten)], `training-${Logik.tag()}.json`, { type: 'application/json' });
      if (navigator.canShare?.({ files: [datei] })) {
        try { return await navigator.share({ files: [datei] }); }
        catch (e) { if (e.name === 'AbortError') return; }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(datei); a.download = datei.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    },
    import() { $('datei').click(); }
  };

  $('datei').onchange = async (e) => {
    const datei = e.target.files[0]; e.target.value = '';
    if (!datei) return;
    let neu = null;
    try { neu = Logik.pruefe(JSON.parse(await datei.text())); } catch {}
    if (!neu) return frage('Das ist keine Sicherung dieser App.', 'OK');
    const laden = () => { daten = neu; kaputt = false; formular = null; sichern(); zeige(true); };
    if (!daten.uebungen.length) return laden();
    frage(`Sicherung mit ${neu.uebungen.filter((u) => !u.geloescht).length} Übungen laden? Sie ersetzt alles, was jetzt in der App steht.`, 'Laden', laden);
  };

  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tu]');
    if (b) tu[b.dataset.tu](b.dataset.wert);
  });
  app.addEventListener('input', (e) => {
    if (e.target.id === 'name') formular.name = e.target.value;
    if (e.target.id === 'kg') formular.gewicht = e.target.value;
    e.target.classList.remove('falsch');
  });
  app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });
  // Neuer Tag, während die App im Hintergrund war: Haken verschwinden
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !formular && daten.heute?.tag !== Logik.tag()) zeige(true);
  });

  zeige();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
