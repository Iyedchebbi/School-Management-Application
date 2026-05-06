import React from 'react';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { User } from 'lucide-react';

interface AvatarProps {
  src?: string | null;
  alt?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function Avatar({ src, alt = "Avatar", size = 'md', className }: AvatarProps) {
  const sizes = {
    sm: "w-8 h-8",
    md: "w-12 h-12",
    lg: "w-16 h-16",
    xl: "w-24 h-24"
  };

  return (
    <div className={cn(
      "relative rounded-full overflow-hidden bg-brand-surface flex items-center justify-center shrink-0 border-[3px] border-white shadow-[0_4px_12px_rgba(0,0,0,0.08)]",
      sizes[size],
      className
    )}>
      {src ? (
        <Image src={src} alt={alt} fill className="object-cover" referrerPolicy="no-referrer" />
      ) : (
        <User className="text-brand-text-secondary/40 w-1/2 h-1/2" />
      )}
    </div>
  );
}
