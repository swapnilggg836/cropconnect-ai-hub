import React from 'react';
import { Sprout } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
  variant?: 'default' | 'white';
}

const sizes = {
  sm: { icon: 24, text: 'text-lg' },
  md: { icon: 32, text: 'text-xl' },
  lg: { icon: 40, text: 'text-2xl' },
  xl: { icon: 48, text: 'text-3xl' },
};

export const Logo: React.FC<LogoProps> = ({ 
  size = 'md', 
  showText = true,
  className,
  variant = 'default'
}) => {
  const { icon, text } = sizes[size];
  
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className={cn(
        "relative flex items-center justify-center rounded-xl p-2",
        variant === 'default' ? "bg-gradient-primary" : "bg-white/20"
      )}>
        <Sprout 
          size={icon} 
          className={cn(
            variant === 'default' ? "text-primary-foreground" : "text-white"
          )}
          strokeWidth={2.5}
        />
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-accent rounded-full animate-pulse-soft" />
      </div>
      {showText && (
        <div className="flex flex-col">
          <span className={cn(
            "font-bold leading-tight",
            text,
            variant === 'default' ? "text-foreground" : "text-white"
          )}>
            CropConnect
          </span>
          <span className={cn(
            "text-xs font-semibold tracking-wider",
            variant === 'default' ? "text-primary" : "text-white/80"
          )}>
            AI
          </span>
        </div>
      )}
    </div>
  );
};
