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
import { ScrollArea } from './ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { 
  Plus, FileText, Trash2, Play, X
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const priorities = [
  { value: 'low', label: 'LOW', color: 'text-neon-green' },
  { value: 'medium', label: 'MEDIUM', color: 'text-neon-yellow' },
  { value: 'high', label: 'HIGH', color: 'text-neon-orange' },
  { value: 'urgent', label: 'URGENT', color: 'text-destructive' },
];

export const TemplatesModal = ({ open, onClose, categories, onApplyTemplate }) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    title: '',
    description: '',
    category_id: '',
    priority: 'medium',
    subtasks: []
  });
  const [newSubtask, setNewSubtask] = useState('');

  useEffect(() => {
    if (open) {
      fetchTemplates();
    }
  }, [open]);

  const fetchTemplates = async () => {
    try {
      const response = await fetch(`${API_URL}/api/templates`, {
        credentials: 'include',
      });
      if (response.ok) {
        setTemplates(await response.json());
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplate = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_URL}/api/templates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const newTemplate = await response.json();
        setTemplates(prev => [...prev, newTemplate]);
        setShowCreateForm(false);
        setFormData({
          name: '',
          title: '',
          description: '',
          category_id: '',
          priority: 'medium',
          subtasks: []
        });
        toast.success('Template created');
      }
    } catch (error) {
      toast.error('Failed to create template');
    }
  };

  const handleDeleteTemplate = async (templateId) => {
    try {
      const response = await fetch(`${API_URL}/api/templates/${templateId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        setTemplates(prev => prev.filter(t => t.template_id !== templateId));
        toast.success('Template deleted');
      }
    } catch (error) {
      toast.error('Failed to delete template');
    }
  };

  const handleApply = async (template) => {
    try {
      const response = await fetch(`${API_URL}/api/templates/${template.template_id}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({}),
      });

      if (response.ok) {
        const newTask = await response.json();
        onApplyTemplate(newTask);
        toast.success('Task created from template');
        onClose();
      }
    } catch (error) {
      toast.error('Failed to apply template');
    }
  };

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

  const getCategoryName = (categoryId) => {
    const category = categories.find(c => c.category_id === categoryId);
    return category?.name || 'Uncategorized';
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-2xl clip-cyber max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl tracking-wider text-glow-pink">
            TASK TEMPLATES
          </DialogTitle>
          <DialogDescription className="sr-only">
            Create and manage reusable task templates
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!showCreateForm ? (
            <>
              <Button
                onClick={() => setShowCreateForm(true)}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/80 font-heading tracking-wider"
                data-testid="create-template-btn"
              >
                <Plus className="w-4 h-4 mr-2" />
                CREATE NEW TEMPLATE
              </Button>

              <ScrollArea className="h-[400px]">
                {loading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : templates.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                    <p className="font-heading text-lg text-muted-foreground">NO TEMPLATES</p>
                    <p className="font-mono text-sm text-muted-foreground mt-2">
                      // Create a template to quickly add common tasks
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {templates.map((template) => (
                      <div
                        key={template.template_id}
                        className="bg-muted/30 border border-border/50 p-4 clip-cyber"
                        data-testid={`template-${template.template_id}`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <p className="font-mono text-xs text-primary mb-1">{template.name}</p>
                            <h4 className="font-heading text-lg font-bold tracking-wide">
                              {template.title}
                            </h4>
                            {template.description && (
                              <p className="font-body text-sm text-muted-foreground mt-1 line-clamp-2">
                                {template.description}
                              </p>
                            )}
                            <div className="flex items-center gap-2 mt-2">
                              <span className="font-mono text-xs text-muted-foreground">
                                {getCategoryName(template.category_id)}
                              </span>
                              <span className="font-mono text-xs text-muted-foreground">•</span>
                              <span className={`font-mono text-xs ${
                                priorities.find(p => p.value === template.priority)?.color || 'text-muted-foreground'
                              }`}>
                                {template.priority.toUpperCase()}
                              </span>
                              {template.subtasks?.length > 0 && (
                                <>
                                  <span className="font-mono text-xs text-muted-foreground">•</span>
                                  <span className="font-mono text-xs text-muted-foreground">
                                    {template.subtasks.length} subtasks
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleApply(template)}
                              className="bg-neon-green text-black hover:bg-neon-green/80 font-heading tracking-wider"
                              data-testid={`apply-template-${template.template_id}`}
                            >
                              <Play className="w-3 h-3 mr-1" />
                              USE
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteTemplate(template.template_id)}
                              className="text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </>
          ) : (
            <form onSubmit={handleCreateTemplate} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-lg tracking-wider">NEW TEMPLATE</h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowCreateForm(false)}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <div className="space-y-2">
                <Label className="font-mono text-xs text-muted-foreground">
                  TEMPLATE NAME *
                </Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Weekly Review, Bug Fix..."
                  className="bg-input border-border font-body"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="font-mono text-xs text-muted-foreground">
                  TASK TITLE *
                </Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Task title when created..."
                  className="bg-input border-border font-body"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="font-mono text-xs text-muted-foreground">
                  DESCRIPTION
                </Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Task description..."
                  className="bg-input border-border font-body min-h-[80px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-mono text-xs text-muted-foreground">CATEGORY</Label>
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, category_id: value }))}
                  >
                    <SelectTrigger className="bg-input border-border font-body">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border">
                      {categories.map((cat) => (
                        <SelectItem key={cat.category_id} value={cat.category_id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="font-mono text-xs text-muted-foreground">PRIORITY</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value }))}
                  >
                    <SelectTrigger className="bg-input border-border font-body">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border">
                      {priorities.map((p) => (
                        <SelectItem key={p.value} value={p.value} className={p.color}>
                          {p.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Subtasks */}
              <div className="space-y-2">
                <Label className="font-mono text-xs text-muted-foreground">SUBTASKS</Label>
                <div className="flex gap-2">
                  <Input
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    placeholder="Add a subtask..."
                    className="bg-input border-border font-body"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSubtask())}
                  />
                  <Button type="button" onClick={addSubtask} variant="outline">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                {formData.subtasks.length > 0 && (
                  <div className="space-y-1 mt-2">
                    {formData.subtasks.map((st, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-muted/30 px-3 py-2">
                        <span className="font-mono text-sm">{st.title}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeSubtask(idx)}
                          className="text-destructive hover:bg-destructive/10 h-6 w-6 p-0"
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateForm(false)}
                  className="font-heading tracking-wider"
                >
                  CANCEL
                </Button>
                <Button
                  type="submit"
                  className="bg-primary text-primary-foreground hover:bg-primary/80 font-heading tracking-wider"
                >
                  CREATE TEMPLATE
                </Button>
              </div>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
