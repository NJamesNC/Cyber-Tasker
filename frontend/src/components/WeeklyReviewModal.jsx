import { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  Trophy, Flame, Zap, Target, Share2, Download, 
  CheckCircle, TrendingUp
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export const WeeklyReviewModal = ({ open, onClose }) => {
  const [reviewData, setReviewData] = useState(null);
  const [loading, setLoading] = useState(true);
  const cardRef = useRef(null);

  useEffect(() => {
    if (open) {
      fetchReviewData();
    }
  }, [open]);

  const fetchReviewData = async () => {
    try {
      const response = await fetch(`${API_URL}/api/weekly-review`, {
        credentials: 'include',
      });
      if (response.ok) {
        setReviewData(await response.json());
      }
    } catch (error) {
      console.error('Error fetching review:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    const shareText = reviewData ? 
      `🎮 NeonNexus Weekly Review\n\n` +
      `✅ ${reviewData.tasks_completed} Tasks Completed\n` +
      `⚡ ${reviewData.xp_earned} XP Earned\n` +
      `🔥 ${reviewData.streak_days} Day Streak\n` +
      `📊 Level ${reviewData.level}\n\n` +
      `${reviewData.motivational_message}\n\n` +
      `#NeonNexus #Productivity` : '';

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My NeonNexus Weekly Review',
          text: shareText,
        });
      } catch (e) {
        // User cancelled or error
      }
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(shareText);
      toast.success('Copied to clipboard!');
    }
  };

  const maxCompleted = reviewData ? Math.max(...reviewData.daily_breakdown.map(d => d.completed), 1) : 1;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-2xl clip-cyber">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl tracking-wider text-glow-pink">
            WEEKLY REVIEW
          </DialogTitle>
          <DialogDescription className="sr-only">
            Your weekly productivity summary with shareable stats
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : reviewData ? (
          <div className="space-y-6">
            {/* Shareable Card */}
            <div 
              ref={cardRef}
              className="bg-gradient-to-br from-background via-card to-background border-2 border-primary p-6 relative overflow-hidden"
              data-testid="weekly-review-card"
            >
              {/* Background decoration */}
              <div className="absolute inset-0 cyber-grid opacity-20" />
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 blur-3xl" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-secondary/10 blur-3xl" />
              
              <div className="relative">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary clip-cyber flex items-center justify-center">
                      <Zap className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <div>
                      <p className="font-heading text-sm tracking-wider text-primary">NEONNEXUS</p>
                      <p className="font-mono text-xs text-muted-foreground">WEEKLY REVIEW</p>
                    </div>
                  </div>
                  <Badge className="bg-primary/20 text-primary font-mono">
                    LVL {reviewData.level}
                  </Badge>
                </div>

                {/* User Name */}
                <p className="font-heading text-xl tracking-wider mb-6">
                  {reviewData.user_name.toUpperCase()}'S WEEK
                </p>

                {/* Main Stats */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="text-center">
                    <div className="w-16 h-16 mx-auto bg-neon-green/20 flex items-center justify-center mb-2">
                      <CheckCircle className="w-8 h-8 text-neon-green" />
                    </div>
                    <p className="font-heading text-3xl text-neon-green">{reviewData.tasks_completed}</p>
                    <p className="font-mono text-xs text-muted-foreground">COMPLETED</p>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 mx-auto bg-neon-yellow/20 flex items-center justify-center mb-2">
                      <Zap className="w-8 h-8 text-neon-yellow" />
                    </div>
                    <p className="font-heading text-3xl text-neon-yellow">{reviewData.xp_earned}</p>
                    <p className="font-mono text-xs text-muted-foreground">XP EARNED</p>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 mx-auto bg-neon-orange/20 flex items-center justify-center mb-2">
                      <Flame className="w-8 h-8 text-neon-orange" />
                    </div>
                    <p className="font-heading text-3xl text-neon-orange">{reviewData.streak_days}</p>
                    <p className="font-mono text-xs text-muted-foreground">DAY STREAK</p>
                  </div>
                </div>

                {/* Daily Breakdown Chart */}
                <div className="mb-6">
                  <p className="font-mono text-xs text-muted-foreground mb-2">DAILY ACTIVITY</p>
                  <div className="flex items-end justify-between h-16 gap-1">
                    {reviewData.daily_breakdown.map((day, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center">
                        <div 
                          className="w-full bg-primary transition-all duration-500"
                          style={{ 
                            height: `${(day.completed / maxCompleted) * 100}%`,
                            minHeight: day.completed > 0 ? '4px' : '0'
                          }}
                        />
                        <span className="font-mono text-[10px] text-muted-foreground mt-1">
                          {day.day}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Categories */}
                {reviewData.top_categories.length > 0 && (
                  <div className="mb-6">
                    <p className="font-mono text-xs text-muted-foreground mb-2">TOP CATEGORIES</p>
                    <div className="flex gap-2">
                      {reviewData.top_categories.map((cat, i) => (
                        <Badge 
                          key={i} 
                          variant="outline" 
                          className="font-mono text-xs"
                        >
                          {cat.name} ({cat.count})
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Motivational Message */}
                <div className="bg-primary/10 border border-primary/30 p-4 clip-cyber">
                  <p className="font-heading text-lg tracking-wider text-center text-primary">
                    {reviewData.motivational_message}
                  </p>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between mt-4">
                  <p className="font-mono text-xs text-muted-foreground">
                    {new Date(reviewData.week_start).toLocaleDateString()} - {new Date(reviewData.week_end).toLocaleDateString()}
                  </p>
                  <p className="font-mono text-xs text-primary">
                    {reviewData.total_xp} TOTAL XP
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-center gap-4">
              <Button
                onClick={handleShare}
                className="bg-primary text-primary-foreground hover:bg-primary/80 font-heading tracking-wider"
                data-testid="share-review-btn"
              >
                <Share2 className="w-4 h-4 mr-2" />
                SHARE REVIEW
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">Failed to load review</p>
        )}
      </DialogContent>
    </Dialog>
  );
};
