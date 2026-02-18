import { useState, useEffect, useCallback } from 'react';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { 
  X, Play, Pause, RotateCcw, Coffee, Target, 
  Zap, Volume2, VolumeX, Maximize2, Minimize2
} from 'lucide-react';

const POMODORO_WORK = 25 * 60; // 25 minutes
const POMODORO_SHORT_BREAK = 5 * 60; // 5 minutes
const POMODORO_LONG_BREAK = 15 * 60; // 15 minutes
const POMODOROS_BEFORE_LONG_BREAK = 4;

export const FocusMode = ({ 
  tasks, 
  onComplete, 
  onClose,
  getCategoryName,
  getCategoryColor 
}) => {
  const [timeLeft, setTimeLeft] = useState(POMODORO_WORK);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [pomodorosCompleted, setPomodorosCompleted] = useState(0);
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Filter to only today's incomplete tasks
  const todayTasks = tasks.filter(task => {
    if (task.status === 'completed') return false;
    if (!task.due_date) return false;
    const today = new Date().toISOString().split('T')[0];
    return task.due_date.startsWith(today);
  });

  const currentTask = todayTasks[currentTaskIndex];

  // Timer logic
  useEffect(() => {
    let interval = null;
    
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      handleTimerComplete();
    }
    
    return () => clearInterval(interval);
  }, [isRunning, timeLeft]);

  const playSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const playBeep = (freq, start) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.frequency.value = freq;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.3, start);
        gain.gain.exponentialRampToValueAtTime(0.01, start + 0.5);
        osc.start(start);
        osc.stop(start + 0.5);
      };
      const now = audioContext.currentTime;
      playBeep(880, now);
      playBeep(1100, now + 0.6);
      playBeep(1320, now + 1.2);
    } catch (e) {
      console.log('Audio not available');
    }
  }, [soundEnabled]);

  const handleTimerComplete = () => {
    playSound();
    setIsRunning(false);
    
    if (!isBreak) {
      // Work session complete
      const newCount = pomodorosCompleted + 1;
      setPomodorosCompleted(newCount);
      
      // Determine break type
      if (newCount % POMODOROS_BEFORE_LONG_BREAK === 0) {
        setTimeLeft(POMODORO_LONG_BREAK);
      } else {
        setTimeLeft(POMODORO_SHORT_BREAK);
      }
      setIsBreak(true);
    } else {
      // Break complete, back to work
      setTimeLeft(POMODORO_WORK);
      setIsBreak(false);
    }
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(isBreak ? POMODORO_SHORT_BREAK : POMODORO_WORK);
  };

  const skipBreak = () => {
    setIsBreak(false);
    setTimeLeft(POMODORO_WORK);
    setIsRunning(false);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = isBreak 
    ? ((isBreak && pomodorosCompleted % POMODOROS_BEFORE_LONG_BREAK === 0 
        ? POMODORO_LONG_BREAK - timeLeft 
        : POMODORO_SHORT_BREAK - timeLeft) / (pomodorosCompleted % POMODOROS_BEFORE_LONG_BREAK === 0 
          ? POMODORO_LONG_BREAK 
          : POMODORO_SHORT_BREAK)) * 100
    : ((POMODORO_WORK - timeLeft) / POMODORO_WORK) * 100;

  const handleCompleteTask = () => {
    if (currentTask) {
      onComplete(currentTask.task_id);
      if (currentTaskIndex < todayTasks.length - 1) {
        setCurrentTaskIndex(prev => prev + 1);
      }
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  return (
    <div 
      className={`fixed inset-0 z-50 bg-background flex flex-col ${isFullscreen ? '' : ''}`}
      data-testid="focus-mode"
    >
      {/* Scanline effect */}
      <div className="absolute inset-0 pointer-events-none scanlines opacity-30" />
      
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border/30">
        <div className="flex items-center gap-3">
          <Target className="w-6 h-6 text-primary" />
          <h1 className="font-heading text-xl font-bold tracking-wider text-glow-pink">
            FOCUS MODE
          </h1>
          <Badge variant="outline" className="font-mono text-xs text-neon-cyan border-neon-cyan/50">
            {pomodorosCompleted} POMODOROS
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="text-muted-foreground hover:text-foreground"
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleFullscreen}
            className="text-muted-foreground hover:text-foreground"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-muted-foreground hover:text-destructive"
            data-testid="close-focus-mode"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 cyber-grid">
        {/* Timer Display */}
        <div className="text-center mb-8">
          <p className="font-mono text-sm text-muted-foreground mb-2">
            {isBreak ? '// BREAK TIME' : '// FOCUS SESSION'}
          </p>
          <div className={`font-heading text-8xl md:text-9xl font-black tracking-tighter ${
            isBreak ? 'text-neon-cyan text-glow-cyan' : 'text-primary text-glow-pink'
          }`}>
            {formatTime(timeLeft)}
          </div>
          
          {/* Progress bar */}
          <div className="w-80 md:w-96 h-2 bg-muted mt-6 mx-auto overflow-hidden">
            <div 
              className={`h-full transition-all duration-1000 ${
                isBreak ? 'bg-neon-cyan' : 'bg-primary'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Timer Controls */}
        <div className="flex items-center gap-4 mb-12">
          <Button
            variant="outline"
            size="icon"
            onClick={resetTimer}
            className="w-14 h-14 border-border hover:border-primary"
          >
            <RotateCcw className="w-6 h-6" />
          </Button>
          <Button
            onClick={toggleTimer}
            className={`w-20 h-20 rounded-full font-heading tracking-wider ${
              isBreak 
                ? 'bg-neon-cyan text-black hover:bg-neon-cyan/80' 
                : 'bg-primary text-primary-foreground hover:bg-primary/80'
            }`}
            data-testid="focus-timer-toggle"
          >
            {isRunning ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8 ml-1" />}
          </Button>
          {isBreak && (
            <Button
              variant="outline"
              size="icon"
              onClick={skipBreak}
              className="w-14 h-14 border-border hover:border-primary"
              title="Skip break"
            >
              <Coffee className="w-6 h-6" />
            </Button>
          )}
        </div>

        {/* Current Task */}
        {todayTasks.length > 0 ? (
          <div className="w-full max-w-2xl">
            <p className="font-mono text-xs text-muted-foreground mb-3 text-center">
              // CURRENT MISSION ({currentTaskIndex + 1}/{todayTasks.length})
            </p>
            {currentTask && (
              <div className={`bg-card/50 border-l-4 border border-border/30 p-6 clip-cyber backdrop-blur-sm ${
                currentTask.priority === 'urgent' ? 'border-l-destructive' :
                currentTask.priority === 'high' ? 'border-l-neon-orange' :
                currentTask.priority === 'medium' ? 'border-l-neon-yellow' : 'border-l-neon-green'
              }`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-heading text-2xl font-bold tracking-wide mb-2">
                      {currentTask.title}
                    </h3>
                    {currentTask.description && (
                      <p className="font-body text-muted-foreground mb-4">
                        {currentTask.description}
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant="outline" 
                        className="font-mono text-xs"
                        style={{ 
                          borderColor: getCategoryColor(currentTask.category_id), 
                          color: getCategoryColor(currentTask.category_id) 
                        }}
                      >
                        {getCategoryName(currentTask.category_id)}
                      </Badge>
                      <Badge 
                        variant="outline"
                        className={`font-mono text-xs ${
                          currentTask.priority === 'urgent' ? 'text-destructive border-destructive/50' :
                          currentTask.priority === 'high' ? 'text-neon-orange border-neon-orange/50' :
                          currentTask.priority === 'medium' ? 'text-neon-yellow border-neon-yellow/50' : 
                          'text-neon-green border-neon-green/50'
                        }`}
                      >
                        {currentTask.priority.toUpperCase()}
                      </Badge>
                    </div>
                    
                    {/* Subtasks */}
                    {currentTask.subtasks?.length > 0 && (
                      <div className="mt-4 space-y-2">
                        {currentTask.subtasks.map((st, idx) => (
                          <div key={st.subtask_id} className="flex items-center gap-2">
                            <div className={`w-4 h-4 border ${st.completed ? 'bg-neon-green border-neon-green' : 'border-muted-foreground'}`} />
                            <span className={`font-mono text-sm ${st.completed ? 'line-through text-muted-foreground' : ''}`}>
                              {st.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <Button
                    onClick={handleCompleteTask}
                    className="bg-neon-green text-black hover:bg-neon-green/80 font-heading tracking-wider"
                    data-testid="focus-complete-task"
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    COMPLETE
                  </Button>
                </div>
              </div>
            )}
            
            {/* Task Navigation */}
            {todayTasks.length > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                {todayTasks.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentTaskIndex(idx)}
                    className={`w-3 h-3 transition-colors ${
                      idx === currentTaskIndex 
                        ? 'bg-primary' 
                        : 'bg-muted hover:bg-muted-foreground'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center">
            <Target className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="font-heading text-xl text-muted-foreground">NO TASKS DUE TODAY</p>
            <p className="font-mono text-sm text-muted-foreground mt-2">
              // Add tasks with today's due date to focus on them
            </p>
          </div>
        )}
      </div>

      {/* Footer Stats */}
      <div className="p-4 border-t border-border/30 bg-card/30">
        <div className="flex justify-center gap-8">
          <div className="text-center">
            <p className="font-mono text-xs text-muted-foreground">FOCUS TIME</p>
            <p className="font-heading text-lg text-primary">
              {Math.floor((pomodorosCompleted * 25) / 60)}h {(pomodorosCompleted * 25) % 60}m
            </p>
          </div>
          <div className="text-center">
            <p className="font-mono text-xs text-muted-foreground">TASKS REMAINING</p>
            <p className="font-heading text-lg text-neon-cyan">
              {todayTasks.length}
            </p>
          </div>
          <div className="text-center">
            <p className="font-mono text-xs text-muted-foreground">SESSION</p>
            <p className="font-heading text-lg text-neon-yellow">
              {pomodorosCompleted + 1}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
