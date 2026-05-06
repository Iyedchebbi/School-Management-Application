import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Eye, EyeOff } from 'lucide-react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, icon, label, error, type, ...props }, ref) => {
    const [isFocused, setIsFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    
    const isPassword = type === 'password';

    return (
      <div className="w-full space-y-1.5">
        {label && <label className="text-sm font-semibold text-brand-text-primary ml-1">{label}</label>}
        <div className="relative group">
          {icon && (
            <div className={cn(
              "absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 z-10",
              isFocused ? "text-brand-primary" : "text-brand-text-secondary"
            )}>
              {icon}
            </div>
          )}
          <input
            ref={ref}
            type={isPassword && showPassword ? 'text' : type}
            onFocus={(e) => {
              setIsFocused(true);
              props.onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              props.onBlur?.(e);
            }}
            className={cn(
              "w-full bg-white border border-brand-border rounded-xl py-3.5 transition-all duration-200 outline-none text-[15px] font-medium shadow-sm",
              "text-brand-text-primary placeholder:text-brand-text-secondary/60",
              icon ? "pl-12" : "pl-4",
              isPassword ? "pr-12" : "pr-4",
              isFocused 
                ? "border-brand-primary ring-4 ring-brand-primary/10" 
                : "hover:border-brand-text-secondary/40",
              error && "border-brand-danger bg-red-50 text-brand-danger focus:ring-brand-danger/10",
              className
            )}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-text-secondary hover:text-brand-text-primary transition-colors"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          )}
        </div>
        {error && <p className="text-[13px] font-medium text-brand-danger pl-1 mt-1">{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';
