import React, { useState } from 'react';
import { Tractor, Hammer, Stethoscope, Store, Truck, ArrowRight, Check } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { UserRole } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface RoleSelectorProps {
  onSelect: (role: UserRole) => void;
  compact?: boolean;
}

const roles: { role: UserRole; icon: React.ElementType; color: string; bgColor: string; description: string }[] = [
  { 
    role: 'farmer', 
    icon: Tractor, 
    color: 'text-primary',
    bgColor: 'bg-primary/10 hover:bg-primary/20 border-primary/30',
    description: 'Sell crops, buy supplies, connect with other farmers'
  },
  { 
    role: 'labor', 
    icon: Hammer, 
    color: 'text-secondary',
    bgColor: 'bg-secondary/10 hover:bg-secondary/20 border-secondary/30',
    description: 'Find work, set availability, get hired by farmers'
  },
  { 
    role: 'doctor', 
    icon: Stethoscope, 
    color: 'text-info',
    bgColor: 'bg-info/10 hover:bg-info/20 border-info/30',
    description: 'Provide crop consultations, diagnose diseases'
  },
  { 
    role: 'shop', 
    icon: Store, 
    color: 'text-accent',
    bgColor: 'bg-accent/10 hover:bg-accent/20 border-accent/30',
    description: 'Sell fertilizers, seeds, pesticides, equipment'
  },
  { 
    role: 'transporter', 
    icon: Truck, 
    color: 'text-warning',
    bgColor: 'bg-warning/10 hover:bg-warning/20 border-warning/30',
    description: 'Provide transport services, deliver crops to markets'
  },
];

export const RoleSelector: React.FC<RoleSelectorProps> = ({ onSelect, compact = false }) => {
  const { t } = useLanguage();
  const [selected, setSelected] = useState<UserRole | null>(null);

  const handleSelect = (role: UserRole) => {
    setSelected(role);
    onSelect(role);
  };

  if (compact) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {roles.map(({ role, icon: Icon, color, bgColor }) => (
          <button
            key={role}
            type="button"
            onClick={() => handleSelect(role)}
            className={cn(
              "relative flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all",
              selected === role ? "ring-2 ring-primary border-primary" : bgColor,
              "hover:scale-[1.02] active:scale-[0.98]"
            )}
          >
            {selected === role && (
              <div className="absolute top-1 right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                <Check size={12} className="text-primary-foreground" />
              </div>
            )}
            <Icon size={20} className={color} />
            <span className="text-xs font-medium mt-1 capitalize">{t(role)}</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-card rounded-3xl shadow-lg p-6 md:p-10 border border-border">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">{t('selectRole')}</h1>
        <p className="text-muted-foreground">Choose how you want to use CropConnect AI</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map(({ role, icon: Icon, color, bgColor, description }) => (
          <button
            key={role}
            onClick={() => handleSelect(role)}
            className={cn(
              "group relative flex flex-col items-center justify-center p-5 rounded-2xl border-2 transition-all duration-300",
              bgColor,
              "hover:scale-[1.02] active:scale-[0.98]"
            )}
          >
            <div className={cn(
              "w-14 h-14 rounded-2xl flex items-center justify-center mb-3 transition-transform group-hover:scale-110",
              color,
              "bg-card shadow-md"
            )}>
              <Icon size={28} strokeWidth={1.5} />
            </div>
            <span className="text-lg font-semibold text-foreground capitalize">
              {t(role)}
            </span>
            <p className="text-xs text-muted-foreground mt-1 text-center line-clamp-2">
              {description}
            </p>
            <ArrowRight 
              size={18} 
              className={cn(
                "absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-all",
                color
              )} 
            />
          </button>
        ))}
      </div>
    </div>
  );
};