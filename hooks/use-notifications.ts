'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export function useNotifications() {
  const { profile } = useAuth();
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const fetchCounts = useCallback(async () => {
    if (!profile) return;

    // Fetch unread messages
    const { count: msgCount } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('receiver_id', profile.id)
      .eq('is_read', false);

    setUnreadMessages(msgCount || 0);

    // Fetch unread general notifications
    // Note: We check if the table exists first to avoid errors before migration
    const { count: notifCount, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', profile.id)
      .eq('is_read', false);

    if (!error) {
      setUnreadNotifications(notifCount || 0);
    }
  }, [profile]);

  useEffect(() => {
    if (!profile) return;

    fetchCounts();

    // Subscribe to new messages
    const messageChannel = supabase
      .channel(`unread-messages-${profile.id}-${Math.random()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `receiver_id=eq.${profile.id}` },
        () => fetchCounts()
      )
      .subscribe();

    // Subscribe to general notifications
    const notifChannel = supabase
      .channel(`unread-notifications-${profile.id}-${Math.random()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${profile.id}` },
        () => fetchCounts()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(messageChannel);
      supabase.removeChannel(notifChannel);
    };
  }, [profile, fetchCounts]);

  return {
    unreadMessages: unreadMessages > 0,
    unreadNotifications: unreadNotifications > 0,
    totalUnread: (unreadMessages + unreadNotifications) > 0,
    fetchCounts
  };
}
