// Gemeinsame Helfer für Berechnungen und Zeichnungen
window.AC = window.AC || {};
(function (A) {
  A.day = (s) => new Date(String(s).slice(0, 10) + 'T00:00:00Z');
  A.iso = (d) => d.toISOString().slice(0, 10);
  A.addDays = (s, n) => { const d = A.day(s); d.setUTCDate(d.getUTCDate() + n); return A.iso(d); };
  A.monday = (s) => { const d = A.day(s); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return A.iso(d); };
  A.dm = (s) => { const d = A.day(s); return d.getUTCDate() + '.' + (d.getUTCMonth() + 1) + '.'; };
  A.epley = (kg, reps) => kg * (1 + reps / 30);
  A.CATS = ['Kraft', 'Ausdauer', 'Ballsport', 'Ski', 'Klettern', 'Mobility'];
})(window.AC);

// Alle Einheiten: Garmin bis 25.11., Skitage, und was du seit Dezember im Chat genannt hast
dash.calc('einheiten', {
  title: 'Alle Einheiten',
  description: 'Garmin-Aktivitäten, Skitage und die Einheiten aus dem Chat, je Einheit eine Zeile mit Kategorie.',
  inputs: ['acts', 'ski', 'chat'],
  fn: (acts, ski, chat) => {
    const gym = { Pushday: 'Push', Push: 'Push', Legday: 'Beine', Pullday: 'Pull', Pull: 'Pull' };
    const rows = [];
    for (const a of acts) {
      const category = a.group === 'Kraft' ? 'Kraft' : a.group === 'Klettern' ? 'Klettern' : a.type === 'Mobility' ? 'Mobility' : 'Ausdauer';
      const label = a.group === 'Kraft' ? (gym[a.name] || 'Kraft') : a.type;
      rows.push({ date: a.date, label, category, durationMin: a.durationMin ?? null, source: 'Garmin', note: a.group === 'Kraft' && a.name === 'Krafttraining' ? null : a.name });
    }
    for (const s of ski) {
      rows.push({ date: s.date, label: 'Ski · ' + s.resort, category: 'Ski', durationMin: s.hoursOnMountain ? Math.round(s.hoursOnMountain * 60) : null, source: s.recorded ? 'Garmin' : 'Chat', note: s.recorded ? 'aufgezeichnet' + (s.runs != null ? ', ' + s.runs + ' Abfahrten' : '') : 'nicht aufgezeichnet' });
    }
    for (const c of chat) rows.push({ date: c.date, label: c.label, category: c.category, durationMin: c.durationMin ?? null, source: 'Chat', note: c.note || null, tags: c.tags || [] });
    rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const n = {};
    for (const r of rows) { n[r.date] = (n[r.date] || 0) + 1; r.id = r.date + '-' + n[r.date]; }
    return rows;
  },
});

// Einheiten je Woche (Montag bis Sonntag), auch Wochen ohne Training
dash.calc('wochen', {
  title: 'Einheiten pro Woche',
  description: 'Anzahl der Einheiten je Kalenderwoche und Kategorie.',
  inputs: ['einheiten'],
  fn: (einheiten) => {
    if (!einheiten.length) return [];
    const A = window.AC, by = new Map();
    for (const e of einheiten) {
      const w = A.monday(e.date);
      if (!by.has(w)) by.set(w, {});
      by.get(w)[e.category] = (by.get(w)[e.category] || 0) + 1;
    }
    const first = A.monday(einheiten[0].date), last = A.monday(einheiten[einheiten.length - 1].date), out = [];
    for (let w = first; w <= last; w = A.addDays(w, 7)) {
      const c = by.get(w) || {}, row = { week: w, label: A.dm(w) };
      let total = 0;
      for (const k of A.CATS) { row[k] = c[k] || 0; total += row[k]; }
      row.total = total;
      out.push(row);
    }
    return out;
  },
});

