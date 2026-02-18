import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { TaskCard } from '../components/TaskCard';
import { TaskModal } from '../components/TaskModal';
import { AchievementModal } from '../components/AchievementModal';
import { AlarmNotification } from '../components/AlarmNotification';
import { Toaster } from '../components/ui/sonner';
import { toast } from 'sonner';
import { 
  Plus, LogOut, Zap, Target, Trophy, Flame, Clock, 
  CheckCircle, Circle, PlayCircle, AlertTriangle,
  User, Settings, ChevronRight
} from 'lucide-react';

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

  // Check authentication
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/');
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Fetch data
  const fetchData = useCallback(async () => {
    if (!isAuthenticated) return;
    
    try {
      const [tasksRes, categoriesRes, statsRes] = await Promise.all([
        fetch(`${API_URL}/api/tasks`, { credentials: 'include' }),
        fetch(`${API_URL}/api/categories`, { credentials: 'include' }),
        fetch(`${API_URL}/api/stats`, { credentials: 'include' }),
      ]);

      if (tasksRes.ok) setTasks(await tasksRes.json());
      if (categoriesRes.ok) setCategories(await categoriesRes.json());
      if (statsRes.ok) setStats(await statsRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Check for alarms
  useEffect(() => {
    const checkAlarms = () => {
      const now = new Date();
      const triggeredAlarms = tasks.filter(task => {
        if (!task.alarm_enabled || !task.alarm_time || task.status === 'completed') {
          return false;
        }
        const alarmTime = new Date(task.alarm_time);
        const diff = Math.abs(now - alarmTime) / 1000 / 60; // difference in minutes
        return diff < 1; // within 1 minute
      });
      
      if (triggeredAlarms.length > 0) {
        setActiveAlarms(triggeredAlarms);
      }
    };

    const interval = setInterval(checkAlarms, 30000); // Check every 30 seconds
    checkAlarms(); // Initial check
    
    return () => clearInterval(interval);
  }, [tasks]);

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
        
        // Show XP notification
        if (result.xp_earned > 0) {
          toast.success(`+${result.xp_earned} XP earned!`, {
            description: result.level_up ? '🎉 LEVEL UP!' : undefined,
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
        
        // Refresh user and stats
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

  // Filter tasks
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
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-primary clip-cyber flex items-center justify-center">
              <Zap className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-bold tracking-wider text-glow-pink">
                NEONNEXUS
              </h1>
              <p className="font-mono text-xs text-muted-foreground">
                // {user?.name || 'OPERATOR'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* User Stats */}
            <div 
              className="hidden md:flex items-center gap-6 bg-card/50 border border-border/50 px-6 py-2 clip-cyber cursor-pointer hover:border-primary/50 transition-colors"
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
                <span className="font-mono text-sm text-neon-orange">{stats?.streak_days || 0} STREAK</span>
              </div>
            </div>

            {/* User Avatar */}
            <div className="flex items-center gap-3">
              {user?.picture ? (
                <img 
                  src={user.picture} 
                  alt={user.name}
                  className="w-10 h-10 border-2 border-primary"
                />
              ) : (
                <div className="w-10 h-10 bg-primary/20 border-2 border-primary flex items-center justify-center">
                  <User className="w-5 h-5 text-primary" />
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
        <div className="px-6 pb-4">
          <div className="flex items-center gap-4">
            <span className="font-mono text-xs text-muted-foreground">XP TO NEXT LEVEL</span>
            <div className="flex-1 h-2 bg-muted overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-primary to-secondary progress-glow transition-all duration-500"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
            <span className="font-mono text-xs text-primary">{stats?.xp_to_next_level || 100}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6 md:p-8 lg:p-12">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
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
            label="IN PROGRESS" 
            value={stats?.in_progress || 0} 
            color="text-neon-cyan" 
          />
          <StatCard 
            icon={CheckCircle} 
            label="COMPLETED" 
            value={stats?.completed || 0} 
            color="text-neon-green" 
          />
          <StatCard 
            icon={Clock} 
            label="DUE TODAY" 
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
          <div className="flex items-center justify-between p-6 border-b border-border/50">
            <h2 className="font-heading text-2xl font-bold tracking-wider">MISSION LOG</h2>
            <Button
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
              className="btn-cyber bg-primary text-primary-foreground hover:bg-primary/80 font-heading tracking-widest clip-cyber"
              data-testid="add-task-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              NEW TASK
            </Button>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="px-6 pt-4">
              <TabsList className="bg-muted/50 p-1">
                <TabsTrigger value="all" className="font-heading tracking-wider data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  ALL
                </TabsTrigger>
                <TabsTrigger value="pending" className="font-heading tracking-wider data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  PENDING
                </TabsTrigger>
                <TabsTrigger value="in_progress" className="font-heading tracking-wider data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  IN PROGRESS
                </TabsTrigger>
                <TabsTrigger value="completed" className="font-heading tracking-wider data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  COMPLETED
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value={activeTab} className="p-6 pt-4">
              <ScrollArea className="h-[500px]">
                {filteredTasks.length === 0 ? (
                  <div className="text-center py-12">
                    <Target className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                    <p className="font-heading text-lg text-muted-foreground">NO TASKS FOUND</p>
                    <p className="font-mono text-sm text-muted-foreground mt-2">
                      // Click "NEW TASK" to create your first mission
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredTasks.map((task) => (
                      <TaskCard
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
                      />
                    ))}
                  </div>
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
    </div>
  );
};

// Stat Card Component
const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className="bg-card/50 border border-border/50 p-4 clip-cyber cyber-card">
    <div className="flex items-center gap-3">
      <Icon className={`w-5 h-5 ${color}`} />
      <div>
        <p className="font-mono text-xs text-muted-foreground">{label}</p>
        <p className={`font-heading text-2xl font-bold ${color}`}>{value}</p>
      </div>
    </div>
  </div>
);

export default Dashboard;
