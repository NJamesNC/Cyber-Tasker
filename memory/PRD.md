# NeonNexus - Cyberpunk Task Manager PRD

## Overview
A Notion-style task manager with a cyberpunk aesthetic featuring neon pink/cyan colors, gamification elements, and Google OAuth authentication.

## User Personas
1. **Digital Warriors** - Productivity-focused users who appreciate gamification
2. **Cyberpunk Enthusiasts** - Users who love sci-fi aesthetics
3. **Goal-Oriented Professionals** - Users who want visual rewards for task completion

## Core Requirements (Static)
- Task CRUD operations (add, edit, complete, delete)
- Categories/tags management (preset + custom)
- Priority levels (Low, Medium, High, Urgent)
- Due dates with calendar picker
- Alarm/notification system (in-app sound + visual + browser push)
- Achievement system (XP, levels, badges, streaks)
- Dashboard with task status overview
- Google OAuth login (Emergent-managed)

## What's Been Implemented (Feb 2026)

### Phase 1 - MVP
- [x] User authentication with Emergent Google OAuth
- [x] Session management with httpOnly cookies
- [x] Task CRUD endpoints (/api/tasks)
- [x] Category management (/api/categories)
- [x] User stats endpoint (/api/stats)
- [x] Achievements system (/api/achievements)
- [x] XP/Level calculation system
- [x] Streak tracking system
- [x] Badge unlocking logic
- [x] Cyberpunk UI with neon glow effects
- [x] In-app alarm notifications with sound

### Phase 2 - Enhancements (Latest)
- [x] **Mobile Responsive Design** - Full mobile optimization at 390px+ viewports
- [x] **Task Search** - Search tasks by title and description
- [x] **Task Filters** - Filter by category and priority
- [x] **Recurring Tasks** - Daily, weekly, monthly recurrence options
- [x] **Browser Push Notifications** - Native browser notifications for alarms
- [x] **Daily Mission Bonus** - Bonus XP (50 base + 10 per task) for completing all daily tasks
- [x] **Daily Champion Badge** - New achievement for completing daily missions

### Technical Stack
- **Frontend**: React + Tailwind CSS + Shadcn/UI
- **Backend**: FastAPI + MongoDB
- **Auth**: Emergent Google OAuth
- **Fonts**: Orbitron (headings), Rajdhani (body), Share Tech Mono (code)

### Design System
- Custom CSS with neon glow effects
- Sharp/angled clip-path styling
- Scanline overlay effects
- Colors: Pink (#ff00ff), Cyan (#00ffff), Yellow (#fcee0a)

## API Endpoints

### Auth
- `POST /api/auth/session` - Exchange session_id for token
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout user

### Tasks
- `GET /api/tasks` - List tasks (supports ?search, ?category_id, ?priority filters)
- `POST /api/tasks` - Create task (includes recurrence field)
- `PUT /api/tasks/{id}` - Update task (auto-creates next recurring instance)
- `DELETE /api/tasks/{id}` - Delete task

### Categories
- `GET /api/categories` - List user categories
- `POST /api/categories` - Create category
- `DELETE /api/categories/{id}` - Delete category

### Stats & Achievements
- `GET /api/stats` - Get user stats (includes daily_bonus_available)
- `GET /api/achievements` - Get all achievements with unlock status
- `POST /api/daily-bonus` - Claim daily mission bonus

### Alarms
- `GET /api/alarms` - Get tasks with active alarms

## Prioritized Backlog

### P0 - Critical
- None currently

### P1 - High Priority
- Task drag-and-drop reordering
- Subtasks/checklist within tasks
- Task templates

### P2 - Medium Priority
- Export tasks to CSV/PDF
- Calendar view integration
- Task analytics dashboard

### P3 - Nice to Have
- Team/shared tasks
- Custom achievement creation
- Sound customization for alarms
- Theme customization

## Architecture
```
/app/
├── backend/
│   ├── server.py          # FastAPI with all endpoints
│   └── .env               # MongoDB URL, DB_NAME
├── frontend/
│   ├── src/
│   │   ├── context/       # AuthContext
│   │   ├── pages/         # LandingPage, Dashboard, AuthCallback
│   │   ├── components/    # TaskCard, TaskModal, AchievementModal, 
│   │   │                  # AlarmNotification, DailyBonusCard
│   │   └── index.css      # Cyberpunk theme CSS
│   └── tailwind.config.js # Custom theme config
└── auth_testing.md        # Auth testing playbook
```

## Next Action Items
1. Add task drag-and-drop reordering
2. Implement subtasks/checklists
3. Add task templates feature
4. Consider calendar view integration