dash.calc('woche', {
  title: 'Letzte Woche mit Daten',
  description: 'Die letzte Woche mit Einheiten, verglichen mit der Woche davor.',
  inputs: ['wochen'],
  fn: (wochen) => {
    if (!wochen.length) return [];
    const w = wochen[wochen.length - 1], p = wochen[wochen.length - 2] || { total: 0 };
    return [{ week: w.week, label: 'Woche ab ' + w.label, total: w.total, kraft: w.Kraft, diff: w.total - p.total }];
  },
});

// Bester Satz je Übung und Einheit als geschätztes Maximum (Epley)
dash.calc('maxima', {
  title: 'Geschätztes Maximum je Einheit',
  description: 'Je Übung und Tag der beste Satz als Gewicht × (1 + Wdh. ÷ 30); nur vergleichbare Arbeitssätze mit Gewicht und höchstens 20 Wdh.',
  inputs: ['saetze'],
  fn: (saetze) => {
    const best = new Map();
    for (const s of saetze) {
      if (!s.comparable || s.warmup || !(s.kg > 0) || !(s.reps >= 1) || s.reps > 20) continue;
      const v = s.kg * (1 + s.reps / 30), k = s.exercise + '|' + s.date;
      if (!best.has(k) || v > best.get(k).e1rm) best.set(k, { exercise: s.exercise, date: s.date, e1rm: Math.round(v * 10) / 10, reps: s.reps, kg: s.kg });
    }
    return [...best.values()].sort((a, b) => (a.exercise < b.exercise ? -1 : a.exercise > b.exercise ? 1 : a.date < b.date ? -1 : 1));
  },
});

dash.calc('bestwerte', {
  title: 'Fortschritt je Übung',
  description: 'Je Übung mit mindestens zwei Einheiten: geschätztes Maximum der ersten Einheit und das beste seither, mit Plus in Prozent.',
  inputs: ['maxima'],
  fn: (maxima) => {
    const by = new Map();
    for (const m of maxima) { if (!by.has(m.exercise)) by.set(m.exercise, []); by.get(m.exercise).push(m); }
    const out = [];
    for (const [exercise, list] of by) {
      if (list.length < 2) continue;
      const first = list[0], top = list.reduce((a, b) => (b.e1rm > a.e1rm ? b : a));
      out.push({ exercise, sessions: list.length, first: first.e1rm, firstDate: first.date, best: top.e1rm, bestDate: top.date,
        bestSet: top.reps + ' × ' + String(top.kg).replace('.', ',') + ' kg', change: Math.round((top.e1rm / first.e1rm - 1) * 100) });
    }
    return out.sort((a, b) => b.change - a.change);
  },
});

dash.calc('kraft', {
  title: 'Stärker geworden',
  description: 'Wie viele Übungen ein höheres geschätztes Maximum haben als in ihrer ersten Einheit, und das Plus im Schnitt.',
  inputs: ['bestwerte'],
  fn: (bestwerte) => {
    if (!bestwerte.length) return [];
    const stronger = bestwerte.filter((b) => b.change > 0).length;
    const avg = bestwerte.reduce((s, b) => s + b.change, 0) / bestwerte.length;
    return [{ stronger, total: bestwerte.length, avgChange: Math.round(avg) }];
  },
});

