'use client';

import { FileText, Download } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export default function ParentClassworkScreen() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [filterType, setFilterType] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!user) return;
      
      const { data: links } = await supabase.from('parent_student_links').select('student_id').eq('parent_id', user.id);
      
      if (links && links.length > 0) {
        const studentIds = links.map(l => l.student_id);
        const { data: stdData } = await supabase.from('students').select('class_id').in('id', studentIds);
        
        if (stdData && stdData.length > 0) {
          const classIds = stdData.map(s => s.class_id);
          const { data: coursesData } = await supabase.from('courses').select('*, classes(class_name)').in('class_id', classIds).order('created_at', { ascending: false });
          if (coursesData) setCourses(coursesData);
        }
      }
      
      setLoading(false);

      // Mark content notifications as read
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('type', 'content')
        .eq('is_read', false);
    }
    
    fetchData();
  }, [user]);

  if (loading) return <LoadingSpinner />;

  const filteredCourses = filterType === 'all' ? courses : courses.filter(c => c.type === filterType);

  return (
    <div className="p-6 h-full flex flex-col pt-4 overflow-hidden">
      <h1 className="text-2xl font-heading font-bold text-brand-text-primary mb-6 shrink-0">Classwork</h1>
      
      <div className="mb-4 overflow-x-auto scrollbar-hide shrink-0 pb-2">
        <div className="flex gap-2 min-w-max">
          {['all', 'course', 'exercise', 'homework', 'test'].map(t => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide transition-all ${
                filterType === t ? 'bg-brand-primary text-brand-text-primary border-brand-primary border shadow-sm border-brand-border/60/50' : 'bg-brand-surface border border-brand-border/60 text-brand-text-secondary hover:bg-brand-primary/10'
              }`}
            >
              {t === 'all' ? 'All Content' : t}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-24 scrollbar-hide space-y-3">
        {filteredCourses.map(course => (
          <div key={course.id} className="bg-brand-card border border-brand-border/60 p-5 rounded-2xl shadow-lg flex flex-col gap-3">
            <div className="flex justify-between items-start">
              <div className="pr-4">
                <h3 className="text-base font-bold text-brand-text-primary mb-1">{course.title}</h3>
                <p className="text-xs text-brand-text-secondary mb-2">{course.classes?.class_name}</p>
                <span className="text-[10px] font-bold text-brand-primary uppercase tracking-widest bg-brand-primary/10 px-2.5 py-1 rounded-full inline-block">
                  {course.type}
                </span>
              </div>
              {course.file_url && (
                <a 
                  href={course.file_url} target="_blank" rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-brand-primary/20 flex items-center justify-center text-brand-primary hover:bg-brand-primary hover:text-white transition-colors shrink-0"
                  title="Open Attachment"
                >
                  <Download size={16} />
                </a>
              )}
            </div>
            {course.description && (
              <p className="text-sm text-brand-text-secondary leading-relaxed bg-brand-bg/20 p-3 rounded-xl border border-brand-border/60">{course.description}</p>
            )}
          </div>
        ))}
        
        {filteredCourses.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center text-center mt-12">
            <div className="w-16 h-16 bg-brand-surface rounded-2xl border border-brand-border/60 border-dashed flex items-center justify-center mb-4 text-brand-text-secondary">
              <FileText size={32} />
            </div>
            <h3 className="text-lg font-medium text-brand-text-primary mb-2">No Content Found</h3>
            <p className="text-brand-text-secondary text-sm">Teachers haven&apos;t uploaded any {filterType !== 'all' ? filterType : ''} content yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
