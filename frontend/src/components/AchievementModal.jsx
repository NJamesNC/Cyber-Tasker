import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import { Progress } from './ui/progress';
import { ScrollArea } from './ui/scroll-area';
import { 
  Trophy, Star, Flame, Zap, Target, Lock, 
  CheckCircle, Award
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const iconMap = {
  star: Star,
  trophy: Trophy,
  flame: Flame,
  zap: Zap,
  target: Target,
  award: Award,
};

export const AchievementModal = ({ open, onClose, user, stats }) => {
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open) {
      fetchAchievements();
    }
  }, [open]);

  const fetchAchievements = async () => {
    try {
      const response = await fetch(`${API_URL}/api/achievements`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setAchievements(data.achievements || []);
      }
    } catch (error) {
      console.error('Error fetching achievements:', error);
    } finally {
      setLoading(false);
    }
  };

  const xpProgress = stats ? ((stats.xp % 100) / 100) * 100 : 0;
  const unlockedCount = achievements.filter(a => a.unlocked).length;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-2xl clip-cyber max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl tracking-wider text-glow-pink">
            OPERATOR PROFILE
          </DialogTitle>
          <DialogDescription className="sr-only">
            View your XP, level, streak, completed tasks, and achievement badges
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* User Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatBox 
              icon={Zap} 
              label="TOTAL XP" 
              value={stats?.xp || 0} 
              color="text-neon-yellow" 
            />
            <StatBox 
              icon={Target} 
              label="LEVEL" 
              value={stats?.level || 1} 
              color="text-neon-cyan" 
            />
            <StatBox 
              icon={Flame} 
              label="STREAK" 
              value={`${stats?.streak_days || 0} DAYS`} 
              color="text-neon-orange" 
            />
            <StatBox 
              icon={CheckCircle} 
              label="COMPLETED" 
              value={stats?.tasks_completed || 0} 
              color="text-neon-green" 
            />
          </div>

          {/* XP Progress */}
          <div className="bg-muted/30 border border-border/50 p-4 clip-cyber">
            <div className="flex items-center justify-between mb-2">
              <span className="font-heading text-sm tracking-wider">
                LEVEL {stats?.level || 1}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {stats?.xp_to_next_level || 100} XP TO NEXT LEVEL
              </span>
            </div>
            <div className="h-3 bg-muted overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-primary to-secondary progress-glow transition-all duration-500"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
          </div>

          {/* Achievements */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading text-lg tracking-wider">
                ACHIEVEMENTS
              </h3>
              <span className="font-mono text-sm text-primary">
                {unlockedCount}/{achievements.length} UNLOCKED
              </span>
            </div>

            <ScrollArea className="h-[300px]">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {achievements.map((achievement) => {
                    const Icon = iconMap[achievement.icon] || Trophy;
                    return (
                      <div
                        key={achievement.id}
                        className={`
                          relative p-4 border clip-cyber transition-colors duration-200
                          ${achievement.unlocked 
                            ? 'bg-primary/10 border-primary/50 cyber-card' 
                            : 'bg-muted/20 border-border/30 opacity-60'
                          }
                        `}
                        data-testid={`achievement-${achievement.id}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`
                            w-12 h-12 flex items-center justify-center clip-cyber
                            ${achievement.unlocked ? 'bg-primary/20' : 'bg-muted'}
                          `}>
                            {achievement.unlocked ? (
                              <Icon className="w-6 h-6 text-primary" />
                            ) : (
                              <Lock className="w-5 h-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className={`font-heading text-sm tracking-wide mb-1 ${
                              achievement.unlocked ? 'text-foreground' : 'text-muted-foreground'
                            }`}>
                              {achievement.name}
                            </h4>
                            <p className="font-body text-xs text-muted-foreground line-clamp-2">
                              {achievement.description}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <Zap className="w-3 h-3 text-neon-yellow" />
                              <span className="font-mono text-xs text-neon-yellow">
                                +{achievement.xp} XP
                              </span>
                            </div>
                          </div>
                        </div>

                        {achievement.unlocked && (
                          <div className="absolute top-2 right-2">
                            <CheckCircle className="w-5 h-5 text-neon-green" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const StatBox = ({ icon: Icon, label, value, color }) => (
  <div className="bg-muted/30 border border-border/50 p-3 clip-cyber text-center">
    <Icon className={`w-6 h-6 ${color} mx-auto mb-1`} />
    <p className="font-mono text-xs text-muted-foreground">{label}</p>
    <p className={`font-heading text-lg font-bold ${color}`}>{value}</p>
  </div>
);
