'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { MobileLayout } from '@/components/MobileLayout';
import { GradientCard } from '@/components/GradientCard';
import { BookOpen, Users, ShieldCheck, ChevronRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function RoleSelectionScreen() {
  const router = useRouter();
  const { user, profile, loading, role } = useAuth();

  useEffect(() => {
    if (!loading && user && profile && role) {
      if (role === 'teacher') router.replace('/teacher');
      else if (role === 'parent') router.replace('/parent');
      else if (role === 'inspector') router.replace('/inspector');
    }
  }, [user, profile, role, loading, router]);

  const ROLES = [
    {
      id: 'teacher',
      title: 'Teacher',
      desc: 'Classroom & content management',
      icon: <BookOpen className="w-6 h-6 text-brand-primary" />,
      gradient: 'from-blue-600 to-indigo-500',
      path: '/auth/teacher/sign-in'
    },
    {
      id: 'parent',
      title: 'Parent',
      desc: 'Real-time student progress visibility',
      icon: <Users className="w-6 h-6 text-brand-primary" />,
      gradient: 'from-cyan-500 to-blue-500',
      path: '/auth/parent/sign-in'
    },
    {
      id: 'inspector',
      title: 'Inspector',
      desc: 'Academic oversight & guidance',
      icon: <ShieldCheck className="w-6 h-6 text-brand-primary" />,
      gradient: 'from-emerald-500 to-teal-500',
      path: '/auth/inspector/sign-in'
    }
  ];

  return (
    <MobileLayout>
      <div className="flex-1 flex flex-col px-6 py-8 overflow-y-auto w-full max-w-md mx-auto">
        <div className="pt-12 pb-10 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-heading font-black tracking-tight text-brand-text-primary mb-2"
          >
            Choose your <span className="text-brand-primary">Role</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-brand-text-secondary text-[15px]"
          >
            Select how you'll be using the platform.
          </motion.p>
        </div>

        <div className="space-y-4 flex-1">
          {ROLES.map((role, idx) => (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + idx * 0.1 }}
            >
              <GradientCard 
                className="cursor-pointer"
                onClick={() => router.push(role.path)}
              >
                <div className="flex items-center gap-4 relative z-10 w-full">
                  <div className="w-12 h-12 rounded-xl bg-brand-primary/10 flex items-center justify-center shrink-0 border border-brand-primary/20 group-hover:scale-110 transition-transform duration-300">
                    {role.icon}
                  </div>
                  <div className="flex-1 min-w-0 pr-4">
                    <h3 className="text-[17px] font-semibold text-brand-text-primary tracking-tight">{role.title}</h3>
                    <p className="text-brand-text-secondary text-[13px] leading-snug mt-0.5">{role.desc}</p>
                  </div>
                  <div className="w-8 h-8 rounded-full border border-brand-border flex flex-shrink-0 items-center justify-center text-brand-text-secondary group-hover:bg-brand-primary group-hover:text-white group-hover:border-transparent transition-all">
                    <ChevronRight size={18} />
                  </div>
                </div>
              </GradientCard>
            </motion.div>
          ))}
        </div>
      </div>
    </MobileLayout>
  );
}
