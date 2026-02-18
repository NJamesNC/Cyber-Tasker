# NeonNexus - Cyberpunk Task Manager PRD

## Overview
A Notion-style task manager with cyberpunk aesthetic, gamification, and productivity features.

## What's Been Implemented

### Phase 1 - MVP
- [x] Google OAuth authentication (Emergent-managed)
- [x] Task CRUD with categories, priorities, due dates
- [x] XP/Level/Streak gamification system
- [x] Achievement badges system
- [x] In-app alarm notifications with sound

### Phase 2 - Enhancements  
- [x] Mobile responsive design
- [x] Task search and filters
- [x] Recurring tasks (daily, weekly, monthly)
- [x] Browser push notifications
- [x] Daily Mission Bonus system

### Phase 3 - Advanced Features (Latest)
- [x] **Drag-and-drop task reordering** - @dnd-kit integration
- [x] **Subtasks/Checklists** - Add checklist items to tasks
- [x] **Task Templates** - Create and apply reusable templates
- [x] **Focus Mode with Pomodoro** - 25min work / 5min break cycles
- [x] Full-screen focus experience
- [x] Sound toggle and timer controls

## Technical Stack
- **Frontend**: React + Tailwind + Shadcn/UI + @dnd-kit
- **Backend**: FastAPI + MongoDB
- **Auth**: Emergent Google OAuth
- **Fonts**: Orbitron, Rajdhani, Share Tech Mono

## API Endpoints

### Tasks
- `GET /api/tasks` - List with search, category, priority filters
- `POST /api/tasks` - Create with subtasks
- `PUT /api/tasks/{id}` - Update task
- `DELETE /api/tasks/{id}` - Delete task
- `POST /api/tasks/reorder` - Reorder tasks
- `PUT /api/tasks/{id}/subtasks/{subtask_id}` - Toggle subtask

### Templates
- `GET /api/templates` - List templates
- `POST /api/templates` - Create template
- `POST /api/templates/{id}/apply` - Create task from template
- `DELETE /api/templates/{id}` - Delete template

### Other
- `GET /api/stats` - User stats with daily bonus
- `POST /api/daily-bonus` - Claim daily bonus
- `GET /api/achievements` - All achievements

## Architecture
```
/app/
├── backend/server.py     # All API endpoints
├── frontend/src/
│   ├── pages/Dashboard.jsx
│   ├── components/
│   │   ├── TaskCard.jsx (with subtasks)
│   │   ├── TaskModal.jsx (with subtasks input)
│   │   ├── FocusMode.jsx (Pomodoro timer)
│   │   ├── TemplatesModal.jsx
│   │   ├── DailyBonusCard.jsx
│   │   └── AlarmNotification.jsx
│   └── context/AuthContext.jsx
```

## Next Action Items
1. Calendar view integration
2. Task analytics dashboard
3. Team/shared tasks
4. Custom sounds for alarms
