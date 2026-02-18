import { Button } from './ui/button';
import { Gift, Sparkles, CheckCircle } from 'lucide-react';

export const DailyBonusCard = ({ completedCount, totalCount, onClaim }) => {
  return (
    <div 
      className="mb-6 md:mb-8 bg-gradient-to-r from-primary/20 via-card to-secondary/20 border-2 border-primary p-4 md:p-6 clip-cyber relative overflow-hidden animate-fade-in"
      data-testid="daily-bonus-card"
    >
      {/* Animated background */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-secondary/10 animate-pulse" />
      
      <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 md:w-16 md:h-16 bg-primary/30 flex items-center justify-center clip-cyber pulse-alarm">
            <Gift className="w-6 h-6 md:w-8 md:h-8 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-neon-yellow" />
              <h3 className="font-heading text-lg md:text-xl font-bold tracking-wider text-glow-pink">
                DAILY MISSION COMPLETE!
              </h3>
            </div>
            <p className="font-mono text-xs md:text-sm text-muted-foreground">
              // All {totalCount} tasks due today completed
            </p>
            <div className="flex items-center gap-2 mt-2">
              <CheckCircle className="w-4 h-4 text-neon-green" />
              <span className="font-mono text-xs text-neon-green">
                {completedCount}/{totalCount} TASKS DONE
              </span>
            </div>
          </div>
        </div>
        
        <Button
          onClick={onClaim}
          className="btn-cyber bg-primary text-primary-foreground hover:bg-primary/80 font-heading tracking-widest px-6 py-3 clip-cyber neon-pink w-full sm:w-auto"
          data-testid="claim-bonus-btn"
        >
          <Gift className="w-4 h-4 mr-2" />
          CLAIM BONUS XP
        </Button>
      </div>
      
      {/* Decorative elements */}
      <div className="absolute top-2 right-2 w-2 h-2 bg-neon-cyan rounded-full animate-ping" />
      <div className="absolute bottom-2 left-2 w-2 h-2 bg-neon-pink rounded-full animate-ping" style={{ animationDelay: '0.5s' }} />
    </div>
  );
};
