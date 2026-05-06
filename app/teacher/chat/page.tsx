'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { MessageSquare, User, Search, ChevronRight } from 'lucide-react';
import { ChatRoom } from '@/components/ChatRoom';
import { Avatar } from '@/components/Avatar';
import { motion } from 'framer-motion';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { cn } from '@/lib/utils';

interface ChatContact {
  id: string;
  fullname: string;
  email: string;
  avatar_url?: string;
  role: string;
  unreadCount?: number;
}

export default function TeacherChatScreen() {
  const { profile } = useAuth();
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedContact, setSelectedContact] = useState<ChatContact | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'parent' | 'inspector'>('all');

  useEffect(() => {
    if (!profile) return;

    const fetchContacts = async () => {
      try {
        // Find everyone who has swapped messages with this teacher
        const { data: messages, error: msgError } = await supabase
          .from('messages')
          .select('sender_id, receiver_id')
          .or(`sender_id.eq.${profile.id},receiver_id.eq.${profile.id}`);

        if (msgError) throw msgError;

        const otherUserIds = new Set<string>();
        messages?.forEach(m => {
          if (m.sender_id !== profile.id) otherUserIds.add(m.sender_id);
          if (m.receiver_id !== profile.id) otherUserIds.add(m.receiver_id);
        });

        if (otherUserIds.size === 0) {
          setContacts([]);
          setLoading(false);
          return;
        }

        const { data: profiles, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .in('id', Array.from(otherUserIds));

        if (profileError) throw profileError;
        
        // Fetch unread counts for each contact
        const { data: unreadData } = await supabase
          .from('messages')
          .select('sender_id')
          .eq('receiver_id', profile.id)
          .eq('is_read', false);
        
        const unreadCounts: Record<string, number> = {};
        unreadData?.forEach(m => {
          unreadCounts[m.sender_id] = (unreadCounts[m.sender_id] || 0) + 1;
        });

        const contactsWithUnread = (profiles || []).map(p => ({
          ...p,
          unreadCount: unreadCounts[p.id] || 0
        }));

        setContacts(contactsWithUnread);
      } catch (error) {
        console.error('Error fetching chat contacts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchContacts();

    // Subscribe to new messages to refresh contacts list
    const channel = supabase
      .channel('messages-refresh')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        () => {
          fetchContacts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile]);

  const filteredContacts = contacts.filter(c => {
    const matchesSearch = c.fullname.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'all' || c.role === activeTab;
    return matchesSearch && matchesTab;
  });

  const getRoomId = (id1: string, id2: string) => {
    return [id1, id2].sort().join('--');
  };

  if (selectedContact) {
    return (
      <div className="fixed inset-0 z-50 bg-white">
        <ChatRoom 
          roomId={getRoomId(profile?.id || '', selectedContact.id)}
          otherUser={selectedContact}
          onBack={() => setSelectedContact(null)}
        />
      </div>
    );
  }

  return (
    <div className="p-6 h-full flex flex-col pt-4">
      <h1 className="text-2xl font-heading font-bold text-brand-text-primary mb-6">Messages</h1>

      {/* Search Bar */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-text-secondary" size={18} />
        <input
          type="text"
          placeholder="Search chats..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-brand-surface border-none rounded-2xl py-3 pl-10 pr-4 text-sm focus:ring-2 focus:ring-brand-primary placeholder:text-brand-text-secondary"
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {(['all', 'parent', 'inspector'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "flex-1 py-2 px-3 rounded-xl text-xs font-bold capitalize transition-all border",
              activeTab === tab 
                ? "bg-brand-primary border-brand-primary text-white shadow-md shadow-brand-primary/20" 
                : "bg-brand-surface border-transparent text-brand-text-secondary hover:border-brand-primary/20"
            )}
          >
            {tab}s
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner />
        </div>
      ) : contacts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-brand-surface rounded-full flex items-center justify-center mb-4 text-brand-text-secondary">
            <MessageSquare size={32} />
          </div>
          <h3 className="text-lg font-medium text-brand-text-primary mb-2">No conversations</h3>
          <p className="text-brand-text-secondary max-w-[200px]">Your chats with parents and inspectors will appear here when they message you.</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto -mx-2 px-2 pb-24">
          <div className="grid gap-2">
            {filteredContacts.map((contact) => (
              <motion.button
                key={contact.id}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedContact(contact)}
                className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-brand-surface hover:border-brand-primary/30 transition-all text-left shadow-sm group"
              >
                <Avatar src={contact.avatar_url} size="lg" />
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-brand-text-primary truncate">{contact.fullname}</h4>
                  <p className="text-xs text-brand-text-secondary truncate capitalize">{contact.role}</p>
                </div>
                {contact.unreadCount && contact.unreadCount > 0 ? (
                  <div className="w-6 h-6 rounded-full bg-brand-primary flex items-center justify-center text-[10px] font-black text-white shadow-lg shadow-brand-primary/20 animate-in zoom-in">
                    {contact.unreadCount}
                  </div>
                ) : (
                  <ChevronRight size={20} className="text-brand-text-secondary opacity-40 group-hover:opacity-100 transition-opacity" />
                )}
              </motion.button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
