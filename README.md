# ChiloCalo

Diario alimentare personale: obiettivo calorico, pasti, allenamenti, acqua, peso e stima dei piatti da foto con la tua chiave API (Gemini o Claude). Nessun server e nessuna dipendenza.

## Pubblicarla su GitHub Pages

1. Crea un repository e carica il **contenuto** di questa cartella (`index.html` deve stare nella radice).
2. In **Settings → Pages** scegli **Deploy from a branch**, poi `main` e `/ (root)`.
3. Dopo qualche minuto l'app è su `https://<utente>.github.io/<repository>/`.

## Provarla sul computer

`python3 -m http.server 8765`, poi apri <http://localhost:8765>. Aprire `index.html` con un doppio clic non funziona.

## Dati e chiave

- Tutto resta nel `localStorage` del browser. La chiave non è nel codice né nei backup.
- Tutti i siti sotto lo stesso `<utente>.github.io` condividono il `localStorage`: non pubblicare lì codice di cui non ti fidi, oppure usa un dominio dedicato.
- La Content Security Policy in `index.html` consente connessioni solo ai due fornitori IA.

## Note

I valori degli alimenti in `js/foods.js` sono medie indicative. L'app non sostituisce un medico o un nutrizionista.
