'use client';

import { MobileLayout } from '@/components/MobileLayout';
import { BottomTabs, TabItem } from '@/components/BottomTabs';
import { Home, BookOpen, MessageSquare, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useNotifications } from '@/hooks/use-notifications';

export default function ParentLayout({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, role } = useAuth();
  const { unreadMessages, unreadNotifications } = useNotifications();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || role !== 'parent')) {
      router.replace('/role');
    }
  }, [user, role, loading, router]);

  if (loading || !user || role !== 'parent') return <LoadingSpinner fullScreen />;

  const tabs: TabItem[] = [
    { name: 'Home', href: '/parent', icon: Home, hasBadge: unreadNotifications },
    { name: 'Classwork', href: '/parent/classwork', icon: BookOpen, hasBadge: unreadNotifications },
    { name: 'Chat', href: '/parent/chat', icon: MessageSquare, hasBadge: unreadMessages },
    { name: 'Profile', href: '/parent/profile', icon: User },
  ];

  return (
    <MobileLayout bottomNav={<BottomTabs tabs={tabs} colorTheme="purple" />}>
      {children}
    </MobileLayout>
  );
}
