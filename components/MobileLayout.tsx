'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface MobileLayoutProps {
  children: React.ReactNode;
  showBackButton?: boolean;
  title?: string;
  bottomNav?: React.ReactNode;
  noPaddingBottom?: boolean;
}

export function MobileLayout({ children, showBackButton, title, bottomNav, noPaddingBottom }: MobileLayoutProps) {
  const router = useRouter();

  return (
    <div className="h-[100dvh] w-full bg-[#E5E5E5] flex sm:items-center justify-center text-brand-text-primary font-sans relative overflow-hidden sm:p-6 md:p-10">
      {/* Ambient background for desktop view */}
      <div className="hidden sm:block absolute inset-0 bg-texture opacity-30 pointer-events-none"></div>
      
      {/* Device Frame */}
      <div className="w-full h-full sm:h-[880px] sm:max-h-[880px] max-w-[420px] bg-brand-bg flex flex-col relative overflow-hidden sm:rounded-[40px] sm:border-[8px] sm:border-white shadow-[0_20px_60px_-15px_rgba(0,0,0,0.15)]">
        {/* Global sleek ambient background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/5 via-transparent to-black/5 pointer-events-none z-0"></div>

        {(showBackButton || title) && (
          <div className="sticky top-0 z-50 bg-brand-bg/80 backdrop-blur-xl border-b border-brand-border/60 px-4 h-16 flex items-center shrink-0">
            {showBackButton && (
              <button 
                onClick={() => router.back()}
                className="p-2 -ml-2 rounded-full hover:bg-black/5 transition-colors absolute left-4"
              >
                <ArrowLeft size={24} className="text-brand-text-primary" />
              </button>
            )}
            {title && (
              <h1 className="text-lg font-heading font-semibold flex-1 text-center truncate px-10 tracking-tight">
                {title}
              </h1>
            )}
          </div>
        )}
        <motion.div 
          className="flex-1 flex flex-col relative z-10 overflow-hidden"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3 }}
        >
          <div className={cn("flex-1 overflow-y-auto scrollbar-hide flex flex-col", { "pb-4": !noPaddingBottom })}>
            {children}
          </div>
          {bottomNav && (
            <div className="w-full z-30 shrink-0 pb-6 pt-2">
              {bottomNav}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
