from fastapi import FastAPI, APIRouter, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============== MODELS ==============

# User Models
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    xp: int = 0
    level: int = 1
    streak_days: int = 0
    last_task_date: Optional[str] = None
    tasks_completed: int = 0
    badges: List[str] = []
    created_at: str

class UserResponse(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    xp: int = 0
    level: int = 1
    streak_days: int = 0
    tasks_completed: int = 0
    badges: List[str] = []

# Task Models
class SubtaskCreate(BaseModel):
    title: str
    completed: bool = False

class Subtask(BaseModel):
    subtask_id: str
    title: str
    completed: bool = False

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    category_id: Optional[str] = None
    priority: str = "medium"  # low, medium, high, urgent
    due_date: Optional[str] = None
    alarm_time: Optional[str] = None
    alarm_enabled: bool = False
    alarm_sound: str = "default"  # default, gentle, urgent, melody
    recurrence: Optional[str] = None  # none, daily, weekly, monthly
    subtasks: Optional[List[SubtaskCreate]] = []
    order: Optional[int] = None
    shared_with: Optional[List[str]] = []  # list of user emails to share with

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None
    alarm_time: Optional[str] = None
    alarm_enabled: Optional[bool] = None
    alarm_sound: Optional[str] = None
    status: Optional[str] = None
    recurrence: Optional[str] = None
    subtasks: Optional[List[dict]] = None
    order: Optional[int] = None
    shared_with: Optional[List[str]] = None

class Task(BaseModel):
    task_id: str
    user_id: str
    title: str
    description: str = ""
    category_id: Optional[str] = None
    priority: str = "medium"
    status: str = "pending"  # pending, in_progress, completed
    due_date: Optional[str] = None
    alarm_time: Optional[str] = None
    alarm_enabled: bool = False
    alarm_sound: str = "default"
    recurrence: Optional[str] = None
    subtasks: List[Subtask] = []
    order: int = 0
    shared_with: List[str] = []
    shared_by: Optional[str] = None  # email of user who shared
    created_at: str
    updated_at: str
    completed_at: Optional[str] = None

# Template Models
class TemplateCreate(BaseModel):
    name: str
    title: str
    description: Optional[str] = ""
    category_id: Optional[str] = None
    priority: str = "medium"
    subtasks: Optional[List[SubtaskCreate]] = []

class Template(BaseModel):
    template_id: str
    user_id: str
    name: str
    title: str
    description: str = ""
    category_id: Optional[str] = None
    priority: str = "medium"
    subtasks: List[Subtask] = []
    created_at: str

# Category Models
class CategoryCreate(BaseModel):
    name: str
    color: str = "#ff00ff"
    icon: str = "folder"

class Category(BaseModel):
    category_id: str
    user_id: Optional[str] = None  # None for preset categories
    name: str
    color: str
    icon: str
    is_preset: bool = False

# Achievement Models
class Achievement(BaseModel):
    achievement_id: str
    name: str
    description: str
    icon: str
    xp_reward: int
    requirement_type: str  # tasks_completed, streak_days, level_reached
    requirement_value: int

# ============== HELPER FUNCTIONS ==============

async def get_current_user(request: Request) -> dict:
    """Extract and validate user from session token"""
    session_token = request.cookies.get("session_token")
    
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session = await db.user_sessions.find_one(
        {"session_token": session_token},
        {"_id": 0}
    )
    
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    expires_at = session.get("expires_at")
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    user = await db.users.find_one(
        {"user_id": session["user_id"]},
        {"_id": 0}
    )
    
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user

def calculate_level(xp: int) -> int:
    """Calculate level based on XP (100 XP per level)"""
    return (xp // 100) + 1

def calculate_xp_for_task(priority: str) -> int:
    """XP rewards based on task priority"""
    xp_map = {"low": 10, "medium": 20, "high": 30, "urgent": 50}
    return xp_map.get(priority, 10)

# ============== AUTH ENDPOINTS ==============

@api_router.post("/auth/session")
async def create_session(request: Request, response: Response):
    """Exchange session_id for session_token"""
    try:
        data = await request.json()
        session_id = data.get("session_id")
        
        if not session_id:
            raise HTTPException(status_code=400, detail="session_id required")
        
        # Call Emergent Auth to get user data
        async with httpx.AsyncClient() as client_http:
            auth_response = await client_http.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            
            if auth_response.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session_id")
            
            user_data = auth_response.json()
        
        # Check if user exists
        existing_user = await db.users.find_one(
            {"email": user_data["email"]},
            {"_id": 0}
        )
        
        if existing_user:
            user_id = existing_user["user_id"]
            # Update user info if changed
            await db.users.update_one(
                {"user_id": user_id},
                {"$set": {
                    "name": user_data["name"],
                    "picture": user_data.get("picture")
                }}
            )
        else:
            # Create new user
            user_id = f"user_{uuid.uuid4().hex[:12]}"
            new_user = {
                "user_id": user_id,
                "email": user_data["email"],
                "name": user_data["name"],
                "picture": user_data.get("picture"),
                "xp": 0,
                "level": 1,
                "streak_days": 0,
                "last_task_date": None,
                "tasks_completed": 0,
                "badges": [],
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.users.insert_one(new_user)
            
            # Create default categories for new user
            preset_categories = [
                {"name": "Work", "color": "#00ffff", "icon": "briefcase"},
                {"name": "Personal", "color": "#ff00ff", "icon": "user"},
                {"name": "Health", "color": "#00ff00", "icon": "heart"},
                {"name": "Learning", "color": "#fcee0a", "icon": "book"},
                {"name": "Shopping", "color": "#ff6600", "icon": "shopping-cart"},
            ]
            for cat in preset_categories:
                await db.categories.insert_one({
                    "category_id": f"cat_{uuid.uuid4().hex[:12]}",
                    "user_id": user_id,
                    "name": cat["name"],
                    "color": cat["color"],
                    "icon": cat["icon"],
                    "is_preset": True
                })
        
        # Create session
        session_token = user_data.get("session_token", f"session_{uuid.uuid4().hex}")
        expires_at = datetime.now(timezone.utc) + timedelta(days=7)
        
        await db.user_sessions.insert_one({
            "user_id": user_id,
            "session_token": session_token,
            "expires_at": expires_at.isoformat(),
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        
        # Get user data
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        
        # Set cookie
        response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            path="/",
            max_age=7 * 24 * 60 * 60
        )
        
        return {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "picture": user.get("picture"),
            "xp": user.get("xp", 0),
            "level": user.get("level", 1),
            "streak_days": user.get("streak_days", 0),
            "tasks_completed": user.get("tasks_completed", 0),
            "badges": user.get("badges", [])
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Session creation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/me")
async def get_me(request: Request):
    """Get current user info"""
    user = await get_current_user(request)
    return {
        "user_id": user["user_id"],
        "email": user["email"],
        "name": user["name"],
        "picture": user.get("picture"),
        "xp": user.get("xp", 0),
        "level": user.get("level", 1),
        "streak_days": user.get("streak_days", 0),
        "tasks_completed": user.get("tasks_completed", 0),
        "badges": user.get("badges", [])
    }

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    """Logout user"""
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

# ============== TASK ENDPOINTS ==============

@api_router.get("/tasks")
async def get_tasks(
    request: Request, 
    status: Optional[str] = None,
    search: Optional[str] = None,
    category_id: Optional[str] = None,
    priority: Optional[str] = None
):
    """Get all tasks for current user with optional filters"""
    user = await get_current_user(request)
    
    query = {"user_id": user["user_id"]}
    if status:
        query["status"] = status
    if category_id:
        query["category_id"] = category_id
    if priority:
        query["priority"] = priority
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    tasks = await db.tasks.find(query, {"_id": 0}).sort("order", 1).to_list(1000)
    return tasks

@api_router.post("/tasks")
async def create_task(task: TaskCreate, request: Request):
    """Create a new task"""
    user = await get_current_user(request)
    
    # Get max order for user's tasks
    max_order_task = await db.tasks.find_one(
        {"user_id": user["user_id"]},
        {"order": 1},
        sort=[("order", -1)]
    )
    next_order = (max_order_task.get("order", 0) if max_order_task else 0) + 1
    
    # Process subtasks
    subtasks = []
    if task.subtasks:
        for st in task.subtasks:
            subtasks.append({
                "subtask_id": f"sub_{uuid.uuid4().hex[:8]}",
                "title": st.title,
                "completed": st.completed
            })
    
    now = datetime.now(timezone.utc).isoformat()
    new_task = {
        "task_id": f"task_{uuid.uuid4().hex[:12]}",
        "user_id": user["user_id"],
        "title": task.title,
        "description": task.description or "",
        "category_id": task.category_id,
        "priority": task.priority,
        "status": "pending",
        "due_date": task.due_date,
        "alarm_time": task.alarm_time,
        "alarm_enabled": task.alarm_enabled,
        "alarm_sound": task.alarm_sound or "default",
        "recurrence": task.recurrence,
        "subtasks": subtasks,
        "order": task.order if task.order is not None else next_order,
        "shared_with": task.shared_with or [],
        "shared_by": None,
        "created_at": now,
        "updated_at": now,
        "completed_at": None
    }
    
    await db.tasks.insert_one(new_task)
    new_task.pop("_id", None)
    
    return new_task

@api_router.put("/tasks/{task_id}")
async def update_task(task_id: str, task_update: TaskUpdate, request: Request):
    """Update a task"""
    user = await get_current_user(request)
    
    existing_task = await db.tasks.find_one(
        {"task_id": task_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not existing_task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    update_data = {k: v for k, v in task_update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    # Check if task is being completed
    xp_earned = 0
    level_up = False
    new_badges = []
    
    if task_update.status == "completed" and existing_task["status"] != "completed":
        update_data["completed_at"] = datetime.now(timezone.utc).isoformat()
        
        # Award XP
        xp_earned = calculate_xp_for_task(existing_task["priority"])
        new_xp = user.get("xp", 0) + xp_earned
        new_level = calculate_level(new_xp)
        old_level = user.get("level", 1)
        level_up = new_level > old_level
        
        # Update streak
        today = datetime.now(timezone.utc).date().isoformat()
        last_task_date = user.get("last_task_date")
        streak_days = user.get("streak_days", 0)
        
        if last_task_date:
            last_date = datetime.fromisoformat(last_task_date).date()
            today_date = datetime.now(timezone.utc).date()
            diff = (today_date - last_date).days
            
            if diff == 1:
                streak_days += 1
            elif diff > 1:
                streak_days = 1
        else:
            streak_days = 1
        
        tasks_completed = user.get("tasks_completed", 0) + 1
        badges = user.get("badges", [])
        
        # Check for new badges
        badge_checks = [
            ("first_task", "First Task", tasks_completed >= 1),
            ("task_master_10", "Task Master (10)", tasks_completed >= 10),
            ("task_master_50", "Task Master (50)", tasks_completed >= 50),
            ("task_master_100", "Task Master (100)", tasks_completed >= 100),
            ("streak_3", "3 Day Streak", streak_days >= 3),
            ("streak_7", "Week Warrior", streak_days >= 7),
            ("streak_30", "Month Master", streak_days >= 30),
            ("level_5", "Level 5", new_level >= 5),
            ("level_10", "Level 10", new_level >= 10),
        ]
        
        for badge_id, badge_name, condition in badge_checks:
            if condition and badge_id not in badges:
                badges.append(badge_id)
                new_badges.append({"id": badge_id, "name": badge_name})
        
        # Update user stats
        await db.users.update_one(
            {"user_id": user["user_id"]},
            {"$set": {
                "xp": new_xp,
                "level": new_level,
                "streak_days": streak_days,
                "last_task_date": today,
                "tasks_completed": tasks_completed,
                "badges": badges
            }}
        )
    
    await db.tasks.update_one(
        {"task_id": task_id},
        {"$set": update_data}
    )
    
    updated_task = await db.tasks.find_one({"task_id": task_id}, {"_id": 0})
    
    # Create next recurring task if applicable
    next_task = None
    if task_update.status == "completed" and existing_task.get("recurrence"):
        next_task = await create_next_recurring_task(existing_task, user["user_id"])
    
    return {
        "task": updated_task,
        "xp_earned": xp_earned,
        "level_up": level_up,
        "new_badges": new_badges,
        "next_recurring_task": next_task
    }

async def create_next_recurring_task(task: dict, user_id: str):
    """Create the next instance of a recurring task"""
    recurrence = task.get("recurrence")
    if not recurrence or recurrence == "none":
        return None
    
    due_date = task.get("due_date")
    alarm_time = task.get("alarm_time")
    
    if due_date:
        due_dt = datetime.fromisoformat(due_date.replace('Z', '+00:00'))
        if recurrence == "daily":
            new_due = due_dt + timedelta(days=1)
        elif recurrence == "weekly":
            new_due = due_dt + timedelta(weeks=1)
        elif recurrence == "monthly":
            new_due = due_dt + timedelta(days=30)
        else:
            return None
        new_due_date = new_due.isoformat()
    else:
        new_due_date = None
    
    if alarm_time:
        alarm_dt = datetime.fromisoformat(alarm_time.replace('Z', '+00:00'))
        if recurrence == "daily":
            new_alarm = alarm_dt + timedelta(days=1)
        elif recurrence == "weekly":
            new_alarm = alarm_dt + timedelta(weeks=1)
        elif recurrence == "monthly":
            new_alarm = alarm_dt + timedelta(days=30)
        else:
            new_alarm = None
        new_alarm_time = new_alarm.isoformat() if new_alarm else None
    else:
        new_alarm_time = None
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Reset subtasks for recurring task
    subtasks = []
    for st in task.get("subtasks", []):
        subtasks.append({
            "subtask_id": f"sub_{uuid.uuid4().hex[:8]}",
            "title": st["title"],
            "completed": False
        })
    
    new_task = {
        "task_id": f"task_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        "title": task["title"],
        "description": task.get("description", ""),
        "category_id": task.get("category_id"),
        "priority": task.get("priority", "medium"),
        "status": "pending",
        "due_date": new_due_date,
        "alarm_time": new_alarm_time,
        "alarm_enabled": task.get("alarm_enabled", False),
        "recurrence": recurrence,
        "subtasks": subtasks,
        "order": task.get("order", 0) + 1000,
        "created_at": now,
        "updated_at": now,
        "completed_at": None
    }
    
    await db.tasks.insert_one(new_task)
    new_task.pop("_id", None)
    return new_task

@api_router.post("/tasks/reorder")
async def reorder_tasks(request: Request):
    """Reorder tasks by updating their order values"""
    user = await get_current_user(request)
    data = await request.json()
    task_orders = data.get("task_orders", [])  # [{task_id: "xxx", order: 1}, ...]
    
    for item in task_orders:
        await db.tasks.update_one(
            {"task_id": item["task_id"], "user_id": user["user_id"]},
            {"$set": {"order": item["order"]}}
        )
    
    return {"message": "Tasks reordered successfully"}

@api_router.put("/tasks/{task_id}/subtasks/{subtask_id}")
async def update_subtask(task_id: str, subtask_id: str, request: Request):
    """Update a subtask (toggle completion)"""
    user = await get_current_user(request)
    data = await request.json()
    
    task = await db.tasks.find_one(
        {"task_id": task_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    subtasks = task.get("subtasks", [])
    updated = False
    for st in subtasks:
        if st["subtask_id"] == subtask_id:
            st["completed"] = data.get("completed", not st["completed"])
            updated = True
            break
    
    if not updated:
        raise HTTPException(status_code=404, detail="Subtask not found")
    
    await db.tasks.update_one(
        {"task_id": task_id},
        {"$set": {"subtasks": subtasks, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"subtasks": subtasks}

@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, request: Request):
    """Delete a task"""
    user = await get_current_user(request)
    
    result = await db.tasks.delete_one({
        "task_id": task_id,
        "user_id": user["user_id"]
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    
    return {"message": "Task deleted successfully"}

# ============== TEMPLATE ENDPOINTS ==============

@api_router.get("/templates")
async def get_templates(request: Request):
    """Get all templates for current user"""
    user = await get_current_user(request)
    templates = await db.templates.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).to_list(100)
    return templates

@api_router.post("/templates")
async def create_template(template: TemplateCreate, request: Request):
    """Create a new template"""
    user = await get_current_user(request)
    
    subtasks = []
    if template.subtasks:
        for st in template.subtasks:
            subtasks.append({
                "subtask_id": f"sub_{uuid.uuid4().hex[:8]}",
                "title": st.title,
                "completed": False
            })
    
    new_template = {
        "template_id": f"tmpl_{uuid.uuid4().hex[:12]}",
        "user_id": user["user_id"],
        "name": template.name,
        "title": template.title,
        "description": template.description or "",
        "category_id": template.category_id,
        "priority": template.priority,
        "subtasks": subtasks,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.templates.insert_one(new_template)
    new_template.pop("_id", None)
    return new_template

@api_router.post("/templates/{template_id}/apply")
async def apply_template(template_id: str, request: Request):
    """Create a new task from a template"""
    user = await get_current_user(request)
    data = await request.json()
    
    template = await db.templates.find_one(
        {"template_id": template_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    # Get max order
    max_order_task = await db.tasks.find_one(
        {"user_id": user["user_id"]},
        {"order": 1},
        sort=[("order", -1)]
    )
    next_order = (max_order_task.get("order", 0) if max_order_task else 0) + 1
    
    # Reset subtask IDs and completion
    subtasks = []
    for st in template.get("subtasks", []):
        subtasks.append({
            "subtask_id": f"sub_{uuid.uuid4().hex[:8]}",
            "title": st["title"],
            "completed": False
        })
    
    now = datetime.now(timezone.utc).isoformat()
    new_task = {
        "task_id": f"task_{uuid.uuid4().hex[:12]}",
        "user_id": user["user_id"],
        "title": template["title"],
        "description": template.get("description", ""),
        "category_id": template.get("category_id"),
        "priority": template.get("priority", "medium"),
        "status": "pending",
        "due_date": data.get("due_date"),
        "alarm_time": data.get("alarm_time"),
        "alarm_enabled": data.get("alarm_enabled", False),
        "recurrence": data.get("recurrence"),
        "subtasks": subtasks,
        "order": next_order,
        "created_at": now,
        "updated_at": now,
        "completed_at": None
    }
    
    await db.tasks.insert_one(new_task)
    new_task.pop("_id", None)
    return new_task

@api_router.delete("/templates/{template_id}")
async def delete_template(template_id: str, request: Request):
    """Delete a template"""
    user = await get_current_user(request)
    
    result = await db.templates.delete_one({
        "template_id": template_id,
        "user_id": user["user_id"]
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Template not found")
    
    return {"message": "Template deleted successfully"}

# ============== CATEGORY ENDPOINTS ==============

@api_router.get("/categories")
async def get_categories(request: Request):
    """Get all categories for current user"""
    user = await get_current_user(request)
    
    categories = await db.categories.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).to_list(100)
    
    return categories

@api_router.post("/categories")
async def create_category(category: CategoryCreate, request: Request):
    """Create a new category"""
    user = await get_current_user(request)
    
    new_category = {
        "category_id": f"cat_{uuid.uuid4().hex[:12]}",
        "user_id": user["user_id"],
        "name": category.name,
        "color": category.color,
        "icon": category.icon,
        "is_preset": False
    }
    
    await db.categories.insert_one(new_category)
    new_category.pop("_id", None)
    
    return new_category

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str, request: Request):
    """Delete a category"""
    user = await get_current_user(request)
    
    # Check if it's a preset category
    category = await db.categories.find_one(
        {"category_id": category_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    if category.get("is_preset"):
        raise HTTPException(status_code=400, detail="Cannot delete preset categories")
    
    await db.categories.delete_one({"category_id": category_id})
    
    # Remove category from tasks
    await db.tasks.update_many(
        {"category_id": category_id},
        {"$set": {"category_id": None}}
    )
    
    return {"message": "Category deleted successfully"}

# ============== STATS ENDPOINTS ==============

@api_router.get("/stats")
async def get_stats(request: Request):
    """Get user stats and task summary"""
    user = await get_current_user(request)
    
    # Get task counts by status
    pipeline = [
        {"$match": {"user_id": user["user_id"]}},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}}
    ]
    
    status_counts = await db.tasks.aggregate(pipeline).to_list(10)
    status_map = {item["_id"]: item["count"] for item in status_counts}
    
    # Get tasks due today
    today = datetime.now(timezone.utc).date().isoformat()
    due_today_tasks = await db.tasks.find({
        "user_id": user["user_id"],
        "due_date": {"$regex": f"^{today}"},
        "status": {"$ne": "completed"}
    }, {"_id": 0}).to_list(100)
    
    due_today = len(due_today_tasks)
    
    # Get completed today tasks
    completed_today = await db.tasks.count_documents({
        "user_id": user["user_id"],
        "due_date": {"$regex": f"^{today}"},
        "status": "completed"
    })
    
    # Check if daily bonus is available (all due today tasks completed)
    total_due_today = due_today + completed_today
    daily_bonus_available = total_due_today > 0 and due_today == 0
    daily_bonus_claimed = user.get("last_daily_bonus") == today
    
    # Get overdue tasks
    overdue = await db.tasks.count_documents({
        "user_id": user["user_id"],
        "due_date": {"$lt": today},
        "status": {"$ne": "completed"}
    })
    
    return {
        "total_tasks": sum(status_map.values()),
        "pending": status_map.get("pending", 0),
        "in_progress": status_map.get("in_progress", 0),
        "completed": status_map.get("completed", 0),
        "due_today": due_today,
        "completed_today": completed_today,
        "total_due_today": total_due_today,
        "daily_bonus_available": daily_bonus_available and not daily_bonus_claimed,
        "daily_bonus_claimed": daily_bonus_claimed,
        "overdue": overdue,
        "xp": user.get("xp", 0),
        "level": user.get("level", 1),
        "streak_days": user.get("streak_days", 0),
        "tasks_completed": user.get("tasks_completed", 0),
        "badges": user.get("badges", []),
        "xp_to_next_level": 100 - (user.get("xp", 0) % 100)
    }

# ============== DAILY BONUS ENDPOINT ==============

@api_router.post("/daily-bonus")
async def claim_daily_bonus(request: Request):
    """Claim daily mission bonus when all today's tasks are completed"""
    user = await get_current_user(request)
    today = datetime.now(timezone.utc).date().isoformat()
    
    # Check if already claimed today
    if user.get("last_daily_bonus") == today:
        raise HTTPException(status_code=400, detail="Daily bonus already claimed today")
    
    # Check if all due today tasks are completed
    due_today_incomplete = await db.tasks.count_documents({
        "user_id": user["user_id"],
        "due_date": {"$regex": f"^{today}"},
        "status": {"$ne": "completed"}
    })
    
    if due_today_incomplete > 0:
        raise HTTPException(status_code=400, detail="Not all today's tasks are completed")
    
    # Check if there were any tasks due today
    total_due_today = await db.tasks.count_documents({
        "user_id": user["user_id"],
        "due_date": {"$regex": f"^{today}"}
    })
    
    if total_due_today == 0:
        raise HTTPException(status_code=400, detail="No tasks were due today")
    
    # Calculate bonus XP (50 base + 10 per task completed)
    bonus_xp = 50 + (total_due_today * 10)
    new_xp = user.get("xp", 0) + bonus_xp
    new_level = calculate_level(new_xp)
    old_level = user.get("level", 1)
    level_up = new_level > old_level
    
    # Check for daily bonus badge
    badges = user.get("badges", [])
    new_badges = []
    
    if "daily_champion" not in badges:
        badges.append("daily_champion")
        new_badges.append({"id": "daily_champion", "name": "Daily Champion"})
    
    # Update user
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {
            "xp": new_xp,
            "level": new_level,
            "badges": badges,
            "last_daily_bonus": today
        }}
    )
    
    return {
        "bonus_xp": bonus_xp,
        "total_xp": new_xp,
        "level": new_level,
        "level_up": level_up,
        "new_badges": new_badges,
        "message": f"Daily Mission Complete! +{bonus_xp} XP"
    }

# ============== ACHIEVEMENTS ENDPOINT ==============

@api_router.get("/achievements")
async def get_achievements(request: Request):
    """Get all achievements and user progress"""
    user = await get_current_user(request)
    user_badges = user.get("badges", [])
    
    all_achievements = [
        {"id": "first_task", "name": "First Task", "description": "Complete your first task", "icon": "star", "xp": 50},
        {"id": "task_master_10", "name": "Task Master (10)", "description": "Complete 10 tasks", "icon": "trophy", "xp": 100},
        {"id": "task_master_50", "name": "Task Master (50)", "description": "Complete 50 tasks", "icon": "trophy", "xp": 250},
        {"id": "task_master_100", "name": "Task Master (100)", "description": "Complete 100 tasks", "icon": "trophy", "xp": 500},
        {"id": "streak_3", "name": "3 Day Streak", "description": "Complete tasks 3 days in a row", "icon": "flame", "xp": 75},
        {"id": "streak_7", "name": "Week Warrior", "description": "Complete tasks 7 days in a row", "icon": "flame", "xp": 150},
        {"id": "streak_30", "name": "Month Master", "description": "Complete tasks 30 days in a row", "icon": "flame", "xp": 500},
        {"id": "level_5", "name": "Level 5", "description": "Reach level 5", "icon": "zap", "xp": 100},
        {"id": "level_10", "name": "Level 10", "description": "Reach level 10", "icon": "zap", "xp": 200},
        {"id": "daily_champion", "name": "Daily Champion", "description": "Complete all tasks due in a day", "icon": "award", "xp": 100},
    ]
    
    for achievement in all_achievements:
        achievement["unlocked"] = achievement["id"] in user_badges
    
    return {
        "achievements": all_achievements,
        "unlocked_count": len(user_badges),
        "total_count": len(all_achievements)
    }

# ============== ALARMS ENDPOINT ==============

@api_router.get("/alarms")
async def get_alarms(request: Request):
    """Get tasks with active alarms"""
    user = await get_current_user(request)
    
    now = datetime.now(timezone.utc).isoformat()
    
    tasks_with_alarms = await db.tasks.find({
        "user_id": user["user_id"],
        "alarm_enabled": True,
        "status": {"$ne": "completed"},
        "alarm_time": {"$ne": None}
    }, {"_id": 0}).to_list(100)
    
    return tasks_with_alarms

# ============== ANALYTICS ENDPOINTS ==============

@api_router.get("/analytics")
async def get_analytics(request: Request):
    """Get comprehensive analytics data for charts"""
    user = await get_current_user(request)
    user_id = user["user_id"]
    
    # Get last 7 days data
    today = datetime.now(timezone.utc).date()
    dates = [(today - timedelta(days=i)).isoformat() for i in range(6, -1, -1)]
    
    daily_stats = []
    for date in dates:
        completed = await db.tasks.count_documents({
            "user_id": user_id,
            "completed_at": {"$regex": f"^{date}"}
        })
        created = await db.tasks.count_documents({
            "user_id": user_id,
            "created_at": {"$regex": f"^{date}"}
        })
        daily_stats.append({
            "date": date,
            "day": datetime.fromisoformat(date).strftime("%a"),
            "completed": completed,
            "created": created
        })
    
    # Tasks by category
    category_pipeline = [
        {"$match": {"user_id": user_id}},
        {"$group": {"_id": "$category_id", "count": {"$sum": 1}}}
    ]
    category_stats = await db.tasks.aggregate(category_pipeline).to_list(20)
    
    # Get category names
    categories = await db.categories.find({"user_id": user_id}, {"_id": 0}).to_list(20)
    cat_map = {c["category_id"]: c for c in categories}
    
    tasks_by_category = []
    for cat in category_stats:
        cat_info = cat_map.get(cat["_id"], {"name": "Uncategorized", "color": "#888888"})
        tasks_by_category.append({
            "category_id": cat["_id"],
            "name": cat_info.get("name", "Uncategorized"),
            "color": cat_info.get("color", "#888888"),
            "count": cat["count"]
        })
    
    # Tasks by priority
    priority_pipeline = [
        {"$match": {"user_id": user_id}},
        {"$group": {"_id": "$priority", "count": {"$sum": 1}}}
    ]
    priority_stats = await db.tasks.aggregate(priority_pipeline).to_list(10)
    tasks_by_priority = [{"priority": p["_id"], "count": p["count"]} for p in priority_stats]
    
    # Completion rate
    total_tasks = await db.tasks.count_documents({"user_id": user_id})
    completed_tasks = await db.tasks.count_documents({"user_id": user_id, "status": "completed"})
    completion_rate = round((completed_tasks / total_tasks * 100) if total_tasks > 0 else 0, 1)
    
    # Average tasks per day (last 30 days)
    thirty_days_ago = (today - timedelta(days=30)).isoformat()
    tasks_last_30 = await db.tasks.count_documents({
        "user_id": user_id,
        "completed_at": {"$gte": thirty_days_ago}
    })
    avg_per_day = round(tasks_last_30 / 30, 1)
    
    return {
        "daily_stats": daily_stats,
        "tasks_by_category": tasks_by_category,
        "tasks_by_priority": tasks_by_priority,
        "completion_rate": completion_rate,
        "avg_per_day": avg_per_day,
        "total_completed": completed_tasks,
        "total_tasks": total_tasks
    }

@api_router.get("/calendar")
async def get_calendar_data(request: Request, month: Optional[str] = None):
    """Get tasks organized by date for calendar view"""
    user = await get_current_user(request)
    
    if not month:
        month = datetime.now(timezone.utc).strftime("%Y-%m")
    
    # Get all tasks for the month
    tasks = await db.tasks.find({
        "user_id": user["user_id"],
        "due_date": {"$regex": f"^{month}"}
    }, {"_id": 0}).to_list(500)
    
    # Organize by date
    calendar_data = {}
    for task in tasks:
        if task.get("due_date"):
            date_key = task["due_date"][:10]
            if date_key not in calendar_data:
                calendar_data[date_key] = []
            calendar_data[date_key].append(task)
    
    return {
        "month": month,
        "tasks_by_date": calendar_data
    }

@api_router.get("/weekly-review")
async def get_weekly_review(request: Request):
    """Get weekly review summary data"""
    user = await get_current_user(request)
    user_id = user["user_id"]
    
    today = datetime.now(timezone.utc).date()
    week_start = (today - timedelta(days=today.weekday())).isoformat()
    week_end = today.isoformat()
    
    # Tasks completed this week
    completed_this_week = await db.tasks.find({
        "user_id": user_id,
        "status": "completed",
        "completed_at": {"$gte": week_start, "$lte": week_end + "T23:59:59"}
    }, {"_id": 0}).to_list(100)
    
    # Calculate XP earned this week (estimate based on tasks)
    xp_earned = sum(
        {"low": 10, "medium": 20, "high": 30, "urgent": 50}.get(t.get("priority", "medium"), 20)
        for t in completed_this_week
    )
    
    # Top categories
    category_counts = {}
    for task in completed_this_week:
        cat_id = task.get("category_id") or "uncategorized"
        category_counts[cat_id] = category_counts.get(cat_id, 0) + 1
    
    categories = await db.categories.find({"user_id": user_id}, {"_id": 0}).to_list(20)
    cat_map = {c["category_id"]: c["name"] for c in categories}
    
    top_categories = sorted(
        [{"name": cat_map.get(k, "Uncategorized"), "count": v} for k, v in category_counts.items()],
        key=lambda x: x["count"],
        reverse=True
    )[:3]
    
    # Streak info
    streak_days = user.get("streak_days", 0)
    
    # Daily breakdown
    daily_breakdown = []
    for i in range(7):
        day_date = (today - timedelta(days=6-i)).isoformat()
        day_name = (today - timedelta(days=6-i)).strftime("%a")
        count = sum(1 for t in completed_this_week if t.get("completed_at", "").startswith(day_date))
        daily_breakdown.append({"day": day_name, "date": day_date, "completed": count})
    
    # Motivational message
    total_completed = len(completed_this_week)
    if total_completed >= 20:
        message = "LEGENDARY WEEK! You're on fire!"
    elif total_completed >= 10:
        message = "Great productivity! Keep pushing!"
    elif total_completed >= 5:
        message = "Solid progress this week!"
    else:
        message = "Every task counts. Keep going!"
    
    return {
        "week_start": week_start,
        "week_end": week_end,
        "tasks_completed": total_completed,
        "xp_earned": xp_earned,
        "streak_days": streak_days,
        "top_categories": top_categories,
        "daily_breakdown": daily_breakdown,
        "motivational_message": message,
        "level": user.get("level", 1),
        "total_xp": user.get("xp", 0),
        "user_name": user.get("name", "Operator")
    }

# ============== SHARED TASKS ENDPOINTS ==============

@api_router.get("/shared-tasks")
async def get_shared_tasks(request: Request):
    """Get tasks shared with the current user"""
    user = await get_current_user(request)
    user_email = user["email"]
    
    # Find tasks where user's email is in shared_with array
    shared_tasks = await db.tasks.find({
        "shared_with": user_email
    }, {"_id": 0}).to_list(100)
    
    return shared_tasks

@api_router.post("/tasks/{task_id}/share")
async def share_task(task_id: str, request: Request):
    """Share a task with other users by email"""
    user = await get_current_user(request)
    data = await request.json()
    emails = data.get("emails", [])
    
    task = await db.tasks.find_one(
        {"task_id": task_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Update shared_with list
    current_shared = task.get("shared_with", [])
    new_shared = list(set(current_shared + emails))
    
    await db.tasks.update_one(
        {"task_id": task_id},
        {"$set": {
            "shared_with": new_shared,
            "shared_by": user["email"],
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": f"Task shared with {len(emails)} users", "shared_with": new_shared}

@api_router.delete("/tasks/{task_id}/share/{email}")
async def unshare_task(task_id: str, email: str, request: Request):
    """Remove sharing for a specific user"""
    user = await get_current_user(request)
    
    task = await db.tasks.find_one(
        {"task_id": task_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    current_shared = task.get("shared_with", [])
    if email in current_shared:
        current_shared.remove(email)
    
    await db.tasks.update_one(
        {"task_id": task_id},
        {"$set": {"shared_with": current_shared}}
    )
    
    return {"message": f"Stopped sharing with {email}"}

# ============== EXPORT ENDPOINT ==============

@api_router.get("/export")
async def export_tasks(request: Request, format: str = "json"):
    """Export all tasks for the user"""
    user = await get_current_user(request)
    
    tasks = await db.tasks.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).to_list(1000)
    
    categories = await db.categories.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).to_list(100)
    
    cat_map = {c["category_id"]: c["name"] for c in categories}
    
    # Enrich tasks with category names
    for task in tasks:
        task["category_name"] = cat_map.get(task.get("category_id"), "Uncategorized")
    
    return {
        "user": {
            "name": user.get("name"),
            "email": user.get("email"),
            "level": user.get("level", 1),
            "xp": user.get("xp", 0),
            "streak_days": user.get("streak_days", 0)
        },
        "tasks": tasks,
        "categories": categories,
        "exported_at": datetime.now(timezone.utc).isoformat()
    }

# ============== USER SETTINGS ==============

@api_router.get("/settings")
async def get_user_settings(request: Request):
    """Get user settings"""
    user = await get_current_user(request)
    
    settings = await db.user_settings.find_one(
        {"user_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not settings:
        settings = {
            "user_id": user["user_id"],
            "default_alarm_sound": "default",
            "notifications_enabled": True,
            "theme": "dark"
        }
    
    return settings

@api_router.put("/settings")
async def update_user_settings(request: Request):
    """Update user settings"""
    user = await get_current_user(request)
    data = await request.json()
    
    await db.user_settings.update_one(
        {"user_id": user["user_id"]},
        {"$set": {
            "user_id": user["user_id"],
            **data,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    
    return {"message": "Settings updated"}

# Root endpoint
@api_router.get("/")
async def root():
    return {"message": "NeonNexus Task Manager API"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
