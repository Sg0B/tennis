# Sprint 02.1 · Consegna

La base è Sprint 02, commit `ef1c945`. Restano disponibili le schermate pubbliche, l'assistente allievo a menu, famiglia, lista d'attesa, notifiche demo, ICS, PWA e reset. La gestione maltempo passa al dettaglio della lezione. La navigazione allievo è condivisa a livello di route, mentre l'area insegnante ha cinque destinazioni persistenti.

## Percorsi

- `/admin`: dashboard e suggerimenti operativi. `/admin/calendario`: disponibilità, corsi, blocchi, ricorrenze e Palla Break. `/admin/lezioni`: storico, profili e dettaglio. `/admin/coach`: simulazioni e collegamenti alle azioni manuali. `/admin/cassa`: liquidità, margini, catalogo, promozioni, wallet e costi.
- `/crediti`: saldo indicativo e catalogo. `/movimenti`: registro semplificato. `/acquista/:id`: checkout demo. `/invito/:id`: checkout di un'offerta privata. `/gift-card`: acquisto e riscatto nello stesso browser. `/score`: storico lezioni, incluse richieste di rimborso.

## Verifiche

- `npm run lint`, `npm run typecheck`, `npm test` (15 test di dominio) e `npm run build` superati. Vite segnala le direttive `use client` di React Router durante la build.
- Chromium a 320, 375, 390, 430, 768 e 1440 px, controlli axe a 390 e 1440 px sulle schermate campionate. Verifiche desktop e mobile con screenshot e test da interfaccia.
- WebKit Linux con profilo iPhone 13 a 390 px. Testate larghezze dei campi, navigazione persistente, disponibilità nelle tre viste, checkout Performance, consumo wallet, Palla Break, rimborso e ricaricamento. Questo collaudo emula il profilo iPhone. Resta la prova su Safari iOS fisico, inclusi tastiera e barra del browser.
- Il collaudo automatico crea un'offerta da tre acquisti, rifiuta il quarto e invalida il codice monouso. I test di dominio coprono rimborsi alternativi, cap, conservazione dei lotti e delle commissioni e assenza di doppio incasso.

Le operazioni, incluse gift card e inviti, hanno effetto soltanto sui dati locali. Senza autenticazione reale, l'admin e le offerte private non garantiscono riservatezza. La politica per le cancellazioni allievo rimane una bozza configurabile. Il Coach è deterministico e mostra proposte, senza modifiche automatiche. Nessun deploy effettuato.
