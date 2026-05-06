'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import React from 'react';

export interface TabItem {
  name: string;
  href: string;
  icon: React.ElementType;
  hasBadge?: boolean;
}

interface BottomTabsProps {
  tabs: TabItem[];
  colorTheme?: 'indigo' | 'purple' | 'cyan'; 
}

export function BottomTabs({ tabs, colorTheme = 'indigo' }: BottomTabsProps) {
  const pathname = usePathname();

  return (
    <div className="mx-auto w-[92%] max-w-[400px] h-16 bg-white/80 backdrop-blur-3xl border border-brand-border/80 rounded-[24px] shadow-[0_8px_32px_-8px_rgba(0,0,0,0.08)]">
      <div className="flex items-center justify-around h-full px-2">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href || (pathname.startsWith(tab.href) && tab.href !== '/teacher' && tab.href !== '/parent' && tab.href !== '/inspector');
          const Icon = tab.icon;

          return (
            <Link 
              key={tab.name} 
              href={tab.href}
              className="relative flex flex-col items-center justify-center w-14 h-full"
            >
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="relative">
                  <Icon size={22} className={cn(
                    "transition-all duration-300",
                    isActive ? "text-brand-text-primary" : "text-brand-text-secondary"
                  )} />
                  {tab.hasBadge && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-brand-danger rounded-full border-2 border-white animate-pulse" />
                  )}
                </div>
                <span className={cn(
                  "text-[10px] font-semibold transition-all duration-300",
                  isActive ? "text-brand-text-primary" : "text-brand-text-secondary"
                )}>
                  {tab.name}
                </span>
                
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute -top-3 w-10 h-1 bg-brand-text-primary rounded-full"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
