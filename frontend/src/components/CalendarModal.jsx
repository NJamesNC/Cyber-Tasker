import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { ChevronLeft, ChevronRight, Circle, CheckCircle } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarModal = ({ open, onClose, onTaskClick }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [calendarData, setCalendarData] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);

  useEffect(() => {
    if (open) {
      fetchCalendarData();
    }
  }, [open, currentMonth]);

  const fetchCalendarData = async () => {
    const monthStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`;
    try {
      const response = await fetch(`${API_URL}/api/calendar?month=${monthStr}`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setCalendarData(data.tasks_by_date || {});
      }
    } catch (error) {
      console.error('Error fetching calendar:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();
    
    const days = [];
    // Previous month days
    for (let i = 0; i < startingDay; i++) {
      days.push({ day: null, isCurrentMonth: false });
    }
    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({ 
        day: i, 
        isCurrentMonth: true, 
        dateStr,
        tasks: calendarData[dateStr] || []
      });
    }
    return days;
  };

  const prevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
    setSelectedDate(null);
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
    setSelectedDate(null);
  };

  const days = getDaysInMonth(currentMonth);
  const today = new Date().toISOString().split('T')[0];
  const selectedTasks = selectedDate ? calendarData[selectedDate] || [] : [];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-4xl clip-cyber max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl tracking-wider text-glow-pink">
            CALENDAR VIEW
          </DialogTitle>
          <DialogDescription className="sr-only">
            View your tasks organized by date
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-4">
          {/* Calendar Grid */}
          <div className="flex-1">
            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-4">
              <Button variant="ghost" size="icon" onClick={prevMonth}>
                <ChevronLeft className="w-5 h-5" />
              </Button>
              <h3 className="font-heading text-xl tracking-wider">
                {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' }).toUpperCase()}
              </h3>
              <Button variant="ghost" size="icon" onClick={nextMonth}>
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>

            {/* Day Headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {DAYS.map(day => (
                <div key={day} className="text-center font-mono text-xs text-muted-foreground py-2">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Days */}
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {days.map((dayInfo, index) => (
                  <div
                    key={index}
                    onClick={() => dayInfo.isCurrentMonth && dayInfo.tasks?.length > 0 && setSelectedDate(dayInfo.dateStr)}
                    className={`
                      min-h-[60px] p-1 border transition-colors cursor-pointer
                      ${dayInfo.isCurrentMonth ? 'bg-muted/20 border-border/30' : 'bg-transparent border-transparent'}
                      ${dayInfo.dateStr === today ? 'border-primary' : ''}
                      ${dayInfo.dateStr === selectedDate ? 'border-neon-cyan bg-neon-cyan/10' : ''}
                      ${dayInfo.tasks?.length > 0 ? 'hover:border-primary/50' : ''}
                    `}
                  >
                    {dayInfo.isCurrentMonth && (
                      <>
                        <span className={`font-mono text-xs ${dayInfo.dateStr === today ? 'text-primary' : 'text-muted-foreground'}`}>
                          {dayInfo.day}
                        </span>
                        {dayInfo.tasks?.length > 0 && (
                          <div className="mt-1 space-y-0.5">
                            {dayInfo.tasks.slice(0, 2).map((task, i) => (
                              <div 
                                key={i}
                                className={`text-[8px] truncate px-1 py-0.5 ${
                                  task.status === 'completed' ? 'bg-neon-green/20 text-neon-green' : 
                                  task.priority === 'urgent' ? 'bg-destructive/20 text-destructive' :
                                  'bg-primary/20 text-primary'
                                }`}
                              >
                                {task.title}
                              </div>
                            ))}
                            {dayInfo.tasks.length > 2 && (
                              <span className="text-[8px] text-muted-foreground">+{dayInfo.tasks.length - 2} more</span>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Selected Date Tasks */}
          {selectedDate && (
            <div className="w-64 border-l border-border/50 pl-4">
              <h4 className="font-heading text-sm tracking-wider mb-3">
                {new Date(selectedDate + 'T00:00:00').toLocaleDateString('default', { 
                  weekday: 'long', 
                  month: 'short', 
                  day: 'numeric' 
                }).toUpperCase()}
              </h4>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2 pr-2">
                  {selectedTasks.map((task) => (
                    <div 
                      key={task.task_id}
                      className="bg-muted/30 border border-border/50 p-2 cursor-pointer hover:border-primary/50 transition-colors"
                      onClick={() => onTaskClick && onTaskClick(task)}
                    >
                      <div className="flex items-center gap-2">
                        {task.status === 'completed' ? (
                          <CheckCircle className="w-3 h-3 text-neon-green flex-shrink-0" />
                        ) : (
                          <Circle className="w-3 h-3 text-neon-yellow flex-shrink-0" />
                        )}
                        <span className={`font-body text-sm truncate ${task.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>
                          {task.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mt-1 ml-5">
                        <Badge 
                          variant="outline" 
                          className={`text-[8px] py-0 ${
                            task.priority === 'urgent' ? 'text-destructive border-destructive/50' :
                            task.priority === 'high' ? 'text-neon-orange border-neon-orange/50' :
                            task.priority === 'medium' ? 'text-neon-yellow border-neon-yellow/50' :
                            'text-neon-green border-neon-green/50'
                          }`}
                        >
                          {task.priority?.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
