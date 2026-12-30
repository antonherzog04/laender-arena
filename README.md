# Lottis Länder-Arena

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/antonherzog04/laender-arena)

Hochkant-Spiel (9:16, 1080 × 1920) für TikTok LIVE mit Phaser 3. Ohne Server eine Demo mit simulierten Geschenken, mit Server zählen echte TikTok-Geschenke.

## Starten

`index.html` im Browser öffnen, oder im Ordner einen kleinen Server starten:

```bash
npx serve .
```

| Adresse | Ansicht |
|---|---|
| `index.html` | Spiel und Dashboard |
| `index.html#spiel` | nur das Spiel, für die Fensteraufnahme |
| `index.html#dashboard` | nur das Dashboard, steuert ein `#spiel`-Fenster im selben Browser (über den Server geöffnet) |

Das Spielfenster muss sichtbar bleiben: Browser bremsen verdeckte Tabs.

## Regeln

- Jedes Geschenk gehört zu einem Land. Es bringt dessen Kämpfer in die Arena oder gibt ihm Leben (Leben der Stufe × Anzahl) und löst die Aktion seiner Stufe aus.
- Die Kämpfer greifen den nächsten Gegner an, mit Blasenpistolen oder im Nahkampf (Dashboard). Ein Treffer kostet 1 Leben, dazu 1 je 20 Leben des Angreifers. Schläge können geblockt werden. Nach einem Geschenk ist der Kämpfer kurz geschützt.
- Bei 0 Leben scheidet das Land aus. Ein neues Geschenk bringt es zurück.
- Der Countdown startet mit dem ersten Land. Ist es allein, läuft die Zeit weiter und es gewinnt. Hai (Sieg über ihn: +5 Leben) und Zufallsländer gibt es in der Demo, im Dashboard einstellbar.
- Bei 0:00 gewinnt das Land mit den meisten Leben. Es bleibt als Champion mit 1 Leben in der nächsten Runde. Jeder Rundensieg wird dem Land dauerhaft gutgeschrieben (Zahl an der Flagge, im Browser gespeichert).
- Geschenke während Pause oder Siegerehrung zählen, sobald weitergespielt wird.
- Geschenke ohne Zuordnung zählen als kleines Geschenk für das Land, das der Zuschauer zuletzt im Kommentar genannt hat, sonst für das schwächste Land in der Arena.

## Musik

`js/music.js` spielt durchgehend die Hymne des führenden Landes, bei der Siegerehrung die des Siegers. Gewechselt wird sofort mit der Führung; eine Mindestspielzeit ist einstellbar. Jede Hymne geht dort weiter, wo sie zuletzt war. Browser verlangen einmal einen Tipp, bevor Ton kommt.

Aufnahmen: United States Navy Band, https://archive.org/details/us-navy-band-national-anthems-public-domain (dort als gemeinfrei markiert), in Lautstärke angeglichen.

## Events (`js/bus.js`)

| Eingang | Daten |
|---|---|
| `gift` | `{ user, gift, count }` |
| `chat` | `{ user, text }` |
| `cmd:pause`, `cmd:end`, `cmd:restart`, `cmd:resetwins` | – |
| `config` | vollständige Konfiguration |
| `follow` | `{ user, id }`, zählt je `id` einmal |
| `likes` | `{ total, room }`, Gesamtstand des Lives |
| `fight` | `{ a, b, shot }`, meldet die Szene bei Berührung oder Blasentreffer von a auf b |

| Ausgang | Daten |
|---|---|
| `round:start` | `{ round, champion }` |
| `round:go` | `{ round }`, Countdown läuft |
| `round:tick` | `{ round, phase, left, alone }` |
| `round:end` | `{ round, winner, points, wins, fan }` |
| `round:pause` | `{ paused }` |
| `enter` / `out` | Kämpfer kommt / `{ team, by }` |
| `state` | `{ fighters: [{ id, hp, max, wins }] }` |
| `wins` | `{ wins: { DE: 3 } }` |
| `bonus` | `{ kind: 'follow' oder 'likes', teams, points, user, total }` |
| `visit` | `{ user, team }`, Land kam durch einen Kommentar |
| `captain` | `{ team, user, old }`, neuer bester Helfer eines Landes |
| `wish` | `{ team, old }`, Wunschland ersetzt ein Land in der Tabelle |
| `finale` | `{ factor }`, Endspurt beginnt, Geschenke zählen doppelt |
| `taps` | `[{ user, count }]`, neue Likes je Zuschauer (Eingang) |
| `welcome` | `{ user }`, neuer Zuschauer (Eingang) |
| `likes:state` | `{ total, now, every }` |
| `blow` | `{ a, b, hits }` |
| `action` | `{ user, gift, icon, tier, action, count, team, points, hits, ms }` |
| `join` | `{ user, team }` |

