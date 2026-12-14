# ViralBoost AI

## Lancer en local
1. Installer Node.js 18+
2. `npm install`
3. Copier `.env.example` en `.env` et y mettre la clé OpenAI
4. `npm start` puis ouvrir http://localhost:3000

## Mettre en ligne (Render, exemple)
1. Envoyer le dossier sur GitHub (le fichier `.env` est ignoré automatiquement)
2. Render > New > Web Service > choisir le dépôt
3. Build command : `npm install` — Start command : `npm start`
4. Onglet Environment : ajouter `OPENAI_API_KEY` (et `OPENAI_MODEL` si besoin)
5. Settings > Custom Domains : ajouter `viralboost.app` et copier les enregistrements DNS chez le registrar

## Sécurité
- La clé ne quitte jamais le serveur.
- Fixez une limite de dépense mensuelle dans le tableau de bord OpenAI.
- Limite intégrée : 10 demandes/minute par visiteur.
