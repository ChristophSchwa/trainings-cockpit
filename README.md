# Trainings-Cockpit

Christophs Cockpit: Training (Kraft, Muskelkarte, Wochen, Kalender, Erholung, Skitage) und Planer (Termine, To-dos, Uni-Abgaben, Dienste).

Die Seite ist öffentlich, die Daten nicht: `data/bundle.enc.json` ist verschlüsselt
(AES-256-GCM, der Schlüssel dazu mit RSA-OAEP-3072 verschlossen). Den privaten Schlüssel
gibt es nur verschlossen mit dem Passwort (`keys/private.enc.json`, PBKDF2-SHA-256,
600 000 Runden). Entschlüsselt wird ausschließlich im Browser.

- `index.html` – das Dashboard
- `setup.html` – einmalig: Schlüssel mit eigenem Passwort erzeugen
- `tools/encrypt.mjs` – Daten mit dem öffentlichen Schlüssel verschlüsseln (braucht kein Passwort)
- `tools/nachtrag.mjs` – einen verschlüsselten Nachtrag anlegen (siehe unten)

## Nachträge

Neue Daten kommen nicht mehr in `bundle.enc.json`, sondern als eigene verschlüsselte Dateien
unter `data/nachtraege/`, aufgelistet in `data/nachtraege.json`. Der Browser entschlüsselt
den Grundbestand und wendet danach jeden Nachtrag der Reihe nach an. So braucht niemand den
Klartext des Grundbestands, um etwas hinzuzufügen.

```
node tools/nachtrag.mjs nachtrag.json
```

`nachtrag.json` hat die Form `{"ops": [...]}`. Schritte:
- `{"upsert": "ski", "key": ["date"], "rows": [...]}` – Zeilen einfügen oder ersetzen (gleicher Schlüssel)
- `{"remove": "ski", "key": ["date"], "rows": [{"date": "…"}]}` – Zeilen entfernen
- `{"replace": "termine", "rows": [...]}` – ganzen Datensatz ersetzen (z. B. Stand vom iPhone)
- `{"merge": "meta", "data": {...}}` – Felder eines Objekts setzen

## Planer

- `termine` und `todos_iphone` kommen vom iPhone (Kalender, Erinnerungen) über Nachträge.
- Eigene Einträge liegen verschlüsselt in `data/planer.enc.json`. Der Browser schreibt sie
  über die GitHub-API, mit einem Fine-grained Token nur für dieses Repo (Contents: Read and write).
  Das Token liegt verschlüsselt auf dem Gerät und nie im Repo.

**Nie ins Repo:** Klartext-Daten, Passwörter, ungeschützte private Schlüssel.

Bei jeder Änderung an Skripten oder Styles die Versionsnummer `?v=…` in `index.html` erhöhen,
damit Browser nicht alte Dateien aus dem Zwischenspeicher nehmen.
