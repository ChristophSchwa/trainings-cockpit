# Trainings-Cockpit

Christophs Trainings-Dashboard: Kraft, Muskelkarte, Wochen, Kalender, Erholung und Skitage.

Die Seite ist öffentlich, die Daten nicht: `data/bundle.enc.json` ist verschlüsselt
(AES-256-GCM, der Schlüssel dazu mit RSA-OAEP-3072 verschlossen). Den privaten Schlüssel
gibt es nur verschlossen mit dem Passwort (`keys/private.enc.json`, PBKDF2-SHA-256,
600 000 Runden). Entschlüsselt wird ausschließlich im Browser.

- `index.html` – das Dashboard
- `setup.html` – einmalig: Schlüssel mit eigenem Passwort erzeugen
- `tools/encrypt.mjs` – Daten mit dem öffentlichen Schlüssel verschlüsseln (braucht kein Passwort)

**Nie ins Repo:** Klartext-Daten, Passwörter, ungeschützte private Schlüssel.

Bei jeder Änderung an Skripten oder Styles die Versionsnummer `?v=…` in `index.html` erhöhen,
damit Browser nicht alte Dateien aus dem Zwischenspeicher nehmen.
