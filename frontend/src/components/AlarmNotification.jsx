import { useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Bell, X, CheckCircle } from 'lucide-react';

// Audio for alarm notification
const playAlarmSound = () => {
  try {
    // Create a simple beep sound using Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    const playBeep = (frequency, startTime) => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.3);
      
      oscillator.start(startTime);
      oscillator.stop(startTime + 0.3);
    };
    
    // Play a sequence of beeps
    const now = audioContext.currentTime;
    playBeep(880, now);
    playBeep(1100, now + 0.35);
    playBeep(880, now + 0.7);
  } catch (error) {
    console.log('Audio playback not available:', error);
  }
};

export const AlarmNotification = ({ alarms, onDismiss, onComplete }) => {
  const hasPlayedSound = useRef(false);

  useEffect(() => {
    if (alarms.length > 0 && !hasPlayedSound.current) {
      playAlarmSound();
      hasPlayedSound.current = true;
    }
    
    if (alarms.length === 0) {
      hasPlayedSound.current = false;
    }
  }, [alarms]);

  if (alarms.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-3 max-w-md" data-testid="alarm-notification">
      {alarms.map((alarm) => (
        <div
          key={alarm.task_id}
          className="bg-card border-2 border-primary p-4 clip-cyber pulse-alarm backdrop-blur-sm animate-fade-in"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-primary/20 flex items-center justify-center clip-cyber">
              <Bell className="w-5 h-5 text-primary animate-bounce" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-mono text-xs text-primary mb-1">// ALARM TRIGGERED</p>
              <h4 className="font-heading text-lg font-bold tracking-wide truncate">
                {alarm.title}
              </h4>
              {alarm.description && (
                <p className="font-body text-sm text-muted-foreground mt-1 line-clamp-2">
                  {alarm.description}
                </p>
              )}
              <div className="flex items-center gap-2 mt-3">
                <Button
                  size="sm"
                  onClick={() => {
                    onComplete(alarm.task_id);
                    onDismiss(alarm.task_id);
                  }}
                  className="bg-neon-green text-black hover:bg-neon-green/80 font-heading tracking-wider text-xs"
                  data-testid={`alarm-complete-${alarm.task_id}`}
                >
                  <CheckCircle className="w-3 h-3 mr-1" />
                  COMPLETE
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onDismiss(alarm.task_id)}
                  className="border-border font-heading tracking-wider text-xs"
                  data-testid={`alarm-dismiss-${alarm.task_id}`}
                >
                  <X className="w-3 h-3 mr-1" />
                  DISMISS
                </Button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
