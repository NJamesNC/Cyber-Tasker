import { useState } from 'react';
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
import { Badge } from './ui/badge';
import { Share2, X, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export const ShareTaskModal = ({ open, onClose, task, onShare }) => {
  const [email, setEmail] = useState('');
  const [sharing, setSharing] = useState(false);

  const handleShare = async () => {
    if (!email.trim() || !email.includes('@')) {
      toast.error('Please enter a valid email');
      return;
    }

    setSharing(true);
    try {
      const response = await fetch(`${API_URL}/api/tasks/${task.task_id}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ emails: [email.trim()] }),
      });

      if (response.ok) {
        const result = await response.json();
        toast.success(`Shared with ${email}`);
        setEmail('');
        if (onShare) onShare(result.shared_with);
      } else {
        toast.error('Failed to share task');
      }
    } catch (error) {
      toast.error('Error sharing task');
    } finally {
      setSharing(false);
    }
  };

  const handleUnshare = async (emailToRemove) => {
    try {
      const response = await fetch(`${API_URL}/api/tasks/${task.task_id}/share/${emailToRemove}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        toast.success(`Stopped sharing with ${emailToRemove}`);
        if (onShare) {
          const newShared = (task.shared_with || []).filter(e => e !== emailToRemove);
          onShare(newShared);
        }
      }
    } catch (error) {
      toast.error('Error removing share');
    }
  };

  const sharedWith = task?.shared_with || [];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-md clip-cyber">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl tracking-wider text-glow-pink flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            SHARE TASK
          </DialogTitle>
          <DialogDescription className="sr-only">
            Share this task with other users by email
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Task Title */}
          <div className="bg-muted/30 border border-border/50 p-3">
            <p className="font-mono text-xs text-muted-foreground mb-1">SHARING:</p>
            <p className="font-heading text-lg tracking-wide">{task?.title}</p>
          </div>

          {/* Add Collaborator */}
          <div className="space-y-2">
            <Label className="font-mono text-xs text-muted-foreground">
              ADD COLLABORATOR
            </Label>
            <div className="flex gap-2">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address..."
                className="bg-input border-border font-body"
                onKeyPress={(e) => e.key === 'Enter' && handleShare()}
                data-testid="share-email-input"
              />
              <Button
                onClick={handleShare}
                disabled={sharing}
                className="bg-primary text-primary-foreground hover:bg-primary/80 font-heading"
                data-testid="share-btn"
              >
                <UserPlus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Shared With List */}
          {sharedWith.length > 0 && (
            <div className="space-y-2">
              <Label className="font-mono text-xs text-muted-foreground flex items-center gap-2">
                <Users className="w-3 h-3" />
                SHARED WITH ({sharedWith.length})
              </Label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {sharedWith.map((sharedEmail) => (
                  <div
                    key={sharedEmail}
                    className="flex items-center justify-between bg-muted/30 px-3 py-2"
                  >
                    <span className="font-mono text-sm truncate">{sharedEmail}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleUnshare(sharedEmail)}
                      className="text-destructive hover:bg-destructive/10 h-6 w-6 p-0"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sharedWith.length === 0 && (
            <div className="text-center py-4">
              <Users className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
              <p className="font-mono text-sm text-muted-foreground">
                // No collaborators yet
              </p>
            </div>
          )}

          {/* Info */}
          <div className="bg-primary/10 border border-primary/30 p-3 clip-cyber">
            <p className="font-mono text-xs text-muted-foreground">
              Collaborators can view this task in their "Shared" tab. Only you can edit or delete it.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
