import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { ScrollArea } from '../components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '../components/ui/dropdown-menu';
import { TaskCard } from '../components/TaskCard';
import { TaskModal } from '../components/TaskModal';
import { AchievementModal } from '../components/AchievementModal';
import { AlarmNotification } from '../components/AlarmNotification';
import { DailyBonusCard } from '../components/DailyBonusCard';
import { FocusMode } from '../components/FocusMode';
import { TemplatesModal } from '../components/TemplatesModal';
import { AnalyticsModal } from '../components/AnalyticsModal';
import { CalendarModal } from '../components/CalendarModal';
import { WeeklyReviewModal } from '../components/WeeklyReviewModal';
import { ShareTaskModal } from '../components/ShareTaskModal';
import { SettingsModal } from '../components/SettingsModal';
import { exportToPDF, exportToJSON } from '../utils/exportUtils';
import { Toaster } from '../components/ui/sonner';
import { toast } from 'sonner';
import { 
  Plus, LogOut, Zap, Target, Flame, Clock, 
  CheckCircle, Circle, PlayCircle, AlertTriangle,
  User, Search, Filter, Bell, X, FileText, Crosshair, GripVertical,
  BarChart3, CalendarDays, Award, Settings, Download, Share2, Users
} from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Dashboard = () => {
  const { user, logout, refreshUser, loading: authLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  
  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [achievementModalOpen, setAchievementModalOpen] = useState(false);
  const [activeAlarms, setActiveAlarms] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [focusModeOpen, setFocusModeOpen] = useState(false);
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [weeklyReviewOpen, setWeeklyReviewOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [shareTaskModalOpen, setShareTaskModalOpen] = useState(false);
  const [taskToShare, setTaskToShare] = useState(null);
  const [sharedTasks, setSharedTasks] = useState([]);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Check authentication
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/');
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        setNotificationsEnabled(true);
      }
    }
  }, []);

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotificationsEnabled(true);
        toast.success('Notifications enabled!');
        // Send a test notification
        new Notification('NeonNexus', {
          body: 'Push notifications are now active!',
          icon: '/favicon.ico'
        });
      } else {
        toast.error('Notification permission denied');
      }
    } else {
      toast.error('Browser does not support notifications');
    }
  };

  // Fetch data with filters
  const fetchData = useCallback(async () => {
    if (!isAuthenticated) return;
    
    try {
      let tasksUrl = `${API_URL}/api/tasks`;
      const params = new URLSearchParams();
      
      if (searchQuery) params.append('search', searchQuery);
      if (filterCategory && filterCategory !== 'all') params.append('category_id', filterCategory);
      if (filterPriority && filterPriority !== 'all') params.append('priority', filterPriority);
      
      if (params.toString()) {
        tasksUrl += `?${params.toString()}`;
      }

      const [tasksRes, categoriesRes, statsRes, sharedRes] = await Promise.all([
        fetch(tasksUrl, { credentials: 'include' }),
        fetch(`${API_URL}/api/categories`, { credentials: 'include' }),
        fetch(`${API_URL}/api/stats`, { credentials: 'include' }),
        fetch(`${API_URL}/api/shared-tasks`, { credentials: 'include' }),
      ]);

      if (tasksRes.ok) setTasks(await tasksRes.json());
      if (categoriesRes.ok) setCategories(await categoriesRes.json());
      if (statsRes.ok) setStats(await statsRes.json());
      if (sharedRes.ok) setSharedTasks(await sharedRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, searchQuery, filterCategory, filterPriority]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchData();
    }, 300);
    return () => clearTimeout(debounce);
  }, [fetchData]);

  // Export handlers
  const handleExportPDF = async () => {
    try {
      toast.loading('Generating PDF...');
      await exportToPDF();
      toast.dismiss();
      toast.success('PDF exported successfully');
    } catch (error) {
      toast.dismiss();
      toast.error('Failed to export PDF');
    }
  };

  const handleExportJSON = async () => {
    try {
      await exportToJSON();
      toast.success('JSON exported successfully');
    } catch (error) {
      toast.error('Failed to export JSON');
    }
  };

  // Share task handler
  const handleShareTask = (task) => {
    setTaskToShare(task);
    setShareTaskModalOpen(true);
  };

  // Check for alarms and send browser notifications
  useEffect(() => {
    const checkAlarms = () => {
      const now = new Date();
      const triggeredAlarms = tasks.filter(task => {
        if (!task.alarm_enabled || !task.alarm_time || task.status === 'completed') {
          return false;
        }
        const alarmTime = new Date(task.alarm_time);
        const diff = Math.abs(now - alarmTime) / 1000 / 60;
        return diff < 1;
      });
      
      if (triggeredAlarms.length > 0) {
        setActiveAlarms(triggeredAlarms);
        
        // Send browser notification if enabled
        if (notificationsEnabled && 'Notification' in window && Notification.permission === 'granted') {
          triggeredAlarms.forEach(alarm => {
            new Notification('Task Alarm', {
              body: alarm.title,
              icon: '/favicon.ico',
              tag: alarm.task_id
            });
          });
        }
      }
    };

    const interval = setInterval(checkAlarms, 30000);
    checkAlarms();
    
    return () => clearInterval(interval);
  }, [tasks, notificationsEnabled]);

  // Task handlers
  const handleCreateTask = async (taskData) => {
    try {
      const response = await fetch(`${API_URL}/api/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(taskData),
      });

      if (response.ok) {
        const newTask = await response.json();
        setTasks(prev => [...prev, newTask]);
        toast.success('Task created successfully');
        setTaskModalOpen(false);
      }
    } catch (error) {
      toast.error('Failed to create task');
    }
  };

  const handleUpdateTask = async (taskId, taskData) => {
    try {
      const response = await fetch(`${API_URL}/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(taskData),
      });

      if (response.ok) {
        const result = await response.json();
        setTasks(prev => prev.map(t => t.task_id === taskId ? result.task : t));
        
        // Add next recurring task if created
        if (result.next_recurring_task) {
          setTasks(prev => [...prev, result.next_recurring_task]);
          toast.info('Next recurring task created');
        }
        
        // Show XP notification
        if (result.xp_earned > 0) {
          toast.success(`+${result.xp_earned} XP earned!`, {
            description: result.level_up ? 'LEVEL UP!' : undefined,
          });
        }
        
        // Show badge notifications
        if (result.new_badges?.length > 0) {
          result.new_badges.forEach(badge => {
            toast.success(`Badge Unlocked: ${badge.name}`, {
              icon: '🏆',
            });
          });
        }
        
        await Promise.all([refreshUser(), fetchData()]);
        setEditingTask(null);
        setTaskModalOpen(false);
      }
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      const response = await fetch(`${API_URL}/api/tasks/${taskId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        setTasks(prev => prev.filter(t => t.task_id !== taskId));
        toast.success('Task deleted');
      }
    } catch (error) {
      toast.error('Failed to delete task');
    }
  };

  const handleCompleteTask = async (taskId) => {
    await handleUpdateTask(taskId, { status: 'completed' });
  };

  // Handle drag end for reordering
  const handleDragEnd = async (event) => {
    const { active, over } = event;
    
    if (!over || active.id === over.id) return;
    
    const oldIndex = filteredTasks.findIndex(t => t.task_id === active.id);
    const newIndex = filteredTasks.findIndex(t => t.task_id === over.id);
    
    const reorderedTasks = arrayMove(filteredTasks, oldIndex, newIndex);
    
    // Update local state immediately for responsiveness
    setTasks(prev => {
      const otherTasks = prev.filter(t => !filteredTasks.find(ft => ft.task_id === t.task_id));
      return [...otherTasks, ...reorderedTasks];
    });
    
    // Send reorder to backend
    try {
      const taskOrders = reorderedTasks.map((task, idx) => ({
        task_id: task.task_id,
        order: idx
      }));
      
      await fetch(`${API_URL}/api/tasks/reorder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ task_orders: taskOrders }),
      });
    } catch (error) {
      console.error('Failed to save order:', error);
      fetchData(); // Revert on error
    }
  };

  // Handle subtask toggle refresh
  const handleSubtaskToggle = async (taskId) => {
    // Refresh the specific task
    try {
      const response = await fetch(`${API_URL}/api/tasks`, { credentials: 'include' });
      if (response.ok) {
        setTasks(await response.json());
      }
    } catch (error) {
      console.error('Error refreshing tasks:', error);
    }
  };

  // Handle template apply
  const handleApplyTemplate = (newTask) => {
    setTasks(prev => [...prev, newTask]);
  };

  const handleClaimDailyBonus = async () => {
    try {
      const response = await fetch(`${API_URL}/api/daily-bonus`, {
        method: 'POST',
        credentials: 'include',
      });

      if (response.ok) {
        const result = await response.json();
        toast.success(result.message, {
          description: result.level_up ? 'LEVEL UP!' : undefined,
        });
        
        if (result.new_badges?.length > 0) {
          result.new_badges.forEach(badge => {
            toast.success(`Badge Unlocked: ${badge.name}`, {
              icon: '🏆',
            });
          });
        }
        
        await Promise.all([refreshUser(), fetchData()]);
      }
    } catch (error) {
      toast.error('Failed to claim bonus');
    }
  };

  // Filter tasks by tab
  const filteredTasks = tasks.filter(task => {
    if (activeTab === 'all') return true;
    if (activeTab === 'pending') return task.status === 'pending';
    if (activeTab === 'in_progress') return task.status === 'in_progress';
    if (activeTab === 'completed') return task.status === 'completed';
    return true;
  });

  const getCategoryName = (categoryId) => {
    const category = categories.find(c => c.category_id === categoryId);
    return category?.name || 'Uncategorized';
  };

  const getCategoryColor = (categoryId) => {
    const category = categories.find(c => c.category_id === categoryId);
    return category?.color || '#888888';
  };

  const clearFilters = () => {
    setSearchQuery('');
    setFilterCategory('all');
    setFilterPriority('all');
  };

  const hasActiveFilters = searchQuery || filterCategory !== 'all' || filterPriority !== 'all';

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center cyber-grid">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-6 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="font-heading text-xl text-primary animate-pulse tracking-wider">
            LOADING SYSTEM...
          </p>
        </div>
      </div>
    );
  }

  const xpProgress = stats ? ((stats.xp % 100) / 100) * 100 : 0;

  return (
    <div className="min-h-screen bg-background cyber-grid" data-testid="dashboard">
      <Toaster position="top-right" richColors />
      
      {/* Focus Mode */}
      {focusModeOpen && (
        <FocusMode
          tasks={tasks}
          onComplete={handleCompleteTask}
          onClose={() => setFocusModeOpen(false)}
          getCategoryName={getCategoryName}
          getCategoryColor={getCategoryColor}
        />
      )}
      
      {/* Alarm Notification */}
      {activeAlarms.length > 0 && (
        <AlarmNotification 
          alarms={activeAlarms} 
          onDismiss={(taskId) => setActiveAlarms(prev => prev.filter(a => a.task_id !== taskId))}
          onComplete={handleCompleteTask}
        />
      )}

      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 md:px-6 py-3 md:py-4">
          <div className="flex items-center gap-3 md:gap-4">
            <div className="w-8 h-8 md:w-10 md:h-10 bg-primary clip-cyber flex items-center justify-center">
              <Zap className="w-4 h-4 md:w-6 md:h-6 text-primary-foreground" />
            </div>
            <div className="hidden sm:block">
              <h1 className="font-heading text-lg md:text-xl font-bold tracking-wider text-glow-pink">
                NEONNEXUS
              </h1>
              <p className="font-mono text-xs text-muted-foreground">
                // {user?.name || 'OPERATOR'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            {/* Analytics Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setAnalyticsModalOpen(true)}
              className="hidden sm:flex text-muted-foreground hover:text-neon-yellow"
              data-testid="analytics-btn"
            >
              <BarChart3 className="w-5 h-5" />
            </Button>
            
            {/* Calendar Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCalendarModalOpen(true)}
              className="hidden sm:flex text-muted-foreground hover:text-neon-cyan"
              data-testid="calendar-btn"
            >
              <CalendarDays className="w-5 h-5" />
            </Button>
            
            {/* Weekly Review Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setWeeklyReviewOpen(true)}
              className="hidden sm:flex text-muted-foreground hover:text-neon-green"
              data-testid="weekly-review-btn"
            >
              <Award className="w-5 h-5" />
            </Button>
            
            {/* Focus Mode Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFocusModeOpen(true)}
              className="hidden sm:flex border-neon-cyan text-neon-cyan hover:bg-neon-cyan/10 font-heading tracking-wider"
              data-testid="focus-mode-btn"
            >
              <Crosshair className="w-4 h-4 mr-2" />
              FOCUS
            </Button>
            
            {/* Export Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hidden sm:flex text-muted-foreground hover:text-neon-green"
                  data-testid="export-btn"
                >
                  <Download className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-card border-border">
                <DropdownMenuItem onClick={handleExportPDF} className="font-mono text-sm cursor-pointer">
                  <Download className="w-4 h-4 mr-2" />
                  EXPORT PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExportJSON} className="font-mono text-sm cursor-pointer">
                  <FileText className="w-4 h-4 mr-2" />
                  EXPORT JSON
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            {/* Settings Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSettingsModalOpen(true)}
              className="hidden sm:flex text-muted-foreground hover:text-foreground"
              data-testid="settings-btn"
            >
              <Settings className="w-5 h-5" />
            </Button>
            
            {/* Desktop Stats */}
            <div 
              className="hidden lg:flex items-center gap-4 xl:gap-6 bg-card/50 border border-border/50 px-4 xl:px-6 py-2 clip-cyber cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => setAchievementModalOpen(true)}
              data-testid="user-stats-btn"
            >
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-neon-yellow" />
                <span className="font-mono text-sm text-neon-yellow">{stats?.xp || 0} XP</span>
              </div>
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-neon-cyan" />
                <span className="font-mono text-sm text-neon-cyan">LVL {stats?.level || 1}</span>
              </div>
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-neon-orange" />
                <span className="font-mono text-sm text-neon-orange">{stats?.streak_days || 0}</span>
              </div>
            </div>

            {/* Mobile Stats Button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setAchievementModalOpen(true)}
              data-testid="mobile-stats-btn"
            >
              <Target className="w-5 h-5 text-neon-cyan" />
            </Button>

            {/* Notification Permission */}
            {!notificationsEnabled && (
              <Button
                variant="ghost"
                size="icon"
                onClick={requestNotificationPermission}
                className="text-muted-foreground hover:text-primary"
                data-testid="enable-notifications-btn"
              >
                <Bell className="w-5 h-5" />
              </Button>
            )}

            {/* User Avatar */}
            <div className="hidden sm:flex items-center gap-3">
              {user?.picture ? (
                <img 
                  src={user.picture} 
                  alt={user.name}
                  className="w-8 h-8 md:w-10 md:h-10 border-2 border-primary"
                />
              ) : (
                <div className="w-8 h-8 md:w-10 md:h-10 bg-primary/20 border-2 border-primary flex items-center justify-center">
                  <User className="w-4 h-4 md:w-5 md:h-5 text-primary" />
                </div>
              )}
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              className="text-destructive hover:bg-destructive/10"
              data-testid="logout-btn"
            >
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* XP Progress Bar */}
        <div className="px-4 md:px-6 pb-3 md:pb-4">
          <div className="flex items-center gap-2 md:gap-4">
            <span className="font-mono text-[10px] md:text-xs text-muted-foreground whitespace-nowrap">XP TO NEXT</span>
            <div className="flex-1 h-1.5 md:h-2 bg-muted overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-primary to-secondary progress-glow transition-all duration-500"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
            <span className="font-mono text-[10px] md:text-xs text-primary">{stats?.xp_to_next_level || 100}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-4 md:p-6 lg:p-8 xl:p-12">
        {/* Daily Bonus Card */}
        {stats?.daily_bonus_available && (
          <DailyBonusCard 
            completedCount={stats.completed_today}
            totalCount={stats.total_due_today}
            onClaim={handleClaimDailyBonus}
          />
        )}

        {/* Stats Cards - Responsive Grid */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2 md:gap-4 mb-6 md:mb-8">
          <StatCard 
            icon={Target} 
            label="TOTAL" 
            value={stats?.total_tasks || 0} 
            color="text-foreground" 
          />
          <StatCard 
            icon={Circle} 
            label="PENDING" 
            value={stats?.pending || 0} 
            color="text-neon-yellow" 
          />
          <StatCard 
            icon={PlayCircle} 
            label="ACTIVE" 
            value={stats?.in_progress || 0} 
            color="text-neon-cyan" 
          />
          <StatCard 
            icon={CheckCircle} 
            label="DONE" 
            value={stats?.completed || 0} 
            color="text-neon-green" 
          />
          <StatCard 
            icon={Clock} 
            label="TODAY" 
            value={stats?.due_today || 0} 
            color="text-neon-pink" 
          />
          <StatCard 
            icon={AlertTriangle} 
            label="OVERDUE" 
            value={stats?.overdue || 0} 
            color="text-destructive" 
          />
        </div>

        {/* Task List */}
        <div className="bg-card/30 border border-border/50 clip-cyber backdrop-blur-sm">
          {/* Header with Search and Filters */}
          <div className="p-4 md:p-6 border-b border-border/50 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <h2 className="font-heading text-xl md:text-2xl font-bold tracking-wider">MISSION LOG</h2>
              <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setTemplatesModalOpen(true)}
                  className="font-heading tracking-wider border-secondary text-secondary hover:bg-secondary/10"
                  data-testid="templates-btn"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">TEMPLATES</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className={`font-heading tracking-wider ${showFilters ? 'border-primary text-primary' : ''}`}
                  data-testid="toggle-filters-btn"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  FILTER
                </Button>
                <Button
                  onClick={() => {
                    setEditingTask(null);
                    setTaskModalOpen(true);
                  }}
                  className="btn-cyber bg-primary text-primary-foreground hover:bg-primary/80 font-heading tracking-widest clip-cyber flex-1 sm:flex-none"
                  data-testid="add-task-btn"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">NEW TASK</span>
                  <span className="sm:hidden">NEW</span>
                </Button>
              </div>
            </div>

            {/* Search and Filter Controls */}
            {showFilters && (
              <div className="space-y-3 animate-fade-in">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search tasks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-input border-border font-body"
                    data-testid="search-input"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger className="bg-input border-border font-body flex-1" data-testid="filter-category">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border">
                      <SelectItem value="all">All Categories</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat.category_id} value={cat.category_id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filterPriority} onValueChange={setFilterPriority}>
                    <SelectTrigger className="bg-input border-border font-body flex-1" data-testid="filter-priority">
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border">
                      <SelectItem value="all">All Priorities</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                  {hasActiveFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearFilters}
                      className="text-muted-foreground hover:text-foreground"
                      data-testid="clear-filters-btn"
                    >
                      <X className="w-4 h-4 mr-1" />
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="px-4 md:px-6 pt-4 overflow-x-auto">
              <TabsList className="bg-muted/50 p-1 w-full sm:w-auto">
                <TabsTrigger value="all" className="font-heading tracking-wider text-xs md:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  ALL
                </TabsTrigger>
                <TabsTrigger value="pending" className="font-heading tracking-wider text-xs md:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  PENDING
                </TabsTrigger>
                <TabsTrigger value="in_progress" className="font-heading tracking-wider text-xs md:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  ACTIVE
                </TabsTrigger>
                <TabsTrigger value="completed" className="font-heading tracking-wider text-xs md:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  DONE
                </TabsTrigger>
                <TabsTrigger value="shared" className="font-heading tracking-wider text-xs md:text-sm data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground">
                  <Users className="w-3 h-3 mr-1" />
                  SHARED ({sharedTasks.length})
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value={activeTab} className="p-4 md:p-6 pt-4">
              <ScrollArea className="h-[400px] md:h-[500px]">
                {activeTab === 'shared' ? (
                  // Shared Tasks View
                  sharedTasks.length === 0 ? (
                    <div className="text-center py-12">
                      <Users className="w-12 h-12 md:w-16 md:h-16 mx-auto text-muted-foreground mb-4" />
                      <p className="font-heading text-base md:text-lg text-muted-foreground">NO SHARED TASKS</p>
                      <p className="font-mono text-xs md:text-sm text-muted-foreground mt-2">
                        // Tasks shared with you will appear here
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 md:space-y-4">
                      {sharedTasks.map((task) => (
                        <div key={task.task_id} className="relative">
                          <Badge className="absolute -top-2 -right-2 z-10 bg-secondary text-secondary-foreground text-[10px]">
                            SHARED BY {task.shared_by}
                          </Badge>
                          <TaskCard
                            task={task}
                            categoryName={getCategoryName(task.category_id)}
                            categoryColor={getCategoryColor(task.category_id)}
                            onEdit={() => {}}
                            onDelete={() => {}}
                            onComplete={() => {}}
                            onStatusChange={() => {}}
                            onSubtaskToggle={() => {}}
                          />
                        </div>
                      ))}
                    </div>
                  )
                ) : filteredTasks.length === 0 ? (
                  <div className="text-center py-12">
                    <Target className="w-12 h-12 md:w-16 md:h-16 mx-auto text-muted-foreground mb-4" />
                    <p className="font-heading text-base md:text-lg text-muted-foreground">NO TASKS FOUND</p>
                    <p className="font-mono text-xs md:text-sm text-muted-foreground mt-2">
                      {hasActiveFilters 
                        ? '// Try adjusting your filters' 
                        : '// Click "NEW TASK" to create your first mission'}
                    </p>
                  </div>
                ) : (
                  <DndContext 
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext 
                      items={filteredTasks.map(t => t.task_id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-3 md:space-y-4">
                        {filteredTasks.map((task) => (
                          <SortableTaskCard
                            key={task.task_id}
                            task={task}
                            categoryName={getCategoryName(task.category_id)}
                            categoryColor={getCategoryColor(task.category_id)}
                            onEdit={() => {
                              setEditingTask(task);
                              setTaskModalOpen(true);
                            }}
                            onDelete={() => handleDeleteTask(task.task_id)}
                            onComplete={() => handleCompleteTask(task.task_id)}
                            onStatusChange={(status) => handleUpdateTask(task.task_id, { status })}
                            onSubtaskToggle={handleSubtaskToggle}
                            onShare={() => handleShareTask(task)}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                )}
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* Task Modal */}
      <TaskModal
        open={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={editingTask 
          ? (data) => handleUpdateTask(editingTask.task_id, data)
          : handleCreateTask
        }
        task={editingTask}
        categories={categories}
      />

      {/* Achievement Modal */}
      <AchievementModal
        open={achievementModalOpen}
        onClose={() => setAchievementModalOpen(false)}
        user={user}
        stats={stats}
      />

      {/* Templates Modal */}
      <TemplatesModal
        open={templatesModalOpen}
        onClose={() => setTemplatesModalOpen(false)}
        categories={categories}
        onApplyTemplate={handleApplyTemplate}
      />

      {/* Analytics Modal */}
      <AnalyticsModal
        open={analyticsModalOpen}
        onClose={() => setAnalyticsModalOpen(false)}
      />

      {/* Calendar Modal */}
      <CalendarModal
        open={calendarModalOpen}
        onClose={() => setCalendarModalOpen(false)}
        onTaskClick={(task) => {
          setCalendarModalOpen(false);
          setEditingTask(task);
          setTaskModalOpen(true);
        }}
      />

      {/* Weekly Review Modal */}
      <WeeklyReviewModal
        open={weeklyReviewOpen}
        onClose={() => setWeeklyReviewOpen(false)}
      />

      {/* Settings Modal */}
      <SettingsModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
      />

      {/* Share Task Modal */}
      <ShareTaskModal
        open={shareTaskModalOpen}
        onClose={() => {
          setShareTaskModalOpen(false);
          setTaskToShare(null);
        }}
        task={taskToShare}
        onShare={(newSharedWith) => {
          if (taskToShare) {
            setTasks(prev => prev.map(t => 
              t.task_id === taskToShare.task_id 
                ? { ...t, shared_with: newSharedWith }
                : t
            ));
            setTaskToShare(prev => prev ? { ...prev, shared_with: newSharedWith } : null);
          }
        }}
      />
    </div>
  );
};

// Stat Card Component - Responsive
const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className="bg-card/50 border border-border/50 p-2 md:p-4 clip-cyber cyber-card">
    <div className="flex flex-col md:flex-row items-center md:items-center gap-1 md:gap-3 text-center md:text-left">
      <Icon className={`w-4 h-4 md:w-5 md:h-5 ${color}`} />
      <div>
        <p className="font-mono text-[8px] md:text-xs text-muted-foreground hidden md:block">{label}</p>
        <p className={`font-heading text-lg md:text-2xl font-bold ${color}`}>{value}</p>
        <p className="font-mono text-[8px] text-muted-foreground md:hidden">{label}</p>
      </div>
    </div>
  </div>
);

// Sortable Task Card Wrapper for DnD
const SortableTaskCard = (props) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.task.task_id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group">
      <div 
        {...attributes} 
        {...listeners}
        className="absolute left-0 top-0 bottom-0 w-6 flex items-center justify-center cursor-grab opacity-0 group-hover:opacity-100 transition-opacity z-10"
      >
        <GripVertical className="w-4 h-4 text-muted-foreground" />
      </div>
      <div className="pl-4">
        <TaskCard {...props} />
      </div>
    </div>
  );
};

export default Dashboard;
