# Pour Duel

A head-to-head pouring strategy game with Solo AI and online friend duels, inspired by the viral gatorade pouring game.

## Live app
https://pour-duel.hatchable.site

## Stack
- Static HTML, CSS and JavaScript frontend
- Hatchable serverless API routes
- PostgreSQL persistence for player profiles, progress, friend requests, matches and feedback
- Hatchable authentication and realtime events

## Deploy
This source is hosted on Hatchable. The `migrations/`, `api/`, and `public/` directories are deployed through the Hatchable project console.

## Feedback
Players can submit suggestions at `/feedback.html`. The project owner can review submissions at `/admin-feedback.html`; access is enforced by the admin-only API route.
