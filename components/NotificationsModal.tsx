'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Modal } from './Modal';
import { notificationService } from '@/lib/notification-service';
import { Bell, BookOpen, MessageSquare, CheckCircle, Upload, Shield, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { LoadingSpinner } from './LoadingSpinner';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotificationsModal({ isOpen, onClose }: NotificationsModalProps) {
  const { profile } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const fetchNotifications = async () => {
    if (!profile) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (!error && data) {
      setNotifications(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
      // Mark all as read when opening the modal
      if (profile) {
        notificationService.markAllAsRead(profile.id);
      }
    }
  }, [isOpen, profile]);

  const handleNotificationClick = async (notification: any) => {
    if (!notification.is_read) {
      await notificationService.markAsRead(notification.id);
    }
    onClose();
    if (notification.link) {
      router.push(notification.link);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'message': return <MessageSquare size={18} className="text-blue-500" />;
      case 'mark': return <CheckCircle size={18} className="text-emerald-500" />;
      case 'attendance': return <Users size={18} className="text-rose-500" />;
      case 'content': return <Upload size={18} className="text-cyan-500" />;
      case 'student_join': return <Users size={18} className="text-emerald-500" />;
      case 'report': return <Shield size={18} className="text-indigo-500" />;
      default: return <Bell size={18} className="text-brand-text-secondary" />;
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Notifications">
      <div className="space-y-3 min-h-[300px]">
        {loading ? (
          <div className="flex justify-center items-center h-40">
            <LoadingSpinner />
          </div>
        ) : notifications.length > 0 ? (
          notifications.map((notif, idx) => (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              key={notif.id}
              onClick={() => handleNotificationClick(notif)}
              className={cn(
                "p-4 rounded-xl border transition-all cursor-pointer flex gap-4",
                notif.is_read ? "bg-white border-brand-border" : "bg-blue-50 border-blue-200"
              )}
            >
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center shrink-0 border",
                notif.is_read ? "bg-gray-50 border-brand-border" : "bg-white border-blue-100"
              )}>
                {getIcon(notif.type)}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start gap-2 mb-1">
                  <h4 className={cn(
                    "text-[15px] font-bold tracking-tight",
                    notif.is_read ? "text-brand-text-primary" : "text-blue-900"
                  )}>
                    {notif.title}
                  </h4>
                  <span className="text-[11px] font-medium text-brand-text-secondary whitespace-nowrap">
                    {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}
                  </span>
                </div>
                {notif.description && (
                  <p className={cn(
                    "text-[13px] leading-snug",
                    notif.is_read ? "text-brand-text-secondary" : "text-blue-800/80"
                  )}>
                    {notif.description}
                  </p>
                )}
              </div>
            </motion.div>
          ))
        ) : (
          <div className="flex flex-col flex-1 items-center justify-center p-10 text-brand-text-secondary text-center">
            <Bell size={40} className="mb-4 text-brand-text-secondary/50" />
            <p className="font-bold text-brand-text-primary">All caught up!</p>
            <p className="text-[14px]">You have no new notifications.</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
