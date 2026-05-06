'use client';

import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/Avatar';
import { BookOpen, CheckCircle, Calendar, CheckSquare, ChevronLeft } from 'lucide-react';
import { useState, useEffect, use } from 'react';
import { supabase } from '@/lib/supabase';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import Link from 'next/link';

export default function StudentDetailScreen({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const { user } = useAuth();
  
  const [studentDetails, setStudentDetails] = useState<any>(null);
  const [classDetails, setClassDetails] = useState<any>(null);
  const [marks, setMarks] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!user) return;
      
      const studentId = resolvedParams.id;

      // Verify parent has access
      const { data: linkData } = await supabase
        .from('parent_student_links')
        .select('*')
        .eq('parent_id', user.id)
        .eq('student_id', studentId)
        .single();
        
      if (!linkData) {
         setLoading(false);
         return;
      }

      const { data: stdData } = await supabase.from('students').select('*').eq('id', studentId).single();
      
      if (stdData) {
        setStudentDetails(stdData);
        
        const [clsRes, marksRes, attRes] = await Promise.all([
          supabase.from('classes').select('*, teacher_profile:profiles!classes_teacher_id_fkey(*)').eq('id', stdData.class_id).single(),
          supabase.from('marks').select('*').eq('student_id', stdData.id).order('created_at', { ascending: false }),
          supabase.from('attendance').select('*').eq('student_id', stdData.id).order('date', { ascending: false })
        ]);
        
        if (clsRes.data) setClassDetails(clsRes.data);
        if (marksRes.data) setMarks(marksRes.data);
        if (attRes.data) setAttendance(attRes.data);

        // Mark mark and attendance notifications as read for this student
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('user_id', user.id)
          .in('type', ['mark', 'attendance'])
          .like('link', `%${studentId}%`)
          .eq('is_read', false);
      }
      
      setLoading(false);
    }
    
    fetchData();
  }, [user, resolvedParams.id]);

  if (loading) return <LoadingSpinner />;

  if (!studentDetails) {
    return (
      <div className="p-6 h-full flex flex-col items-center justify-center">
        <p className="text-brand-text-primary">Subject not found or access denied.</p>
        <Link href="/parent" className="mt-4 text-brand-primary">Go back</Link>
      </div>
    );
  }

  // Calculate stats
  const presentDays = attendance.filter(a => a.status === 'present').length;
  const totalDays = attendance.length;
  const attPercentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 100;
  
  return (
    <div className="p-6 h-full overflow-y-auto pb-24 scrollbar-hide">
      <div className="mb-6 pt-4 flex items-center gap-4">
        <Link href="/parent" className="w-10 h-10 rounded-full bg-brand-surface border border-brand-border/60 flex items-center justify-center text-brand-text-primary hover:bg-brand-primary/10 transition-colors">
            <ChevronLeft size={20} />
        </Link>
        <h1 className="text-2xl font-heading font-bold text-brand-text-primary tracking-tight">
          Subject Overview
        </h1>
      </div>

      <div className="bg-brand-surface backdrop-blur-xl border border-brand-border/60 rounded-3xl p-6 mb-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 p-[2px] shadow-lg shrink-0">
             <div className="w-full h-full rounded-full bg-brand-card overflow-hidden">
                <Avatar size="lg" alt={studentDetails?.fullname} className="w-full h-full border-0" />
             </div>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-heading font-bold text-brand-text-primary truncate">{studentDetails?.fullname || 'Student'}</h2>
            <p className="text-brand-text-secondary text-[10px] uppercase font-bold tracking-widest mt-1">Code: {studentDetails?.student_code}</p>
          </div>
        </div>
        
        {classDetails && (
          <div className="bg-brand-card rounded-2xl p-4 border border-brand-border/60 shadow-sm flex flex-col gap-2">
            <div>
              <p className="text-xs text-brand-text-secondary font-semibold uppercase tracking-wider mb-1">Subject / Class</p>
              <p className="text-brand-text-primary font-bold text-lg">{classDetails.class_name}</p>
              {classDetails.level && <p className="text-sm text-brand-text-secondary mt-0.5">{classDetails.level}</p>}
            </div>
          </div>
        )}
      </div>

      <h3 className="text-lg font-bold text-brand-text-primary mb-4 flex items-center gap-2">
        <span className="text-[#10B981]">⚡</span> Performance
      </h3>
      
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-brand-card border border-brand-border/60 p-5 rounded-2xl shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-16 h-16 bg-[#06B6D4]/20 rounded-bl-full transition-transform group-hover:scale-110"></div>
          <p className="text-brand-text-secondary text-[10px] font-bold uppercase tracking-wider mb-2">Latest Mark</p>
          <div className="flex items-center gap-2">
            <h4 className="text-3xl font-bold text-brand-text-primary">
              {marks.length > 0 ? `${marks[0].mark}` : '-'}
            </h4>
            {marks.length > 0 && <span className="text-sm font-bold text-brand-text-secondary">/ {marks[0].max_mark}</span>}
          </div>
          <div className="mt-3 text-[#06B6D4] text-xs font-semibold truncate">
            {marks.length > 0 ? (marks[0].material_category || marks[0].title || marks[0].subject) : 'No marks yet'}
          </div>
        </div>
        
        <div className="bg-brand-card border border-brand-border/60 p-5 rounded-2xl shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-16 h-16 bg-[#10B981]/20 rounded-bl-full transition-transform group-hover:scale-110"></div>
          <p className="text-brand-text-secondary text-[10px] font-bold uppercase tracking-wider mb-2">Attendance</p>
          <div className="flex items-center gap-2">
            <h4 className="text-3xl font-bold text-brand-text-primary">{attPercentage}%</h4>
          </div>
          <div className="mt-3 text-[#10B981] text-xs font-semibold">
            {presentDays} / {totalDays} Days
          </div>
        </div>
      </div>
      
      {/* Marks Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-brand-text-primary flex items-center gap-2">
            <CheckSquare size={20} className="text-brand-primary" /> Recent Marks
          </h3>
        </div>
        
        <div className="space-y-3">
          {marks.slice(0, 5).map(m => (
            <div key={m.id} className="bg-brand-surface border border-brand-border/60 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <h4 className="text-brand-text-primary font-bold text-sm mb-1">{m.subject || m.title || 'Assignment'}</h4>
                <p className="text-xs text-brand-text-secondary font-semibold uppercase tracking-wider">
                  {m.comment || 'No comment'}
                </p>
              </div>
              <div className="text-right">
                <span className="text-brand-primary font-bold text-lg">{m.mark}</span>
                <span className="text-brand-text-secondary text-xs ml-1">/ {m.max_mark}</span>
              </div>
            </div>
          ))}
          
          {marks.length === 0 && (
            <div className="text-center py-6 text-brand-text-secondary text-sm bg-brand-surface border border-brand-border/60 rounded-2xl border-dashed">
              No marks available.
            </div>
          )}
        </div>
      </div>
      
      {/* Attendance Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-brand-text-primary flex items-center gap-2">
            <Calendar size={20} className="text-brand-secondary" /> Recent Attendance
          </h3>
        </div>
        
        <div className="space-y-3">
          {attendance.slice(0, 5).map(a => (
            <div key={a.id} className="bg-brand-surface border border-brand-border/60 p-4 rounded-2xl flex items-center justify-between">
              <span className="text-brand-text-secondary text-sm font-medium">
                {new Date(a.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
              <span className={`text-xs uppercase tracking-wider font-bold px-3 py-1 rounded-full border ${
                a.status === 'present' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' :
                a.status === 'absent' ? 'bg-red-500/10 border-red-500/20 text-red-500' :
                'bg-amber-500/10 border-amber-500/20 text-amber-500'
              }`}>
                {a.status}
              </span>
            </div>
          ))}
          
          {attendance.length === 0 && (
            <div className="text-center py-6 text-brand-text-secondary text-sm bg-brand-surface border border-brand-border/60 rounded-2xl border-dashed">
              No attendance records yet.
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
