'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { MessageSquare, Search, ChevronRight } from 'lucide-react';
import { ChatRoom } from '@/components/ChatRoom';
import { Avatar } from '@/components/Avatar';
import { motion } from 'framer-motion';
import { LoadingSpinner } from '@/components/LoadingSpinner';

interface Contact {
  id: string;
  fullname: string;
  email: string;
  avatar_url?: string;
  role: string;
  school_name?: string;
  unreadCount?: number;
  subjects?: string[];
}

export default function InspectorChatScreen() {
  const { profile } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!profile) return;

    const fetchContacts = async () => {
      try {
        // Inspectors can chat with any teacher in the same school (if applicable) or all teachers
        // For simplicity, let's fetch teachers from the same school if defined, otherwise all
        let query = supabase.from('profiles').select('*').eq('role', 'teacher');
        
        if (profile.school_name) {
          query = query.eq('school_name', profile.school_name);
        }

        const { data: teachers, error: profileError } = await query;
        if (profileError) throw profileError;
        
        const teacherIds = teachers?.map(t => t.id) || [];
        
        // Fetch their classes to see what subjects they teach
        const { data: teacherClasses } = await supabase
          .from('classes')
          .select('teacher_id, class_name')
          .in('teacher_id', teacherIds);
          
        const teacherSubjectsMap: Record<string, Set<string>> = {};
        teacherClasses?.forEach(tc => {
          if (!teacherSubjectsMap[tc.teacher_id]) teacherSubjectsMap[tc.teacher_id] = new Set();
          teacherSubjectsMap[tc.teacher_id].add(tc.class_name);
        });

        // Fetch unread counts
        const { data: unreadData } = await supabase
          .from('messages')
          .select('sender_id')
          .eq('receiver_id', profile.id)
          .eq('is_read', false);
        
        const unreadCounts: Record<string, number> = {};
        unreadData?.forEach(m => {
          unreadCounts[m.sender_id] = (unreadCounts[m.sender_id] || 0) + 1;
        });

        const contactsWithUnread = (teachers || []).map(p => ({
          ...p,
          unreadCount: unreadCounts[p.id] || 0,
          subjects: Array.from(teacherSubjectsMap[p.id] || [])
        }));

        setContacts(contactsWithUnread);
      } catch (error) {
        console.error('Error fetching contacts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchContacts();
  }, [profile]);

  const filteredContacts = contacts.filter(c => 
    c.fullname.toLowerCase().includes(searchQuery.toLowerCase())
  );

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

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-text-secondary" size={18} />
        <input
          type="text"
          placeholder="Search teachers..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-brand-surface border-none rounded-2xl py-3 pl-10 pr-4 text-sm focus:ring-2 focus:ring-brand-primary placeholder:text-brand-text-secondary"
        />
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
          <h3 className="text-lg font-medium text-brand-text-primary mb-2">No contacts</h3>
          <p className="text-brand-text-secondary">Teachers will appear here.</p>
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
                  <p className="text-xs text-brand-text-secondary truncate capitalize font-medium">
                    {contact.subjects && contact.subjects.length > 0 
                      ? `${contact.subjects.join(', ')} teacher`
                      : contact.role} • {contact.school_name || 'No School'}
                  </p>
                </div>
                {contact.unreadCount && contact.unreadCount > 0 ? (
                  <div className="w-6 h-6 rounded-full bg-brand-primary flex items-center justify-center text-[10px] font-black text-white shadow-lg shadow-brand-primary/20">
                    {contact.unreadCount}
                  </div>
                ) : (
                  <ChevronRight size={20} className="text-brand-text-secondary opacity-40 group-hover:opacity-100" />
                )}
              </motion.button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
