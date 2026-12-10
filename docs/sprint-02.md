# Sprint 02 · Prototipo area insegnante

Apri `/admin`. L’agenda ha viste giorno, settimana e mese. Puoi pubblicare orari da 60 minuti, inserire corsi del circolo e blocchi personali, creare serie settimanali fino a 13 settimane, modificare una serie o rimuovere una singola occorrenza. I blocchi nascondono gli orari sovrapposti nell’area allievo. Gli eventi con prenotazioni sono protetti dalle modifiche che le invaliderebbero.

Da **Formule** puoi cambiare i tre prezzi demo e la visibilità di pacchetto e gift card. **Allievi** permette di aggiornare i nomi dei due profili demo. **Maltempo** consente di selezionare più lezioni, verificare il riepilogo e confermare l’annullamento. I crediti vengono ripristinati una sola volta e gli orari annullati restano bloccati. Gli allievi vedono gli annullamenti nello score e nei dettagli della lezione. Non avvengono movimenti di denaro.

I dati sono fittizi, persistono nel browser e si riflettono nell’area allievo della stessa origine e dello stesso profilo browser. Entrando da un altro dispositivo si vedono i dati iniziali. **Profilo e famiglia → Reset demo** ripristina anche le impostazioni dell’area insegnante. L’area admin demo è accessibile senza login. Su staging si può proteggere l’intero sito a livello web server. Autenticazione, ruoli, dati condivisi, notifiche reali e incassi richiedono il backend.

## Build statica

```sh
npm ci
npm run build
```

La cartella `apps/web/dist` contiene la build completa. Carica tutto il suo contenuto nella root del sito. Mantieni il fallback SPA del server a `/index.html`, necessario per aprire o ricaricare `/admin`. Dopo l’aggiornamento chiudi eventuali schede della vecchia versione e riapri il sito per consentire al nuovo service worker di attivarsi.

## Verifiche

`npm run lint`, `npm run typecheck`, `npm test`, `npm run build` e `npm run test:browser` con Chromium. Il collaudo browser copre pubblicazione, prenotazione, tariffe, anteprima e conferma del maltempo, ripristino del credito, accessibilità automatizzata e regressioni Sprint 01.
