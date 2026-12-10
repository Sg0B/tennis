# Ci vediamo in campo — Development Kit
Versione 0.1.0-alpha · 10 dicembre 2026

Progetto per una maestra di tennis a Piancastagnaio. Nome commerciale ancora da definire.
Questo kit è la fonte iniziale delle specifiche, non un'applicazione già sviluppata.

## Avvio
1. Copiare il contenuto nella radice del repository GitHub dedicato.
2. Aprire il repository in Codex e fornire `CODEX_START.md`.
3. Realizzare lo sprint 01 con dati fittizi, senza servizi a pagamento.
4. Approvare il prototipo mobile prima del backend e del deploy.

## Documenti
- PRD.md: requisiti e criteri funzionali.
- DESIGN_SYSTEM.md: identità visiva e componenti.
- COPY.md: testi e microcopy.
- ARCHITECTURE.md: architettura, dati e sicurezza.
- ROADMAP.md: sprint e collaudo.
- AGENTS.md: istruzioni permanenti per gli agenti.
- CODEX_START.md: prompt di avvio.
- references/: due immagini approvate, riferimento visivo vincolante.

In caso di conflitto: requisiti espliciti del PRD prevalgono sui dettagli dimostrativi delle immagini. Non interpretare i dati fittizi come dati reali.

## Sprint 01 · Avvio locale

Richiede Node.js 20.19+ o 22.12+ e npm.

```sh
npm ci
npm run dev
```

Apri l’indirizzo indicato da Vite. La home allievo è disponibile su `/allievo` e la prenotazione su `/prenota`. Il profilo demo parte con 3 ore residue. Da **Profilo e famiglia → Reset demo** puoi ripristinare prenotazioni, crediti e iscrizioni iniziali.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run preview -- --port 3000 --strictPort
```

Con la preview in esecuzione, lancia il collaudo browser in un altro terminale. Installa Chromium con `npx playwright install chromium` oppure imposta `TENNIS_CHROMIUM` al percorso del browser di sistema. Gli screenshot sono scritti in `test-results/`.

```sh
npm run test:browser
```

Per collaudare il service worker usa la build con `npm run preview`. La shell è navigabile offline dopo il primo caricamento. La conferma di prenotazione e l’iscrizione alla lista d’attesa richiedono connettività, anche se in questo sprint i dati rimangono nel browser.

## Sprint 02 · Area insegnante demo

Apri `/admin` per provare agenda, formule, profili e maltempo. Le modifiche si riflettono nell’area allievo dello stesso browser. Vedi [la guida dello Sprint 02](docs/sprint-02.md) per i limiti e i passaggi di build statica.

## Sprint 02.1 · Wallet e gestione commerciale

Apri `/admin` per l'area insegnante e `/crediti` per il wallet allievo. Vedi [BUSINESS_RULES.md](BUSINESS_RULES.md) per il comportamento demo. Per il test con motore WebKit e profilo iPhone, installa le dipendenze WebKit di Playwright e avvia `TENNIS_WEBKIT=1 npm run test:browser` con la preview in esecuzione.
