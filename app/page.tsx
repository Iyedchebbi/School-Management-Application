'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { GraduationCap } from 'lucide-react';
import Image from 'next/image';
import { MobileLayout } from '@/components/MobileLayout';
import { useAuth } from '@/context/AuthContext';

export default function SplashScreen() {
  const router = useRouter();
  const { user, profile, loading, role } = useAuth();

  useEffect(() => {
    if (loading) return;

    const timer = setTimeout(() => {
      if (user && profile) {
        if (role === 'teacher') router.push('/teacher');
        else if (role === 'parent') router.push('/parent');
        else if (role === 'inspector') router.push('/inspector');
        else router.push('/role');
      } else {
        router.push('/onboarding');
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [router, loading, user, profile, role]);

  return (
    <MobileLayout>
      <div className="relative flex-1 flex flex-col items-center justify-center overflow-hidden bg-brand-bg">
        {/* Crisp clean background with high contrast */}
        <div className="absolute inset-0 z-0 bg-texture opacity-50" />

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, type: "spring", bounce: 0.4 }}
            className="mb-8"
          >
            <div className="w-20 h-20 bg-brand-primary rounded-2xl flex items-center justify-center shadow-[0_8px_32px_-8px_rgba(0,82,255,0.5)]">
              <GraduationCap className="w-10 h-10 text-white" />
            </div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.8 }}
            className="text-4xl font-heading font-black text-brand-text-primary tracking-tight"
          >
            We<span className="text-brand-primary">School</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="text-brand-text-secondary text-[13px] font-medium tracking-wide mt-3 uppercase"
          >
            Smart Education Platform
          </motion.p>
        </div>
      </div>
    </MobileLayout>
  );
}
