import React from 'react';
import { useLanguage, languageOptions, Language } from '@/i18n';
import { Globe, ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface LanguageSelectorProps {
  variant?: 'default' | 'minimal' | 'white';
  className?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ 
  variant = 'default',
  className 
}) => {
  const { language, setLanguage } = useLanguage();
  
  const currentLang = languageOptions.find(l => l.value === language);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant={variant === 'white' ? 'glass' : 'ghost'} 
          size="sm"
          className={cn(
            "gap-2 font-medium",
            variant === 'minimal' && "px-2",
            className
          )}
        >
          <Globe size={18} />
          {variant !== 'minimal' && (
            <>
              <span>{currentLang?.nativeLabel}</span>
              <ChevronDown size={14} />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="end" 
        className="bg-popover border border-border shadow-lg z-50 min-w-[140px]"
      >
        {languageOptions.map((lang) => (
          <DropdownMenuItem
            key={lang.value}
            onClick={() => setLanguage(lang.value as Language)}
            className={cn(
              "cursor-pointer py-3 px-4 text-base",
              language === lang.value && "bg-primary/10 text-primary font-medium"
            )}
          >
            {lang.nativeLabel}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
