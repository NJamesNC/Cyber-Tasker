import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Zap, Target, Trophy, Clock, ChevronRight } from 'lucide-react';

const LandingPage = () => {
  const { login, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, loading, navigate]);

  const features = [
    {
      icon: Target,
      title: 'TASK MANAGEMENT',
      description: 'Create, organize, and conquer your tasks with cyberpunk precision',
      color: 'text-neon-pink',
    },
    {
      icon: Trophy,
      title: 'ACHIEVEMENTS',
      description: 'Earn XP, level up, and unlock badges as you complete missions',
      color: 'text-neon-cyan',
    },
    {
      icon: Clock,
      title: 'SMART ALARMS',
      description: 'Never miss a deadline with in-app notifications and alerts',
      color: 'text-neon-yellow',
    },
    {
      icon: Zap,
      title: 'STREAK SYSTEM',
      description: 'Build momentum with daily streaks and bonus rewards',
      color: 'text-neon-green',
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-primary animate-pulse font-heading text-2xl">
          INITIALIZING SYSTEM...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Image with Overlay */}
      <div 
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1728330458318-70438beffc44?w=1920&q=80')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/90 to-background" />
      </div>

      {/* Grid overlay */}
      <div className="absolute inset-0 cyber-grid opacity-30 z-10" />

      {/* Content */}
      <div className="relative z-20 min-h-screen flex flex-col">
        {/* Header */}
        <header className="p-6 md:p-8 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary clip-cyber flex items-center justify-center">
              <Zap className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="font-heading text-xl md:text-2xl font-bold tracking-wider text-glow-pink">
              NEONNEXUS
            </span>
          </div>
          <Button 
            onClick={login}
            className="btn-cyber bg-primary text-primary-foreground hover:bg-primary/80 font-heading tracking-widest px-6 py-2 clip-cyber"
            data-testid="header-login-btn"
          >
            LOGIN
          </Button>
        </header>

        {/* Hero Section */}
        <main className="flex-1 flex flex-col items-start justify-center px-6 md:px-12 lg:px-24 py-12">
          <div className="max-w-4xl stagger-children">
            <p className="font-mono text-neon-cyan text-sm md:text-base tracking-widest mb-4">
              // SYSTEM ONLINE
            </p>
            
            <h1 className="font-heading text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter uppercase leading-none mb-6">
              <span className="text-foreground">TASK</span>
              <br />
              <span className="gradient-text">MANAGEMENT</span>
              <br />
              <span className="text-foreground">EVOLVED</span>
            </h1>

            <p className="font-body text-lg md:text-xl text-muted-foreground max-w-2xl mb-10 leading-relaxed">
              Enter the grid. Track your missions. Earn rewards. 
              A cyberpunk task manager designed for digital warriors who refuse to be ordinary.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                onClick={login}
                size="lg"
                className="btn-cyber bg-primary text-primary-foreground hover:bg-primary/80 font-heading tracking-widest px-8 py-6 text-lg clip-cyber neon-pink"
                data-testid="hero-login-btn"
              >
                <span>JACK IN</span>
                <ChevronRight className="ml-2 w-5 h-5" />
              </Button>
              <Button 
                variant="outline"
                size="lg"
                className="border-secondary text-secondary hover:bg-secondary/10 font-heading tracking-widest px-8 py-6 text-lg clip-cyber"
                data-testid="learn-more-btn"
              >
                LEARN MORE
              </Button>
            </div>
          </div>
        </main>

        {/* Features Section */}
        <section className="px-6 md:px-12 lg:px-24 py-16 border-t border-border/30">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="bg-card/50 border border-border/50 p-6 clip-cyber cyber-card backdrop-blur-sm"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <feature.icon className={`w-10 h-10 ${feature.color} mb-4`} />
                <h3 className="font-heading text-lg font-bold tracking-wide mb-2">
                  {feature.title}
                </h3>
                <p className="font-body text-muted-foreground text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="px-6 md:px-12 py-8 border-t border-border/30">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="font-mono text-xs text-muted-foreground tracking-wider">
              // NEONNEXUS v1.0 // ALL SYSTEMS OPERATIONAL
            </p>
            <div className="flex items-center gap-6">
              <span className="text-neon-green text-xs font-mono">● ONLINE</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default LandingPage;
