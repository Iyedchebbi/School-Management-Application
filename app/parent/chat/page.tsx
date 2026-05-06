'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { MessageSquare, User, Search, ChevronRight } from 'lucide-react';
import { ChatRoom } from '@/components/ChatRoom';
import { Avatar } from '@/components/Avatar';
import { motion, AnimatePresence } from 'framer-motion';
import { LoadingSpinner } from '@/components/LoadingSpinner';

interface Teacher {
  id: string;
  fullname: string;
  email: string;
  avatar_url?: string;
  role: string;
  unreadCount?: number;
  subjects?: string[];
}

export default function ParentChatScreen() {
  const { profile } = useAuth();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!profile) return;

    const fetchTeachers = async () => {
      try {
        // 1. Get parent's students
        const { data: links, error: linkError } = await supabase
          .from('parent_student_links')
          .select('student_id')
          .eq('parent_id', profile.id);

        if (linkError) throw linkError;
        if (!links || links.length === 0) {
          setTeachers([]);
          setLoading(false);
          return;
        }

        const studentIds = links.map(l => l.student_id);

        // 2. Get classes of these students
        const { data: students, error: studentError } = await supabase
          .from('students')
          .select('class_id')
          .in('id', studentIds);

        if (studentError) throw studentError;
        const classIds = Array.from(new Set(students.map(s => s.class_id)));

        // 3. Get teachers of these classes
        const { data: classes, error: classError } = await supabase
          .from('classes')
          .select('teacher_id')
          .in('id', classIds);

        if (classError) throw classError;
        const teacherIds = Array.from(new Set(classes.map(c => c.teacher_id)));

        // 4. Get teacher profiles
        const { data: teacherProfiles, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .in('id', teacherIds);

        if (profileError) throw profileError;
        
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

        // Fetch unread counts for each teacher
        const { data: unreadData } = await supabase
          .from('messages')
          .select('sender_id')
          .eq('receiver_id', profile.id)
          .eq('is_read', false);
        
        const unreadCounts: Record<string, number> = {};
        unreadData?.forEach(m => {
          unreadCounts[m.sender_id] = (unreadCounts[m.sender_id] || 0) + 1;
        });

        const teachersWithUnread = (teacherProfiles || []).map(p => ({
          ...p,
          unreadCount: unreadCounts[p.id] || 0,
          subjects: Array.from(teacherSubjectsMap[p.id] || [])
        }));

        setTeachers(teachersWithUnread);
      } catch (error) {
        console.error('Error fetching teachers:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTeachers();
  }, [profile]);

  const filteredTeachers = teachers.filter(t => 
    t.fullname.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Generate a consistent room ID between two users
  const getRoomId = (id1: string, id2: string) => {
    return [id1, id2].sort().join('--');
  };

  if (selectedTeacher) {
    return (
      <div className="fixed inset-0 z-50 bg-white">
        <ChatRoom 
          roomId={getRoomId(profile?.id || '', selectedTeacher.id)}
          otherUser={selectedTeacher}
          onBack={() => setSelectedTeacher(null)}
        />
      </div>
    );
  }

  return (
    <div className="p-6 h-full flex flex-col pt-4">
      <h1 className="text-2xl font-heading font-bold text-brand-text-primary mb-6">Messages</h1>

      {/* Search Bar */}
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
      ) : teachers.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-brand-surface rounded-full flex items-center justify-center mb-4 text-brand-text-secondary">
            <MessageSquare size={32} />
          </div>
          <h3 className="text-lg font-medium text-brand-text-primary mb-2">No contacts found</h3>
          <p className="text-brand-text-secondary max-w-[200px]">Link your children to see their teachers here.</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto -mx-2 px-2 pb-24">
          <div className="grid gap-2">
            {filteredTeachers.map((teacher) => (
              <motion.button
                key={teacher.id}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedTeacher(teacher)}
                className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-brand-surface hover:border-brand-primary/30 transition-all text-left shadow-sm group"
              >
                <Avatar src={teacher.avatar_url} size="lg" />
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-brand-text-primary truncate">{teacher.fullname}</h4>
                  <p className="text-xs text-brand-text-secondary truncate">
                    {teacher.subjects && teacher.subjects.length > 0 
                      ? `${teacher.subjects.join(', ')} teacher`
                      : 'Subject teacher'}
                  </p>
                </div>
                {teacher.unreadCount && teacher.unreadCount > 0 ? (
                  <div className="w-6 h-6 rounded-full bg-brand-primary flex items-center justify-center text-[10px] font-black text-white shadow-lg shadow-brand-primary/20 animate-in zoom-in">
                    {teacher.unreadCount}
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
