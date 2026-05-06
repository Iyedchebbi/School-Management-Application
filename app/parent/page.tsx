'use client';

import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/Avatar';
import { BookOpen, CheckSquare, Calendar, Plus, Link as LinkIcon, User, Library, GraduationCap, X, Bell } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { Modal } from '@/components/Modal';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { notificationService } from '@/lib/notification-service';
import { NotificationsModal } from '@/components/NotificationsModal';
import { useNotifications } from '@/hooks/use-notifications';

export default function ParentHomeScreen() {
  const { user, profile } = useAuth();
  const [links, setLinks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [studentCode, setStudentCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const { unreadNotifications, fetchCounts } = useNotifications();

  const fetchLinkedStudents = useCallback(async () => {
    if (!user) return;
    
    // Fetch links, and deeply fetch student -> class -> teacher profile
    const { data: linkedData, error } = await supabase
      .from('parent_student_links')
      .select(`
        *,
        students (
          *,
          classes (
            *,
            teacher:profiles!classes_teacher_id_fkey (fullname)
          )
        )
      `)
      .eq('parent_id', user.id)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error("Fetch links error", error?.message || error);
      setLinks([]);
    } else {
      setLinks(linkedData || []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchLinkedStudents();
  }, [fetchLinkedStudents]);

  const handleJoinClass = async () => {
    if (!studentCode || !user) return;
    setJoining(true);
    setJoinError('');

    const codeToSearch = studentCode.trim().toUpperCase();
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .eq('student_code', codeToSearch)
      .single();

    if (studentError || !student) {
      setJoinError('Invalid student code. Please check with the teacher.');
      setJoining(false);
      return;
    }

    const { error: linkError } = await supabase
      .from('parent_student_links')
      .insert([{
        parent_id: user.id,
        student_id: student.id,
        student_code: student.student_code
      }]);

    if (linkError) {
      if (linkError.code === '23505') {
        setJoinError('You are already linked to this student.');
      } else {
        setJoinError('Database error occurred. Please try again later.');
        // console.error(linkError);
      }
      setJoining(false);
      return;
    }

    // Trigger notification for the teacher
    if (student.teacher_id) {
       notificationService.trigger({
         userId: student.teacher_id,
         type: 'student_join',
         title: 'New Student Joined',
         description: `${student.fullname} has been linked by a parent.`,
         link: `/teacher/classes/${student.class_id}`
       });
    }

    setStudentCode('');
    setShowJoinModal(false);
    fetchLinkedStudents();
    setJoining(false);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="p-6 h-full overflow-y-auto pb-24 scrollbar-hide">
      <div className="mb-10 pt-4 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-heading font-bold text-brand-text-primary tracking-tight mb-1 leading-tight">
            Hi, {profile?.fullname?.split(' ')[0] || 'Parent'} 👋
          </h1>
          <div className="flex items-center gap-2 mt-2">
            <div className="w-2 h-2 rounded-full bg-brand-success shadow-sm"></div>
            <p className="text-brand-text-secondary uppercase text-[11px] tracking-widest font-semibold flex items-center gap-1.5">
              Parent Dashboard
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setIsNotificationsOpen(true)}
            className="w-12 h-12 rounded-xl bg-white border border-brand-border flex items-center justify-center relative shadow-sm cursor-pointer hover:bg-gray-50 transition-colors text-brand-text-primary"
          >
            <Bell size={22} className="stroke-[2.5]" />
            {unreadNotifications && (
              <div className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-brand-danger rounded-full border-2 border-white animate-pulse"></div>
            )}
          </button>
          <button 
            onClick={() => setShowJoinModal(true)}
            className="bg-brand-primary text-white hover:bg-brand-primary/90 transition-all w-12 h-12 rounded-xl flex items-center justify-center shadow-sm"
          >
            <Plus size={22} className="stroke-[2.5]" />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between mb-4 px-1">
          <h3 className="text-[18px] font-bold text-brand-text-primary tracking-tight">
            My Subjects
          </h3>
          <span className="text-[11px] font-bold text-brand-text-secondary bg-gray-100 border border-brand-border px-2 py-1 rounded-full uppercase tracking-wider">
            {links.length} Connected
          </span>
        </div>
        
        {links.length > 0 ? (
          <div className="grid gap-3">
            {links.map((link, index) => {
              return (
              <motion.div
                key={link.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
              >
                <Link href={`/parent/student/${link.student_id}`}>
                  <div className="bg-white border border-brand-border rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.08)] hover:border-brand-primary/30 transition-all flex items-center group relative overflow-hidden">
                    <div className="relative z-10 flex items-center gap-4 w-full">
                      <div className="w-14 h-14 rounded-xl bg-gray-50 border border-brand-border flex items-center justify-center shrink-0 group-hover:bg-brand-primary group-hover:border-transparent transition-all duration-300">
                        <Library size={24} className="text-brand-text-primary group-hover:text-white transition-colors" />
                      </div>
                      
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <h3 className="text-[17px] font-black text-brand-text-primary truncate tracking-tight uppercase">
                            {link.students?.classes?.class_name || 'Subject'}
                          </h3>
                        </div>
                        
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center text-[13px] font-bold text-brand-text-secondary tracking-wide uppercase">
                            <User size={12} className="mr-2 text-brand-primary" />
                            {link.students?.fullname || 'Student'}
                          </div>
                          <div className="flex items-center text-[12px] font-medium text-brand-text-secondary/70 italic">
                             Teacher: {link.students?.classes?.teacher?.fullname || 'Assigned soon'}
                          </div>
                          <div className="mt-1">
                            <span className="text-[10px] font-black bg-gray-50 border border-brand-border px-2 py-0.5 rounded text-brand-text-secondary tracking-widest">
                                ID: {link.student_code}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="w-8 h-8 rounded-full bg-gray-50 border border-brand-border flex items-center justify-center text-brand-text-secondary group-hover:bg-brand-primary/10 group-hover:text-brand-primary group-hover:border-transparent transition-all">
                        <Plus size={18} className="stroke-[2.5]" />
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-brand-text-secondary bg-white rounded-2xl border border-brand-border border-dashed shadow-sm">
            <div className="w-14 h-14 rounded-xl bg-gray-50 flex items-center justify-center mb-4 border border-brand-border">
              <Library size={24} className="text-brand-text-secondary" />
            </div>
            <p className="font-semibold text-brand-text-primary text-[15px]">No subjects added yet</p>
            <p className="text-[13px] mt-1.5 max-w-[220px] text-center text-brand-text-secondary">Click the plus icon to add a subject.</p>
            <Button className="mt-6 w-auto px-6 h-10" onClick={() => setShowJoinModal(true)}>
              Add Subject
            </Button>
          </div>
        )}
      </div>

      <Modal isOpen={showJoinModal} onClose={() => setShowJoinModal(false)} title="Add Subject">
        <div className="space-y-6 mb-8">
          <p className="text-[15px] text-brand-text-secondary leading-relaxed font-medium">
            Enter the unique student code provided by the teacher to access your child's records, marks, and attendance.
          </p>
          {joinError && (
            <motion.div 
              initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }}
              className="p-4 rounded-xl bg-red-50 border border-brand-danger/20 text-brand-danger text-[13px] font-bold flex items-center gap-2"
            >
              <X size={16} /> {joinError}
            </motion.div>
          )}
          <Input 
            label="Student Code" 
            placeholder="e.g. CI6GGY"
            value={studentCode}
            onChange={e => setStudentCode(e.target.value.toUpperCase())}
            maxLength={6}
            className="text-2xl font-mono tracking-[0.3em] h-16 py-6 text-center"
          />
        </div>
        <Button onClick={handleJoinClass} isLoading={joining} className="h-14 text-lg">
          Confirm & Add Subject
        </Button>
      </Modal>

      <NotificationsModal 
        isOpen={isNotificationsOpen} 
        onClose={() => {
          setIsNotificationsOpen(false);
          fetchCounts();
        }} 
      />
    </div>
  );
}

