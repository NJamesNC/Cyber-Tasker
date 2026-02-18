import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
import { CalendarIcon, Bell, X, Repeat, Plus } from 'lucide-react';
import { format } from 'date-fns';

const priorities = [
  { value: 'low', label: 'LOW', color: 'text-neon-green' },
  { value: 'medium', label: 'MEDIUM', color: 'text-neon-yellow' },
  { value: 'high', label: 'HIGH', color: 'text-neon-orange' },
  { value: 'urgent', label: 'URGENT', color: 'text-destructive' },
];

const recurrenceOptions = [
  { value: 'none', label: 'NO REPEAT' },
  { value: 'daily', label: 'DAILY' },
  { value: 'weekly', label: 'WEEKLY' },
  { value: 'monthly', label: 'MONTHLY' },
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
    recurrence: 'none',
    subtasks: [],
  });
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [alarmPickerOpen, setAlarmPickerOpen] = useState(false);
  const [newSubtask, setNewSubtask] = useState('');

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
        recurrence: task.recurrence || 'none',
        subtasks: task.subtasks || [],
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
        recurrence: 'none',
        subtasks: [],
      });
    }
    setNewSubtask('');
  }, [task, open]);

  const addSubtask = () => {
    if (newSubtask.trim()) {
      setFormData(prev => ({
        ...prev,
        subtasks: [...prev.subtasks, { title: newSubtask.trim(), completed: false }]
      }));
      setNewSubtask('');
    }
  };

  const removeSubtask = (index) => {
    setFormData(prev => ({
      ...prev,
      subtasks: prev.subtasks.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const submitData = {
      ...formData,
      due_date: formData.due_date ? formData.due_date.toISOString() : null,
      alarm_time: formData.alarm_time ? formData.alarm_time.toISOString() : null,
      recurrence: formData.recurrence === 'none' ? null : formData.recurrence,
    };
    
    onSave(submitData);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-lg clip-cyber max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl md:text-2xl tracking-wider text-glow-pink">
            {task ? 'EDIT TASK' : 'NEW TASK'}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {task ? 'Edit your existing task' : 'Create a new task with title, description, category, priority, due date, and optional recurring schedule'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6" data-testid="task-form">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="font-mono text-xs md:text-sm text-muted-foreground">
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
            <Label htmlFor="description" className="font-mono text-xs md:text-sm text-muted-foreground">
              DESCRIPTION
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter task description..."
              className="bg-input border-border font-body min-h-[80px] md:min-h-[100px]"
              data-testid="task-description-input"
            />
          </div>

          {/* Category & Priority Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Category */}
            <div className="space-y-2">
              <Label className="font-mono text-xs md:text-sm text-muted-foreground">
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
              <Label className="font-mono text-xs md:text-sm text-muted-foreground">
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

          {/* Due Date & Recurrence Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Due Date */}
            <div className="space-y-2">
              <Label className="font-mono text-xs md:text-sm text-muted-foreground">
                DUE DATE
              </Label>
              <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-body bg-input border-border text-sm"
                    data-testid="task-due-date-btn"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 flex-shrink-0" />
                    <span className="truncate">
                      {formData.due_date ? (
                        format(formData.due_date, 'MMM d, yyyy')
                      ) : (
                        'Select date'
                      )}
                    </span>
                    {formData.due_date && (
                      <X 
                        className="ml-auto h-4 w-4 hover:text-destructive flex-shrink-0" 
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

            {/* Recurrence */}
            <div className="space-y-2">
              <Label className="font-mono text-xs md:text-sm text-muted-foreground flex items-center gap-2">
                <Repeat className="w-3 h-3" />
                REPEAT
              </Label>
              <Select
                value={formData.recurrence}
                onValueChange={(value) => setFormData(prev => ({ ...prev, recurrence: value }))}
              >
                <SelectTrigger className="bg-input border-border font-body" data-testid="task-recurrence-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  {recurrenceOptions.map((r) => (
                    <SelectItem 
                      key={r.value} 
                      value={r.value}
                      className="font-mono"
                    >
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Alarm */}
          <div className="space-y-4 p-3 md:p-4 bg-muted/30 border border-border/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className={`w-4 h-4 ${formData.alarm_enabled ? 'text-primary' : 'text-muted-foreground'}`} />
                <Label className="font-mono text-xs md:text-sm text-muted-foreground">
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
                    className="w-full justify-start text-left font-body bg-input border-border text-sm"
                    data-testid="task-alarm-time-btn"
                  >
                    <Bell className="mr-2 h-4 w-4 text-primary flex-shrink-0" />
                    <span className="truncate">
                      {formData.alarm_time ? (
                        format(formData.alarm_time, 'MMM d, yyyy h:mm a')
                      ) : (
                        'Select alarm time'
                      )}
                    </span>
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
                        className="bg-input border-border font-mono text-sm flex-1"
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

          {/* Subtasks */}
          <div className="space-y-2">
            <Label className="font-mono text-xs md:text-sm text-muted-foreground">
              SUBTASKS / CHECKLIST
            </Label>
            <div className="flex gap-2">
              <Input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Add a subtask..."
                className="bg-input border-border font-body"
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSubtask())}
                data-testid="subtask-input"
              />
              <Button type="button" onClick={addSubtask} variant="outline" size="sm">
                ADD
              </Button>
            </div>
            {formData.subtasks.length > 0 && (
              <div className="space-y-1 mt-2 max-h-32 overflow-y-auto">
                {formData.subtasks.map((st, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-muted/30 px-3 py-2">
                    <span className="font-mono text-sm truncate">{st.title}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSubtask(idx)}
                      className="text-destructive hover:bg-destructive/10 h-6 w-6 p-0 flex-shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="font-heading tracking-wider border-border order-2 sm:order-1"
              data-testid="task-cancel-btn"
            >
              CANCEL
            </Button>
            <Button
              type="submit"
              className="btn-cyber bg-primary text-primary-foreground hover:bg-primary/80 font-heading tracking-wider clip-cyber order-1 sm:order-2"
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
