import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Settings, Volume2, Bell, Play } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ALARM_SOUNDS = [
  { value: 'default', label: 'DEFAULT', description: 'Classic beep sequence' },
  { value: 'gentle', label: 'GENTLE', description: 'Soft chime melody' },
  { value: 'urgent', label: 'URGENT', description: 'Alert siren' },
  { value: 'melody', label: 'MELODY', description: 'Musical tune' },
];

// Sound generators
const playSound = (soundType) => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const now = audioContext.currentTime;

    const playNote = (freq, start, duration, type = 'sine') => {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.connect(gain);
      gain.connect(audioContext.destination);
      osc.frequency.value = freq;
      osc.type = type;
      gain.gain.setValueAtTime(0.3, start);
      gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
      osc.start(start);
      osc.stop(start + duration);
    };

    switch (soundType) {
      case 'default':
        playNote(880, now, 0.3);
        playNote(1100, now + 0.35, 0.3);
        playNote(880, now + 0.7, 0.3);
        break;
      case 'gentle':
        playNote(523, now, 0.4);
        playNote(659, now + 0.4, 0.4);
        playNote(784, now + 0.8, 0.6);
        break;
      case 'urgent':
        playNote(800, now, 0.15, 'square');
        playNote(600, now + 0.15, 0.15, 'square');
        playNote(800, now + 0.3, 0.15, 'square');
        playNote(600, now + 0.45, 0.15, 'square');
        break;
      case 'melody':
        [523, 587, 659, 698, 784].forEach((freq, i) => {
          playNote(freq, now + i * 0.15, 0.2);
        });
        break;
      default:
        playNote(880, now, 0.3);
    }
  } catch (e) {
    console.log('Audio not available');
  }
};

export const SettingsModal = ({ open, onClose }) => {
  const [settings, setSettings] = useState({
    default_alarm_sound: 'default',
    notifications_enabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      fetchSettings();
    }
  }, [open]);

  const fetchSettings = async () => {
    try {
      const response = await fetch(`${API_URL}/api/settings`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        toast.success('Settings saved');
        onClose();
      } else {
        toast.error('Failed to save settings');
      }
    } catch (error) {
      toast.error('Error saving settings');
    } finally {
      setSaving(false);
    }
  };

  const previewSound = (soundType) => {
    playSound(soundType);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-md clip-cyber">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl tracking-wider text-glow-pink flex items-center gap-2">
            <Settings className="w-5 h-5" />
            SETTINGS
          </DialogTitle>
          <DialogDescription className="sr-only">
            Configure your app preferences
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Default Alarm Sound */}
            <div className="space-y-3">
              <Label className="font-mono text-xs text-muted-foreground flex items-center gap-2">
                <Volume2 className="w-3 h-3" />
                DEFAULT ALARM SOUND
              </Label>
              <div className="space-y-2">
                {ALARM_SOUNDS.map((sound) => (
                  <div
                    key={sound.value}
                    className={`flex items-center justify-between p-3 border transition-colors cursor-pointer ${
                      settings.default_alarm_sound === sound.value
                        ? 'border-primary bg-primary/10'
                        : 'border-border/50 hover:border-border'
                    }`}
                    onClick={() => setSettings(prev => ({ ...prev, default_alarm_sound: sound.value }))}
                  >
                    <div>
                      <p className="font-heading text-sm tracking-wide">{sound.label}</p>
                      <p className="font-mono text-xs text-muted-foreground">{sound.description}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        previewSound(sound.value);
                      }}
                      className="text-muted-foreground hover:text-primary"
                      data-testid={`preview-${sound.value}`}
                    >
                      <Play className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Notifications Toggle */}
            <div className="flex items-center justify-between p-3 bg-muted/30 border border-border/50">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="font-heading text-sm tracking-wide">NOTIFICATIONS</p>
                  <p className="font-mono text-xs text-muted-foreground">Enable browser notifications</p>
                </div>
              </div>
              <Switch
                checked={settings.notifications_enabled}
                onCheckedChange={(checked) => setSettings(prev => ({ ...prev, notifications_enabled: checked }))}
                data-testid="notifications-toggle"
              />
            </div>

            {/* Save Button */}
            <Button
              onClick={handleSave}
              disabled={saving}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/80 font-heading tracking-wider"
              data-testid="save-settings-btn"
            >
              {saving ? 'SAVING...' : 'SAVE SETTINGS'}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

// Export the playSound function for use elsewhere
export { playSound };
