import { useState } from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Checkbox } from './ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from './ui/dropdown-menu';
import { 
  MoreVertical, Edit, Trash2, CheckCircle, Clock, 
  AlertTriangle, Bell, Circle, PlayCircle, Repeat, ChevronDown, ChevronUp, ListChecks
} from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const priorityConfig = {
  low: { color: 'bg-neon-green/20 text-neon-green border-neon-green/50', label: 'LOW' },
  medium: { color: 'bg-neon-yellow/20 text-neon-yellow border-neon-yellow/50', label: 'MEDIUM' },
  high: { color: 'bg-neon-orange/20 text-neon-orange border-neon-orange/50', label: 'HIGH' },
  urgent: { color: 'bg-destructive/20 text-destructive border-destructive/50', label: 'URGENT' },
};

const statusConfig = {
  pending: { icon: Circle, color: 'text-neon-yellow', label: 'PENDING' },
  in_progress: { icon: PlayCircle, color: 'text-neon-cyan', label: 'IN PROGRESS' },
  completed: { icon: CheckCircle, color: 'text-neon-green', label: 'COMPLETED' },
};

export const TaskCard = ({ 
  task, 
  categoryName, 
  categoryColor, 
  onEdit, 
  onDelete, 
  onComplete,
  onStatusChange,
  onSubtaskToggle
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [showSubtasks, setShowSubtasks] = useState(false);
  
  const priority = priorityConfig[task.priority] || priorityConfig.medium;
  const status = statusConfig[task.status] || statusConfig.pending;
  const StatusIcon = status.icon;
  
  const dueDate = task.due_date ? new Date(task.due_date) : null;
  const isOverdue = dueDate && isPast(dueDate) && task.status !== 'completed';
  const isDueToday = dueDate && isToday(dueDate);
  
  const isCompleted = task.status === 'completed';
  
  const subtasks = task.subtasks || [];
  const completedSubtasks = subtasks.filter(st => st.completed).length;
  const hasSubtasks = subtasks.length > 0;

  const handleSubtaskToggle = async (subtaskId, currentCompleted) => {
    try {
      const response = await fetch(`${API_URL}/api/tasks/${task.task_id}/subtasks/${subtaskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ completed: !currentCompleted }),
      });
      
      if (response.ok && onSubtaskToggle) {
        onSubtaskToggle(task.task_id);
      }
    } catch (error) {
      console.error('Error toggling subtask:', error);
    }
  };

  return (
    <div 
      className={`
        relative bg-card/50 border-l-4 border border-border/30 
        p-4 clip-cyber cyber-card backdrop-blur-sm
        transition-colors duration-200
        ${isCompleted ? 'opacity-60' : ''}
        ${isOverdue ? 'border-l-destructive' : ''}
        ${!isOverdue && task.priority === 'urgent' ? 'border-l-destructive' : ''}
        ${!isOverdue && task.priority === 'high' ? 'border-l-neon-orange' : ''}
        ${!isOverdue && task.priority === 'medium' ? 'border-l-neon-yellow' : ''}
        ${!isOverdue && task.priority === 'low' ? 'border-l-neon-green' : ''}
      `}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      data-testid={`task-card-${task.task_id}`}
    >
      <div className="flex items-start justify-between gap-4">
        {/* Left Section */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 md:gap-3 mb-2">
            <StatusIcon className={`w-4 h-4 md:w-5 md:h-5 ${status.color} flex-shrink-0`} />
            <h3 className={`font-heading text-base md:text-lg font-bold tracking-wide truncate ${isCompleted ? 'line-through' : ''}`}>
              {task.title}
            </h3>
            {task.recurrence && task.recurrence !== 'none' && (
              <Repeat className="w-3 h-3 md:w-4 md:h-4 text-secondary flex-shrink-0" title={`Repeats ${task.recurrence}`} />
            )}
            {task.alarm_enabled && !isCompleted && (
              <Bell className="w-3 h-3 md:w-4 md:h-4 text-primary animate-pulse flex-shrink-0" />
            )}
          </div>
          
          {task.description && (
            <p className="font-body text-xs md:text-sm text-muted-foreground mb-3 line-clamp-2 ml-6 md:ml-8">
              {task.description}
            </p>
          )}
          
          <div className="flex flex-wrap items-center gap-1.5 md:gap-2 ml-6 md:ml-8">
            {/* Category */}
            <Badge 
              variant="outline" 
              className="font-mono text-[10px] md:text-xs border"
              style={{ borderColor: categoryColor, color: categoryColor }}
            >
              {categoryName}
            </Badge>
            
            {/* Priority */}
            <Badge 
              variant="outline"
              className={`font-mono text-[10px] md:text-xs ${priority.color}`}
            >
              {priority.label}
            </Badge>
            
            {/* Status - Hide on mobile */}
            <Badge 
              variant="outline"
              className={`font-mono text-[10px] md:text-xs ${status.color} border-current/50 hidden sm:inline-flex`}
            >
              {status.label}
            </Badge>
            
            {/* Recurrence badge */}
            {task.recurrence && task.recurrence !== 'none' && (
              <Badge 
                variant="outline"
                className="font-mono text-[10px] md:text-xs text-secondary border-secondary/50 hidden sm:inline-flex"
              >
                {task.recurrence.toUpperCase()}
              </Badge>
            )}
            
            {/* Due Date */}
            {dueDate && (
              <Badge 
                variant="outline"
                className={`font-mono text-[10px] md:text-xs flex items-center gap-1
                  ${isOverdue ? 'text-destructive border-destructive/50' : ''}
                  ${isDueToday && !isOverdue ? 'text-neon-pink border-neon-pink/50' : ''}
                  ${!isOverdue && !isDueToday ? 'text-muted-foreground border-border' : ''}
                `}
              >
                <Clock className="w-2.5 h-2.5 md:w-3 md:h-3" />
                <span className="hidden sm:inline">
                  {isOverdue ? 'OVERDUE: ' : isDueToday ? 'TODAY: ' : ''}
                </span>
                {format(dueDate, 'MMM d')}
              </Badge>
            )}
            
            {/* Subtasks indicator */}
            {hasSubtasks && (
              <Badge 
                variant="outline"
                className="font-mono text-[10px] md:text-xs text-muted-foreground border-border cursor-pointer hover:border-primary"
                onClick={() => setShowSubtasks(!showSubtasks)}
              >
                <ListChecks className="w-2.5 h-2.5 md:w-3 md:h-3 mr-1" />
                {completedSubtasks}/{subtasks.length}
                {showSubtasks ? <ChevronUp className="w-3 h-3 ml-1" /> : <ChevronDown className="w-3 h-3 ml-1" />}
              </Badge>
            )}
          </div>
          
          {/* Subtasks List */}
          {hasSubtasks && showSubtasks && (
            <div className="mt-3 ml-6 md:ml-8 space-y-2 animate-fade-in">
              {subtasks.map((subtask) => (
                <div 
                  key={subtask.subtask_id}
                  className="flex items-center gap-2 group"
                >
                  <Checkbox
                    checked={subtask.completed}
                    onCheckedChange={() => handleSubtaskToggle(subtask.subtask_id, subtask.completed)}
                    className="border-muted-foreground data-[state=checked]:bg-neon-green data-[state=checked]:border-neon-green"
                    disabled={isCompleted}
                  />
                  <span className={`font-mono text-xs md:text-sm ${
                    subtask.completed ? 'line-through text-muted-foreground' : 'text-foreground'
                  }`}>
                    {subtask.title}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {!isCompleted && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onComplete}
              className="text-neon-green hover:bg-neon-green/10"
              data-testid={`complete-task-${task.task_id}`}
            >
              <CheckCircle className="w-5 h-5" />
            </Button>
          )}
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-foreground"
                data-testid={`task-menu-${task.task_id}`}
              >
                <MoreVertical className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-card border-border">
              <DropdownMenuItem 
                onClick={onEdit}
                className="font-mono text-sm cursor-pointer"
              >
                <Edit className="w-4 h-4 mr-2" />
                EDIT
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              
              {!isCompleted && (
                <>
                  <DropdownMenuItem 
                    onClick={() => onStatusChange('pending')}
                    className="font-mono text-sm cursor-pointer"
                  >
                    <Circle className="w-4 h-4 mr-2 text-neon-yellow" />
                    SET PENDING
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => onStatusChange('in_progress')}
                    className="font-mono text-sm cursor-pointer"
                  >
                    <PlayCircle className="w-4 h-4 mr-2 text-neon-cyan" />
                    SET IN PROGRESS
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              
              <DropdownMenuItem 
                onClick={onDelete}
                className="font-mono text-sm cursor-pointer text-destructive focus:text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                DELETE
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
};
