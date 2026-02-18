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
- Alarm/notification system (in-app sound + visual)
- Achievement system (XP, levels, badges, streaks)
- Dashboard with task status overview
- Google OAuth login (Emergent-managed)

## What's Been Implemented (Feb 2026)
### Backend (FastAPI + MongoDB)
- [x] User authentication with Emergent Google OAuth
- [x] Session management with httpOnly cookies
- [x] Task CRUD endpoints (/api/tasks)
- [x] Category management (/api/categories)
- [x] User stats endpoint (/api/stats)
- [x] Achievements system (/api/achievements)
- [x] XP/Level calculation system
- [x] Streak tracking system
- [x] Badge unlocking logic

### Frontend (React + Tailwind + Shadcn)
- [x] Landing page with cyberpunk design
- [x] Google OAuth login flow
- [x] Dashboard with bento grid layout
- [x] Task cards with priority indicators
- [x] Task creation/edit modal with calendar
- [x] Category and priority selectors
- [x] Alarm toggle with date/time picker
- [x] Achievement modal with badge display
- [x] XP progress bar
- [x] In-app alarm notifications with sound
- [x] Status filtering tabs (All, Pending, In Progress, Completed)

### Design System
- Custom CSS with neon glow effects
- Orbitron font for headings
- Rajdhani font for body text
- Sharp/angled clip-path styling
- Scanline overlay effects
- Pink (#ff00ff), Cyan (#00ffff), Yellow (#fcee0a) color scheme

## Prioritized Backlog

### P0 - Critical (Future)
- None currently

### P1 - High Priority
- Mobile responsive optimization
- Push notifications (browser)
- Task recurring/repeating option
- Category editing capability

### P2 - Medium Priority
- Task drag-and-drop reordering
- Subtasks/checklist within tasks
- Task templates
- Export tasks to CSV/PDF
- Dark/light theme toggle

### P3 - Nice to Have
- Team/shared tasks
- Calendar view integration
- Task analytics dashboard
- Custom achievement creation
- Sound customization for alarms

## Technical Architecture
```
/app/
├── backend/
│   ├── server.py          # FastAPI with all endpoints
│   └── .env               # MongoDB URL, DB_NAME
├── frontend/
│   ├── src/
│   │   ├── context/       # AuthContext
│   │   ├── pages/         # LandingPage, Dashboard, AuthCallback
│   │   ├── components/    # TaskCard, TaskModal, AchievementModal, AlarmNotification
│   │   └── index.css      # Cyberpunk theme CSS
│   └── tailwind.config.js # Custom theme config
└── auth_testing.md        # Auth testing playbook
```

## Next Action Items
1. Add mobile responsive breakpoints
2. Implement task search/filter functionality
3. Add category edit/update capability
4. Consider adding task notes/attachments
5. Implement browser push notifications for alarms
