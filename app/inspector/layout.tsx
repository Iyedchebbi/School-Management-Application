'use client';

import { MobileLayout } from '@/components/MobileLayout';
import { BottomTabs, TabItem } from '@/components/BottomTabs';
import { Building2, MessageSquare, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const TABS: TabItem[] = [
  { name: 'Schools', href: '/inspector', icon: Building2 },
  { name: 'Chat', href: '/inspector/chat', icon: MessageSquare },
  { name: 'Profile', href: '/inspector/profile', icon: User },
];

export default function InspectorLayout({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, role } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || role !== 'inspector')) {
      router.replace('/role');
    }
  }, [user, role, loading, router]);

  if (loading || !user || role !== 'inspector') return <LoadingSpinner fullScreen />;

  return (
    <MobileLayout bottomNav={<BottomTabs tabs={TABS} colorTheme="indigo" />}>
      {children}
    </MobileLayout>
  );
}