// Harte Sätze je Muskel in den letzten 28 Tagen bis zum letzten Training
dash.calc('muskeln28', {
  title: 'Harte Sätze je Muskel, 28 Tage',
  description: 'Arbeitssätze der letzten 28 Tage bis zum letzten Training, je Muskel gewichtet: Hauptmuskel 1, mitbeteiligt 0,5. Ohne Aufwärmsätze und Sprungübungen.',
  inputs: ['saetze', 'muskeln'],
  fn: (saetze, muskeln) => {
    if (!saetze.length) return [];
    const A = window.AC;
    const end = saetze.reduce((m, s) => (s.date > m ? s.date : m), saetze[0].date), start = A.addDays(end, -27);
    const map = new Map(), all = new Map();
    for (const m of muskeln) {
      if (!map.has(m.exercise)) map.set(m.exercise, []);
      map.get(m.exercise).push(m);
      all.set(m.muscle, 0);
    }
    for (const s of saetze) {
      if (s.date < start || s.date > end || s.warmup || !(s.reps >= 1)) continue;
      for (const m of map.get(s.exercise) || []) if (!m.plyo) all.set(m.muscle, all.get(m.muscle) + m.share);
    }
    return [...all].map(([muscle, sets]) => ({ muscle, sets: Math.round(sets * 2) / 2 })).sort((a, b) => b.sets - a.sets);
  },
});

dash.calc('muskeltop', {
  title: 'Meist trainierter Muskel',
  description: 'Der Muskel mit den meisten harten Sätzen in den 28 Tagen, und alle Arbeitssätze in dem Zeitraum.',
  inputs: ['muskeln28', 'saetze'],
  fn: (muskeln28, saetze) => {
    if (!muskeln28.length || !saetze.length) return [];
    const A = window.AC;
    const end = saetze.reduce((m, s) => (s.date > m ? s.date : m), saetze[0].date), start = A.addDays(end, -27);
    const total = saetze.filter((s) => s.date >= start && s.date <= end && !s.warmup && s.reps >= 1 && !['Plyo-Liegestütze', 'Medizinball-Slam', 'Box Jumps'].includes(s.exercise)).length;
    return [{ muscle: muskeln28[0].muscle, sets: muskeln28[0].sets, total, range: A.dm(start) + ' bis ' + A.dm(end) }];
  },
});

dash.calc('split', {
  title: 'Sportarten, 90 Tage',
  description: 'Einheiten je Kategorie in den 90 Tagen bis zur letzten Einheit.',
  inputs: ['einheiten'],
  fn: (einheiten) => {
    if (!einheiten.length) return [];
    const A = window.AC, end = einheiten[einheiten.length - 1].date, start = A.addDays(end, -89), c = {};
    for (const e of einheiten) if (e.date >= start) c[e.category] = (c[e.category] || 0) + 1;
    return A.CATS.filter((k) => c[k]).map((k) => ({ category: k, n: c[k] }));
  },
});

dash.calc('hrvAlle', {
  title: 'HRV pro Nacht, alle',
  description: 'Beide HRV-Dateien zusammen, nach Datum.',
  inputs: ['hrv', 'hrv2'],
  fn: (hrv, hrv2) => [...hrv, ...hrv2].sort((a, b) => (a.date < b.date ? -1 : 1)),
});

dash.calc('erholung', {
  title: 'Erholung, letzte Werte',
  description: 'Letzter HRV-Wochenschnitt mit Normalbereich, Ruhepuls und Schlaf im Schnitt der letzten 7 Messungen, Ruhepuls im September.',
  inputs: ['hrvAlle', 'rhr', 'sleep'],
  fn: (hrvAlle, rhr, sleep) => {
    if (!hrvAlle.length || !rhr.length || !sleep.length) return [];
    const A = window.AC, mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const lastNight = [...hrvAlle].reverse().find((h) => h.hrv != null);
    const lastW = [...hrvAlle].reverse().find((h) => h.hrvWeekly != null);
    const r7 = rhr.slice(-7).map((r) => r.restingHr), s7 = sleep.slice(-7);
    const sep = rhr.filter((r) => r.date < '2026-10-01').map((r) => r.restingHr);
    return [{
      hrvDate: A.dm(lastNight.date), hrvWeekly: lastW.hrvWeekly, band: lastW.balancedLow + '–' + lastW.balancedHigh,
      rhrAvg: Math.round(mean(r7)), rhrSep: Math.round(mean(sep)),
      sleepDate: A.dm(sleep[sleep.length - 1].date),
      sleepAvg: Math.round(mean(s7.map((s) => s.sleepHours)) * 10) / 10, scoreAvg: Math.round(mean(s7.map((s) => s.score))),
    }];
  },
});

