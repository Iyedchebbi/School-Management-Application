import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', isLoading, leftIcon, children, disabled, ...props }, ref) => {
    
    const baseStyles = "relative w-full flex items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 font-medium transition-all duration-200 overflow-hidden text-[15px] tracking-tight active:scale-[0.98] outline-none focus:ring-4";
    
    const variants = {
      primary: "bg-brand-primary text-white shadow-sm hover:bg-brand-primary/90 focus:ring-brand-primary/20",
      secondary: "bg-white text-brand-text-primary shadow-sm hover:bg-gray-50 border border-brand-border focus:ring-brand-border/40",
      outline: "border-2 border-brand-primary text-brand-primary hover:bg-brand-primary/5 focus:ring-brand-primary/20",
      danger: "bg-brand-danger text-white shadow-sm hover:bg-brand-danger/90 focus:ring-brand-danger/20",
      ghost: "text-brand-text-secondary hover:text-brand-text-primary hover:bg-brand-surface focus:ring-brand-surface",
    };

    return (
      <motion.button
        ref={ref}
        whileTap={{ scale: disabled || isLoading ? 1 : 0.98 }}
        className={cn(baseStyles, variants[variant], (disabled || isLoading) && "opacity-60 cursor-not-allowed", className)}
        disabled={disabled || isLoading}
        {...props as any}
      >
        {isLoading ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <>
            {leftIcon}
            <span>{children}</span>
          </>
        )}
      </motion.button>
    );
  }
);
Button.displayName = 'Button';
