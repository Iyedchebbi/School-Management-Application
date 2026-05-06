'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { motion } from 'framer-motion';
import { Avatar } from '@/components/Avatar';
import { Users, BookOpen, CheckCircle, Clock, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { NotificationsModal } from '@/components/NotificationsModal';
import { useNotifications } from '@/hooks/use-notifications';

export default function TeacherHomeScreen() {
  const { profile } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState({ classes: 0, students: 0, pendingJoins: 0 });
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const { unreadNotifications, fetchCounts } = useNotifications();

  useEffect(() => {
    async function fetchStats() {
      if (!profile?.id) return;
      const { count: classCount } = await supabase.from('classes').select('*', { count: 'exact', head: true }).eq('teacher_id', profile.id);
      const { count: studentCount } = await supabase.from('students').select('*', { count: 'exact', head: true }).eq('teacher_id', profile.id);
      
      // Fetch unread student join notifications specifically for the stats card
      const { count: pendingCount } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('type', 'student_join')
        .eq('is_read', false);

      setStats({ 
        classes: classCount || 0, 
        students: studentCount || 0,
        pendingJoins: pendingCount || 0
      });
    }
    fetchStats();
  }, [profile]);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-10 pt-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-brand-text-primary mb-1 tracking-tight leading-tight">
            Good Morning,<br/>{profile?.fullname?.split(' ')[0] || 'Teacher'} 👋
          </h1>
          <div className="flex items-center gap-2 mt-2">
            <div className="w-2 h-2 rounded-full bg-brand-success shadow-sm"></div>
            <p className="text-brand-text-secondary uppercase text-[11px] tracking-widest font-semibold">
              {profile?.school_name || 'My School'}
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <div 
            onClick={() => setIsNotificationsOpen(true)}
            className="w-12 h-12 rounded-xl bg-white border border-brand-border flex items-center justify-center relative shadow-sm cursor-pointer hover:bg-gray-50 transition-colors"
          >
            <span className="text-xl">🔔</span>
            {unreadNotifications && (
              <div className="absolute top-2.5 right-2 w-2.5 h-2.5 bg-brand-danger rounded-full border-2 border-white animate-pulse"></div>
            )}
          </div>
          <div className="w-12 h-12 rounded-xl p-[2px] cursor-pointer hover:opacity-80 transition-opacity bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20">
             <div className="w-full h-full rounded-[10px] bg-white flex items-center justify-center overflow-hidden">
                <Avatar src={profile?.avatar_url} size="xl" className="w-full h-full border-0 rounded-[10px]" />
             </div>
          </div>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-hide snap-x pt-2">
        <StatCard title="Classes" value={stats.classes} icon={BookOpen} color="blue" />
        <StatCard title="Students" value={stats.students} icon={Users} color="cyan" />
        <StatCard title="Attendance" value="98%" icon={CheckCircle} color="emerald" />
        <StatCard 
          title="Pending" 
          value={stats.pendingJoins} 
          icon={Clock} 
          color="rose" 
          hasBadge={stats.pendingJoins > 0}
          onClick={() => router.push('/teacher/classes')}
        />
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="text-[18px] font-bold text-brand-text-primary tracking-tight">
            Quick Actions
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3">
          <QuickAction 
            title="Add Class" 
            desc="Create a new class group"
            icon={Plus} 
            color="blue"
            onClick={() => router.push('/teacher/classes')} 
          />
          <QuickAction 
            title="Manage Students" 
            desc="View student performance"
            icon={Users} 
            color="cyan"
            onClick={() => router.push('/teacher/classes')} 
          />
          <QuickAction 
            title="Digital Library" 
            desc="Resources, PDF, tests"
            icon={BookOpen} 
            color="emerald"
            onClick={() => router.push('/teacher/classes')} 
          />
        </div>
      </div>
      
      <NotificationsModal 
        isOpen={isNotificationsOpen} 
        onClose={() => {
          setIsNotificationsOpen(false);
          fetchCounts(); // Refresh badge counter when modal is closed
        }} 
      />
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, hasBadge, onClick }: any) {
  const colorMap: any = {
    blue: 'bg-blue-50 text-blue-600',
    cyan: 'bg-cyan-50 text-cyan-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    rose: 'bg-rose-50 text-rose-600',
  };
  const iconBg = colorMap[color] || colorMap.blue;

  return (
    <div 
      onClick={onClick}
      className={cn(
        "min-w-[150px] bg-white border border-brand-border p-5 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] relative snap-center transition-all hover:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.08)]",
        onClick && "cursor-pointer"
      )}
    >
      {hasBadge && (
        <div className="absolute top-4 right-4 w-3 h-3 bg-brand-danger rounded-full border-2 border-white animate-pulse z-10"></div>
      )}
      <div className="relative z-10 flex flex-col gap-4">
        <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}>
          <Icon size={20} className="stroke-[2.5]" />
        </div>
        <div>
          <p className="text-brand-text-secondary text-[12px] font-semibold uppercase tracking-wider mb-0.5">{title}</p>
          <h4 className="text-3xl font-black text-brand-text-primary tracking-tight leading-none">{value}</h4>
        </div>
      </div>
    </div>
  );
}

function QuickAction({ title, desc, icon: Icon, onClick }: any) {
  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-brand-border hover:border-brand-primary/30 hover:shadow-[0_8px_24px_-4px_rgba(0,82,255,0.08)] transition-all text-left w-full group"
    >
      <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border border-brand-border bg-gray-50 text-brand-text-primary group-hover:bg-brand-primary group-hover:text-white group-hover:border-transparent transition-all">
        <Icon size={22} className="stroke-[2]" />
      </div>
      <div className="flex-1">
        <p className="text-[16px] font-semibold text-brand-text-primary tracking-tight">{title}</p>
        <p className="text-[13px] text-brand-text-secondary font-medium tracking-wide mt-0.5">{desc}</p>
      </div>
      <div className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-50 text-brand-text-secondary group-hover:bg-brand-primary/10 group-hover:text-brand-primary transition-colors">
        <Plus size={18} className="stroke-[2.5]" />
      </div>
    </motion.button>
  );
}
