# Sprint 01 · Visual Prototype

Il ramo parte da `origin/references`, che contiene il kit e i due mockup. I PNG sono stati spostati in `references/` senza alterarli. La home allievo mostra la lezione di sabato 12 dicembre alle 10:00, perciò quell’orario è occupato nel calendario demo. Per il confronto visivo della selezione è stato usato lo slot delle 11:30.

- `apps/web/src/main.tsx` contiene le pagine e i percorsi. `styles.css` adatta la composizione mobile al tablet e al desktop. `art.tsx` contiene il campo serigrafico e i simboli SVG originali, ispirati alla tavola.
- `apps/web/src/demo.ts` contiene il calendario dimostrativo di dicembre 2026, il portafoglio famiglia espresso in minuti, la transizione di prenotazione e l’export ICS. Il saldo deriva dalle prenotazioni salvate insieme al calendario nello stesso record. Web Locks serializza la scrittura tra schede sui browser compatibili. Il coordinamento tra utenti e dispositivi arriverà con il backend.
- `apps/web/public/` e `vite.config.ts` contengono manifest, icone, licenze OFL 1.1 e service worker generato con gli asset effettivi della build. I font sono serviti localmente.
- `apps/web/src/demo.test.ts` verifica il consumo una tantum, gli orari occupati e il saldo a zero. `apps/web/tests/browser.mjs` ripete i controlli funzionali e acquisisce le schermate a 390 e 1440 px.

L’area allievo usa un profilo attivo di esempio. Le gift card e i pacchetti sono consultabili. Il checkout senza crediti simula la conferma di una singola lezione; acquisto, riscatto, notifiche e modifiche reali sono rinviati. Il percorso maltempo mostra il relativo scenario dimostrativo. L’assistente offre soltanto azioni preimpostate. I recapiti e i testi legali sono in attesa di validazione.

Il confronto visivo si concentra su composizione, gerarchia e iconografia delle tre schermate approvate. Il campo è stato ridisegnato come vettoriale serigrafico e la prenotazione include l’azione per scegliere un familiare, oltre ai controlli richiesti dal concept. Il collaudo su dispositivo fisico resta da fare durante la revisione del prototipo.

## Esito del collaudo

Lint, typecheck, tre test di dominio e build completati. Chromium ha verificato le tre schermate principali a 320, 375, 390, 430, 768 e 1440 px, senza overflow orizzontale. A 390 e 1440 px, axe non ha rilevato violazioni nei controlli automatizzati configurati. Sono stati verificati tastiera, prenotazione per un familiare, rifiuto del tentativo ripetuto, saldo e calendario, download ICS, assistente, lista d’attesa, reset e blocco della conferma offline. La build emette avvisi sulle direttive `use client` di React Router; il collaudo è stato eseguito sulla build risultante.
