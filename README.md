# BotLab — Atelier pédagogique Agents IA (Classe de 3ème)

Application web clé-en-main en français pour animer un atelier d'une demi-journée autour des agents IA modernes, avec **séparation stricte Élèves / Animateur** :

- **Espace Élèves (`/` et `/studio`)** : aucun lien visible vers le mode présentateur. Demande uniquement le prénom (+ `WORKSHOP_PIN` si défini), puis ouvre le studio visuel à 6 blocs, les 5 missions guidées, le simulateur A2UI, « Voir sous le capot » et le bouton **« Partager au tableau »** (`POST /api/submissions`).
- **Espace Animateur (`/presenter`, `/presenter/gallery`, `/presenter/studio`)** : protégé par `PRESENTER_PIN` si défini dans `.env`. Donne accès aux **9 slides plein écran** (`←`, `→`, `F`) avec 2 démos live, au **Studio de démonstration**, et à l'onglet **« Bots des élèves »** (`/presenter/gallery`, `GET /api/submissions`, stockage `Map` en RAM limité aux 30 derniers bots) pour ouvrir et crash-tester les bots des élèves en 1 clic au vidéoprojecteur.

## Démarrage rapide en local

```bash
cp .env.example .env
npm install
npm run dev
```

- Frontend Vite : `http://localhost:5173`
- Backend Express : `http://localhost:3000`
- Sans `GEMINI_API_KEY`, BotLab bascule automatiquement en **Mode Démo locale** crédible afin que l'atelier ne plante jamais en direct.

## Déploiement Docker (VPS / Reverse Proxy)

```bash
cp .env.example .env
# Optionnel : renseigner GEMINI_API_KEY, WORKSHOP_PIN et PRESENTER_PIN dans .env
docker compose up --build -d
```

L'application est servie sur un seul port (`3000` par défaut) avec healthcheck `GET /api/health`.
