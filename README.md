# Multe Castel 26/27

App per la gestione delle multe della squadra, collegata a Supabase.

## Struttura (semplificata, una sola sottocartella)
- File di configurazione nella cartella principale
- Tutto il codice dentro `src/` (nessun'altra sottocartella)

## Deploy — 2 upload, niente di più

1. Vai su `github.com/TUO-USERNAME/multe-castel/upload/main/` → carica TUTTI i file della cartella principale (quelli NON dentro `src`): `package.json`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `netlify.toml`, `.gitignore`, `.env.example`, `README.md` → Commit changes

2. Vai su `github.com/TUO-USERNAME/multe-castel/upload/main/src` → seleziona e carica TUTTI i file dentro la cartella `src` (14 file, incluse le due immagini) in un colpo solo → Commit changes

Fatto. Poi collega Netlify come sempre (Import from Git → seleziona il repository → aggiungi le variabili d'ambiente → Deploy).

## Icone Home Screen

Il logo rosso viene usato quando si salva la vista giocatore, quello bianco con "ADMIN" quando si salva `/admin`. L'app cambia automaticamente l'icona attiva in base alla pagina aperta.

## Aggiungere al Home Screen (iPhone)

Per avere due icone separate (una per l'admin, una per il giocatore):
1. Apri il sito su Safari all'indirizzo principale (es. `tuosito.netlify.app`) → Condividi → "Aggiungi a Home"
2. Apri di nuovo Safari, vai su `tuosito.netlify.app/admin` → Condividi → "Aggiungi a Home"
3. In entrambi i casi, prima di confermare, puoi rinominare l'icona (es. "Multe" e "Multe Admin") per distinguerle a colpo d'occhio, dato che di default useranno lo stesso nome.

## Sviluppo locale (opzionale, da computer)
```
npm install
cp .env.example .env
npm run dev
```

## Cosa manca ancora (prossimi step)
- Notifica push automatica l'ultimo giovedì del mese (richiede una Supabase Edge Function + cron, non ancora implementata — al momento c'è solo il pulsante di notifica manuale che mostra un messaggio di conferma senza inviare nulla davvero)
- Invio effettivo di notifiche push (serve un servizio come OneSignal o le Web Push API)