Test in der Browser-Konsole: `arena.bus.emit('gift', { user: 'Mia', gift: 'Rose', count: 5 })`

## Dateien

- `js/config.js`: Teams, Aktionen, Standardwerte
- `js/engine.js`: Regeln ohne Grafik, Tests mit `node --test test/engine.test.js`
- `js/scene.js`, `js/mascot.js`, `js/art.js`: Phaser-Szene, Lotti, alle Grafiken
- `js/sim.js`: simulierte Zuschauer
- `js/dashboard.js`, `js/main.js`: Bedienung und Start

## Echte TikTok-Verbindung

`npm install`, dann `TIKTOK_USER=deinname npm start` und `http://localhost:8080` öffnen (Node 22 oder neuer).

- `server/server.mjs` liefert das Spiel aus und schickt `gift`, `chat`, `follow` und `likes` per WebSocket. `js/live.js` gibt sie auf den Bus.
- Der Server verbindet sich nur mit TikTok, solange ein Spielfenster offen ist, und versucht es von selbst neu, bis du live bist.
- Bei Geschenkserien zählt nur der Zuwachs. Nach einem Verbindungsabbruch werden verpasste Geschenke nachgeliefert (die letzten 500, solange der Server läuft).
- Bilder, Namen und Preise kommen aus der Geschenkliste des Lives. Nicht zugeordnete Geschenke zählen nach ihrem Preis: 10 Coins sind 1 Leben, mindestens der Wert ihrer Stufe.
- Das Spiel fordert im Bild nie zu Geschenken, Likes oder Follows auf, weil TikTok das als Verstoß wertet. Boni dafür sind im echten Live aus.
- Wer schenkt oder sein Land schreibt, erscheint mit seinem TikTok-Profilbild auf dem Ball. Das Bild lädt nur das Spielfenster, der Server speichert es nicht. Im Dashboard abschaltbar.
- Mit Verbindung ist die Simulation immer aus. Länder kommen dann nur durch Kommentare, Geschenke, Follows und Likes; Hai und Zufallsländer lassen sich im Dashboard wieder einschalten.

**Render (kostenloser Tarif):** Repository verbinden, `render.yaml` wird erkannt, `TIKTOK_USER` eintragen. `EULER_API_KEY` ist freiwillig und lässt sich später unter Environment ergänzen.

Die Bibliothek `tiktok-live-connector` ist inoffiziell und steht unter AGPL-3.0: Wer den Server öffentlich betreibt, muss den Nutzern den Quellcode anbieten, zum Beispiel über ein öffentliches Repository.

## Zweites Spiel: Snake, Apfel oder Bombe

Adresse mit Server: `/snake`. Der Hintergrund ist schwarz und unten bleibt Platz für den TikTok-Chat; Tablets im Hochformat zeigen einen größeren Ausschnitt, Tippen schaltet Vollbild ein. `/snake#ruhig` zeigt statt Geschenktabelle und Regeln nur den Spielstand, `/snake#tabelle` behält die Geschenktabelle und lässt nur die Regeln weg. Die Schlange spielt von selbst und läuft nie in sich hinein (Rundweg durch alle Felder mit sicheren Abkürzungen, siehe `js/snake-engine.js`).

- Beitritte, Kommentare, Likes, Follows und Geschenke erscheinen als kurze Einblendung über dem Feld. Die gezeichnete Gamer-Figur (`js/snake-gamer.js`) freut sich über Geschenke und Follows und erschrickt bei Bomben. Mit `chatPlay.on: true` bringt der Kommentar „Apfel“ zwei Äpfel und „Bombe“ eine Bombe (je Zuschauer alle 8 Sekunden), und statt der Geschenktabelle stehen diese beiden Wörter im Bild. Standard ist aus. Likes (je 20 ein Apfel) und Follows (20 Äpfel) füttern die Schlange. Geschenke bringen viele Äpfel oder Bomben.
- Wer Äpfel bringt, wird mit Profilbild Teil der Schlange. Bomben liegen wie Äpfel auf dem Feld; sammelt die Schlange eine ein, verliert sie ein Stück vom Schwanz. Bestenlisten zeigen Helfer und Saboteure des laufenden Lives.
- Äpfel aus Likes und Follows sind blau. Volles Feld: ein Win. Zu kurze Schlange nach einer Bombe: ein Loss. Alle Werte stehen in `SNAKE` am Ende von `js/snake-engine.js`.
- Über dem Feld stehen die Regeln für Likes und Follows. Der Hinweis „Doppelt tippen“ (`tapTip.on`) ist ausgeschaltet. TikTok kann beides als Aufforderung zu künstlicher Interaktion werten; `showRules: false` in `SNAKE` blendet die Regeln aus.