dash.calc('skisumme', {
  title: 'SuperSkiCard gerechnet',
  description: 'Summe der Tageskarten-Preise deiner Skitage gegen den Kartenpreis von 890 €; Rest in Skitagen zu 60 €.',
  inputs: ['ski'],
  fn: (ski) => {
    const price = 890, saved = Math.round(ski.reduce((s, d) => s + (d.ticketEur || 0), 0) * 100) / 100;
    return [{ days: ski.length, saved, pct: Math.round((saved / price) * 100), left: Math.round((price - saved) * 100) / 100, daysLeft: Math.max(0, Math.ceil((price - saved) / 60)) }];
  },
});

dash.calc('naechstes', {
  title: 'Nächster Trainingstag',
  description: 'Nach dem letzten Push-, Pull- oder Beintag folgt im Wechsel Pull → Push → Beine der nächste; dazu seine Startgewichte aus dem Plan.',
  inputs: ['einheiten', 'plan'],
  fn: (einheiten, plan) => {
    const order = ['Pull', 'Push', 'Beine'];
    const last = [...einheiten].reverse().find((e) => e.category === 'Kraft' && order.some((d) => e.label.startsWith(d)));
    if (!last) return [];
    const lastDay = order.find((d) => last.label.startsWith(d)), next = order[(order.indexOf(lastDay) + 1) % 3];
    const A = window.AC;
    return plan.filter((p) => p.day === next).sort((a, b) => a.order - b.order)
      .map((p) => ({ ...p, after: lastDay + ' am ' + A.dm(last.date) }));
  },
});

// Liste aller Trainings mit Kennzahlen aus den Einzelsätzen (Krafttraining ab 3.11.)
dash.calc('trainings', {
  title: 'Alle Trainings',
  description: 'Jede Einheit, neueste zuerst; bei Krafttrainings mit Übungen, Sätzen und Volumen aus den Einzelsätzen.',
  inputs: ['einheiten', 'saetze'],
  fn: (einheiten, saetze) => {
    const byDate = new Map();
    for (const s of saetze) { if (!byDate.has(s.date)) byDate.set(s.date, []); byDate.get(s.date).push(s); }
    return [...einheiten].reverse().map((e) => {
      const sets = e.category === 'Kraft' ? (byDate.get(e.date) || []) : [];
      const work = sets.filter((s) => !s.warmup && s.reps >= 1);
      const ex = [...new Set(sets.map((s) => s.exercise))];
      const abs = new Set(sets.filter((s) => s.muscle === 'Bauch').map((s) => s.exercise)).size;
      const tags = [...(e.tags || [])];
      if (ex.some((x) => ['Plyo-Liegestütze', 'Medizinball-Slam', 'Box Jumps'].includes(x)) && !tags.includes('Plyo')) tags.unshift('Plyo');
      if (abs >= 2) tags.unshift('Core');
      const top = {};
      for (const s of work) {
        const v = s.kg > 0 ? s.kg * (1 + s.reps / 30) : s.reps / 100, cur = top[s.exercise];
        if (!cur || v > cur[2]) top[s.exercise] = [s.reps, s.kg, v];
      }
      for (const k in top) top[k] = top[k].slice(0, 2);
      const split = /Push/.test(e.label) ? 'Push' : /Pull/.test(e.label) ? 'Pull' : /Beine/.test(e.label) ? 'Beine' : /Core/.test(e.label) ? 'Core' : null;
      return { ...e, tags, split, exList: ex, top, exercises: new Set(sets.map((s) => s.exercise)).size, sets: work.length,
        reps: work.reduce((a, s) => a + s.reps, 0), volumeKg: Math.round(work.reduce((a, s) => a + (s.kg > 0 ? s.kg * s.reps : 0), 0)) };
    });
  },
});
