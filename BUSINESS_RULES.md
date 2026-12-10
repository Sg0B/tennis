# Regole commerciali · Sprint 02.1

## Tariffa e pagamenti demo

Una lezione ordinaria dura 60 minuti in campo coperto. Parte da 30 € o 30 crediti. Il costo iniziale del campo è 5 €/ora. L'allievo sceglie un solo metodo. Una Palla Break è una disponibilità con sconto percentuale, acquistabile soltanto con pagamento diretto e senza codici. Tutti i pagamenti e i rimborsi sono simulati.

## Wallet

Un credito nominale equivale a 1 € di tariffa ordinaria. Importi e crediti sono interi in centesimi. Il wallet demo è condiviso dai due profili familiari. Il saldo deriva da accrediti e addebiti registrati, incluse scadenze e rettifiche. Gli addebiti utilizzano prima i lotti in scadenza, poi l'ordine di emissione. Ogni addebito conserva le frazioni originarie di quantità e valore. L'arrotondamento del valore viene fatto al centesimo sulla frazione addebitata, mantenendo la differenza nel lotto residuo.

Un pacchetto da 250 € per 300 crediti genera un incasso di 250 €, 250 crediti acquistati e 50 crediti bonus. Un omaggio ha valore economico zero. I lotti conservano la data di scadenza inclusiva. Un lotto scaduto non è spendibile. Nel prototipo la scadenza viene registrata al primo accesso utile e consolidata al successivo salvataggio.

## Pacchetti e promozioni

Prezzi, crediti, finestre di vendita, destinatari e limiti sono configurabili. L'invito privato passa per un URL specifico e, se indicato, un profilo demo. Il browser contiene l'intero dataset e il collegamento non costituisce un controllo di sicurezza. I limiti globali e per profilo sono verificati anche al salvataggio. Le promozioni si applicano in ordine di inserimento, tutte devono consentire la cumulabilità quando sono presenti più codici. Le percentuali si applicano al prezzo via via ridotto. I bonus in crediti non riducono il totale in euro. Il primo acquisto si riferisce ai pagamenti registrati per profilo. Nel dataset demo Marco rappresenta un profilo già esistente e Giulia un nuovo profilo finché non acquista. La disponibilità temporale usa il giorno corrente in Europa/Roma.

## Annullamenti e rimborsi

Per un annullamento imputato all'insegnante o a forza maggiore, un pagamento in crediti restituisce esattamente i lotti consumati, ripristinando valore e scadenza. Un pagamento diretto resta in attesa di una scelta esplicita sul dettaglio allievo. Il rimborso monetario restituisce per intero il pagato e conserva la commissione originaria nella cassa. Il rimborso wallet accredita il pagato. Per Palla Break aggiunge il bonus configurato (inizialmente 10%), fino alla tariffa ordinaria salvata con la prenotazione. Pagato e bonus sono due movimenti distinti. Riprogrammazione concordata e rimborsi sono alternative che chiudono la richiesta. L'annullamento dell'allievo registra motivo e stato senza applicare condizioni di rimborso ancora da definire.

## Cassa

La vendita di crediti registra liquidità una volta sola. Una lezione completata attribuisce ricavo pari al pagamento diretto o al valore economico dei lotti utilizzati. I costi campo sono salvati con la prenotazione. Le commissioni demo sono stimate all'incasso con i parametri correnti, inizialmente 1,5% + 0,25 €. Le commissioni e i costi del periodo concorrono al margine operativo stimato, distinto dalla liquidità e dall'utile fiscale. La simulazione dei pacchetti divide i crediti per la tariffa ordinaria, poi detrae il costo campo delle lezioni equivalenti e la commissione. La soglia minima genera un avviso indicativo. Le spese manuali possono ripetersi ogni mese, usando l'ultimo giorno dei mesi più corti.
