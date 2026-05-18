# VOOLUA – PRD

## Original Problem Statement
Aplicativo web completo de gerenciamento de rotina gamificado com foco em metas pessoais e evolução validada por outras pessoas. Diferencial: evolução real, grupos sociais, julgamento coletivo de metas, ranking, provas reais. Tema dark neon premium. Stack: React + FastAPI + MongoDB + JWT real (bcrypt). Mobile-first.

## Architecture
- **Frontend**: React 19 + react-router-dom + Tailwind + Recharts + sonner toasts + lucide-react. Auth via Bearer in `Authorization` header (localStorage `voolua_token` + `voolua_refresh`), with httpOnly cookies fallback.
- **Backend**: FastAPI + motor (MongoDB async). JWT (PyJWT) + bcrypt. All routes under `/api`.
- **DB**: MongoDB collections — users, goals, groups, invites, messages, xp_logs, login_attempts. UUID `id` fields, `_id` never returned.

## Personas
- Pessoa em busca de evolução pessoal (foco, treino, leitura, estudo).
- Grupos fechados de amigos que se cobram mutuamente com provas reais.

## Implemented (2026-02)
- JWT real auth (register/login/me/refresh/logout) with bcrypt, brute-force lockout, admin seed.
- Goal CRUD + daily progress + XP + auto-leveling + streak.
- Groups + invites (shareable link `/join/:code`) + chat with image proofs.
- Voting/judgment on proofs (≥3 votes majority → approved/rejected; approved grants +50 XP bonus).
- Ranking global, stats screen with 14-day XP + completed charts.
- Profile (name/avatar), Config (notif/privacy toggles, change password, export JSON, clear cache, delete account, logout).
- Bottom nav persistent across main screens, hidden inside group chat.
- Mobile-first dark neon UI (#050505 bg, #111 cards, neon green/blue/purple/pink, glow shadows, 18px radius, 200ms transitions, Outfit + Inter fonts).

## Test Credentials
- Admin seeded: `admin@voolua.app` / `Voolua@2026`

## Backlog
- **P1**: Native push notifications, email verification, password reset flow UI, group join requests/approval, weekly summary card, achievements with thresholds.
- **P2**: Comments on proofs, group leaderboard, group categories/filters, dark/light theme switch, PWA install + offline cache, image compression server-side.
- **P3**: Streak freezes, weekly challenges, friend system outside groups.

## Backend Endpoints
Auth: register, login, logout, me, refresh.
Users: me (patch), me/password, export, ranking, me/stats, me (delete).
Goals: list/create/patch/delete, progress, uncomplete.
Groups: list/create/get/delete/leave, invites (list/create), invites/:code (info/accept).
Messages: list, send, vote.
