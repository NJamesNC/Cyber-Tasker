import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { 
  TrendingUp, Target, CheckCircle, Calendar, Percent
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const PRIORITY_COLORS = {
  low: '#00ff00',
  medium: '#fcee0a',
  high: '#ff6600',
  urgent: '#ff0000'
};

export const AnalyticsModal = ({ open, onClose }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open) {
      fetchAnalytics();
    }
  }, [open]);

  const fetchAnalytics = async () => {
    try {
      const response = await fetch(`${API_URL}/api/analytics`, {
        credentials: 'include',
      });
      if (response.ok) {
        setAnalytics(await response.json());
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-4xl clip-cyber max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl tracking-wider text-glow-pink">
            ANALYTICS DASHBOARD
          </DialogTitle>
          <DialogDescription className="sr-only">
            View your task completion statistics and productivity metrics
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[600px]">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : analytics ? (
            <div className="space-y-6 pr-4">
              {/* Summary Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatBox icon={Target} label="TOTAL TASKS" value={analytics.total_tasks} color="text-foreground" />
                <StatBox icon={CheckCircle} label="COMPLETED" value={analytics.total_completed} color="text-neon-green" />
                <StatBox icon={Percent} label="COMPLETION" value={`${analytics.completion_rate}%`} color="text-neon-cyan" />
                <StatBox icon={TrendingUp} label="AVG/DAY" value={analytics.avg_per_day} color="text-neon-yellow" />
              </div>

              {/* Daily Activity Chart */}
              <div className="bg-muted/30 border border-border/50 p-4 clip-cyber">
                <h3 className="font-heading text-lg tracking-wider mb-4">WEEKLY ACTIVITY</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={analytics.daily_stats}>
                    <XAxis dataKey="day" stroke="#888" fontSize={12} />
                    <YAxis stroke="#888" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#0a0a0a', 
                        border: '1px solid #333',
                        fontFamily: 'Share Tech Mono'
                      }} 
                    />
                    <Bar dataKey="completed" fill="#ff00ff" name="Completed" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="created" fill="#00ffff" name="Created" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Category Distribution */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-muted/30 border border-border/50 p-4 clip-cyber">
                  <h3 className="font-heading text-lg tracking-wider mb-4">BY CATEGORY</h3>
                  {analytics.tasks_by_category.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={analytics.tasks_by_category}
                          dataKey="count"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={70}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          labelLine={false}
                        >
                          {analytics.tasks_by_category.map((entry, index) => (
                            <Cell key={index} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#0a0a0a', 
                            border: '1px solid #333',
                            fontFamily: 'Share Tech Mono'
                          }} 
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground text-center py-8">No data</p>
                  )}
                </div>

                <div className="bg-muted/30 border border-border/50 p-4 clip-cyber">
                  <h3 className="font-heading text-lg tracking-wider mb-4">BY PRIORITY</h3>
                  {analytics.tasks_by_priority.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={analytics.tasks_by_priority}
                          dataKey="count"
                          nameKey="priority"
                          cx="50%"
                          cy="50%"
                          outerRadius={70}
                          label={({ priority, percent }) => `${priority?.toUpperCase()} ${(percent * 100).toFixed(0)}%`}
                          labelLine={false}
                        >
                          {analytics.tasks_by_priority.map((entry, index) => (
                            <Cell key={index} fill={PRIORITY_COLORS[entry.priority] || '#888'} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#0a0a0a', 
                            border: '1px solid #333',
                            fontFamily: 'Share Tech Mono'
                          }} 
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground text-center py-8">No data</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">Failed to load analytics</p>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

const StatBox = ({ icon: Icon, label, value, color }) => (
  <div className="bg-muted/30 border border-border/50 p-4 clip-cyber text-center">
    <Icon className={`w-6 h-6 ${color} mx-auto mb-2`} />
    <p className="font-mono text-xs text-muted-foreground">{label}</p>
    <p className={`font-heading text-2xl font-bold ${color}`}>{value}</p>
  </div>
);
