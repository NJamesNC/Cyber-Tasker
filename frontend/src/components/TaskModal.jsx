import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Switch } from './ui/switch';
import { Calendar } from './ui/calendar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from './ui/popover';
import { CalendarIcon, Bell, X } from 'lucide-react';
import { format } from 'date-fns';

const priorities = [
  { value: 'low', label: 'LOW', color: 'text-neon-green' },
  { value: 'medium', label: 'MEDIUM', color: 'text-neon-yellow' },
  { value: 'high', label: 'HIGH', color: 'text-neon-orange' },
  { value: 'urgent', label: 'URGENT', color: 'text-destructive' },
];

export const TaskModal = ({ open, onClose, onSave, task, categories }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category_id: '',
    priority: 'medium',
    due_date: null,
    alarm_time: null,
    alarm_enabled: false,
  });
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [alarmPickerOpen, setAlarmPickerOpen] = useState(false);

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || '',
        description: task.description || '',
        category_id: task.category_id || '',
        priority: task.priority || 'medium',
        due_date: task.due_date ? new Date(task.due_date) : null,
        alarm_time: task.alarm_time ? new Date(task.alarm_time) : null,
        alarm_enabled: task.alarm_enabled || false,
      });
    } else {
      setFormData({
        title: '',
        description: '',
        category_id: '',
        priority: 'medium',
        due_date: null,
        alarm_time: null,
        alarm_enabled: false,
      });
    }
  }, [task, open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const submitData = {
      ...formData,
      due_date: formData.due_date ? formData.due_date.toISOString() : null,
      alarm_time: formData.alarm_time ? formData.alarm_time.toISOString() : null,
    };
    
    onSave(submitData);
  };

  const handleAlarmTimeChange = (date) => {
    setFormData(prev => ({
      ...prev,
      alarm_time: date,
      alarm_enabled: !!date,
    }));
    setAlarmPickerOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-lg clip-cyber">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl tracking-wider text-glow-pink">
            {task ? 'EDIT TASK' : 'NEW TASK'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6" data-testid="task-form">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="font-mono text-sm text-muted-foreground">
              TITLE *
            </Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Enter task title..."
              className="bg-input border-border font-body"
              required
              data-testid="task-title-input"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="font-mono text-sm text-muted-foreground">
              DESCRIPTION
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter task description..."
              className="bg-input border-border font-body min-h-[100px]"
              data-testid="task-description-input"
            />
          </div>

          {/* Category & Priority Row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Category */}
            <div className="space-y-2">
              <Label className="font-mono text-sm text-muted-foreground">
                CATEGORY
              </Label>
              <Select
                value={formData.category_id}
                onValueChange={(value) => setFormData(prev => ({ ...prev, category_id: value }))}
              >
                <SelectTrigger className="bg-input border-border font-body" data-testid="task-category-select">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  {categories.map((cat) => (
                    <SelectItem 
                      key={cat.category_id} 
                      value={cat.category_id}
                      className="font-body"
                    >
                      <span className="flex items-center gap-2">
                        <span 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: cat.color }}
                        />
                        {cat.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Priority */}
            <div className="space-y-2">
              <Label className="font-mono text-sm text-muted-foreground">
                PRIORITY
              </Label>
              <Select
                value={formData.priority}
                onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value }))}
              >
                <SelectTrigger className="bg-input border-border font-body" data-testid="task-priority-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  {priorities.map((p) => (
                    <SelectItem 
                      key={p.value} 
                      value={p.value}
                      className={`font-mono ${p.color}`}
                    >
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Due Date */}
          <div className="space-y-2">
            <Label className="font-mono text-sm text-muted-foreground">
              DUE DATE
            </Label>
            <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-body bg-input border-border"
                  data-testid="task-due-date-btn"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {formData.due_date ? (
                    format(formData.due_date, 'PPP')
                  ) : (
                    <span className="text-muted-foreground">Select due date</span>
                  )}
                  {formData.due_date && (
                    <X 
                      className="ml-auto h-4 w-4 hover:text-destructive" 
                      onClick={(e) => {
                        e.stopPropagation();
                        setFormData(prev => ({ ...prev, due_date: null }));
                      }}
                    />
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-card border-border" align="start">
                <Calendar
                  mode="single"
                  selected={formData.due_date}
                  onSelect={(date) => {
                    setFormData(prev => ({ ...prev, due_date: date }));
                    setDatePickerOpen(false);
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Alarm */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className={`w-4 h-4 ${formData.alarm_enabled ? 'text-primary' : 'text-muted-foreground'}`} />
                <Label className="font-mono text-sm text-muted-foreground">
                  SET ALARM
                </Label>
              </div>
              <Switch
                checked={formData.alarm_enabled}
                onCheckedChange={(checked) => {
                  if (!checked) {
                    setFormData(prev => ({ ...prev, alarm_enabled: false, alarm_time: null }));
                  } else {
                    setFormData(prev => ({ ...prev, alarm_enabled: true }));
                  }
                }}
                data-testid="task-alarm-switch"
              />
            </div>

            {formData.alarm_enabled && (
              <Popover open={alarmPickerOpen} onOpenChange={setAlarmPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-body bg-input border-border"
                    data-testid="task-alarm-time-btn"
                  >
                    <Bell className="mr-2 h-4 w-4 text-primary" />
                    {formData.alarm_time ? (
                      format(formData.alarm_time, 'PPP p')
                    ) : (
                      <span className="text-muted-foreground">Select alarm date & time</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-4 bg-card border-border" align="start">
                  <div className="space-y-4">
                    <Calendar
                      mode="single"
                      selected={formData.alarm_time}
                      onSelect={(date) => {
                        if (date) {
                          const newDate = new Date(date);
                          if (formData.alarm_time) {
                            newDate.setHours(formData.alarm_time.getHours());
                            newDate.setMinutes(formData.alarm_time.getMinutes());
                          } else {
                            newDate.setHours(9, 0, 0, 0);
                          }
                          setFormData(prev => ({ ...prev, alarm_time: newDate }));
                        }
                      }}
                      initialFocus
                    />
                    <div className="flex items-center gap-2">
                      <Label className="font-mono text-xs text-muted-foreground">TIME:</Label>
                      <Input
                        type="time"
                        className="bg-input border-border font-mono text-sm"
                        value={formData.alarm_time ? format(formData.alarm_time, 'HH:mm') : '09:00'}
                        onChange={(e) => {
                          const [hours, minutes] = e.target.value.split(':');
                          const newDate = formData.alarm_time ? new Date(formData.alarm_time) : new Date();
                          newDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                          setFormData(prev => ({ ...prev, alarm_time: newDate }));
                        }}
                      />
                      <Button 
                        size="sm" 
                        onClick={() => setAlarmPickerOpen(false)}
                        className="bg-primary text-primary-foreground"
                      >
                        SET
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="font-heading tracking-wider border-border"
              data-testid="task-cancel-btn"
            >
              CANCEL
            </Button>
            <Button
              type="submit"
              className="btn-cyber bg-primary text-primary-foreground hover:bg-primary/80 font-heading tracking-wider clip-cyber"
              data-testid="task-save-btn"
            >
              {task ? 'UPDATE' : 'CREATE'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
