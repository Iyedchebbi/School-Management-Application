'use client';

import { MobileLayout } from '@/components/MobileLayout';
import { BottomTabs, TabItem } from '@/components/BottomTabs';
import { Home, BookOpen, MessageSquare, BarChart2, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useNotifications } from '@/hooks/use-notifications';

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, role } = useAuth();
  const { unreadMessages, unreadNotifications } = useNotifications();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || role !== 'teacher')) {
      router.replace('/role');
    }
  }, [user, role, loading, router]);

  if (loading || !user || role !== 'teacher') return <LoadingSpinner fullScreen />;

  const tabs: TabItem[] = [
    { name: 'Home', href: '/teacher', icon: Home, hasBadge: unreadNotifications },
    { name: 'Classes', href: '/teacher/classes', icon: BookOpen },
    { name: 'Chat', href: '/teacher/chat', icon: MessageSquare, hasBadge: unreadMessages },
    { name: 'Reports', href: '/teacher/reports', icon: BarChart2 },
    { name: 'Profile', href: '/teacher/profile', icon: User },
  ];

  return (
    <MobileLayout bottomNav={<BottomTabs tabs={tabs} colorTheme="indigo" />}>
      {children}
    </MobileLayout>
  );
}
