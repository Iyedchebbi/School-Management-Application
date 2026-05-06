'use client';

import { useState, useEffect } from 'react';
import { Building2, User, ChevronRight, FileText, ArrowLeft, Send, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { notificationService } from '@/lib/notification-service';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useToast } from '@/components/Toast';

interface School {
  id: string;
  name: string;
  address?: string;
}

interface Teacher {
  id: string;
  fullname: string;
  email: string;
  school_name: string;
  avatar_url?: string;
}

type ViewState = 'schools' | 'teachers' | 'report';

export default function InspectorHomeScreen() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [view, setView] = useState<ViewState>('schools');
  const [schools, setSchools] = useState<School[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Report form state
  const [reportType, setReportType] = useState<'report' | 'mark' | 'opinion' | 'rule'>('report');
  const [content, setContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  
  // History state
  const [history, setHistory] = useState<any[]>([]);

  const fetchSchools = async () => {
    setLoading(true);
    try {
      // Fetch unique school names from teacher profiles
      const { data, error } = await supabase
        .from('profiles')
        .select('school_name')
        .eq('role', 'teacher')
        .not('school_name', 'is', null);
      
      if (error) throw error;
      
      // Filter unique schools and format as School objects
      const uniqueSchoolNames = Array.from(new Set(data.map(p => p.school_name)));
      const schoolsList: School[] = uniqueSchoolNames.map((name, index) => ({
        id: `school-${index}`,
        name: name as string,
        address: 'Registered Institution'
      }));
      
      setSchools(schoolsList);
    } catch (error) {
      console.error('Error fetching schools:', error);
      showToast('Failed to load schools', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('inspector_reports')
        .select('*, teacher:profiles!teacher_id(fullname)')
        .eq('inspector_id', profile?.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setHistory(data || []);
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  useEffect(() => {
    fetchSchools();
    fetchHistory();
  }, []);

  const fetchTeachers = async (schoolName: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'teacher')
        .eq('school_name', schoolName);
      if (error) throw error;
      setTeachers(data || []);
      setView('teachers');
    } catch (error) {
      console.error('Error fetching teachers:', error);
      showToast('Failed to load teachers', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSchoolClick = (school: School) => {
    setSelectedSchool(school);
    fetchTeachers(school.name);
  };

  const handleTeacherClick = (teacher: Teacher) => {
    setSelectedTeacher(teacher);
    setView('report');
  };

  const handleSubmitReport = async () => {
    if (!content.trim()) {
      showToast('Please enter report content', 'error');
      return;
    }

    if ((reportType === 'report' || reportType === 'rule') && !file) {
      showToast('Please upload a document for this report type', 'error');
      return;
    }

    setSubmitting(true);
    try {
      let documentUrl = null;

      if (file) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${profile?.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('reports')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('reports')
          .getPublicUrl(filePath);
        
        documentUrl = publicUrl;
      }

      const { error } = await supabase
        .from('inspector_reports')
        .insert({
          inspector_id: profile?.id,
          teacher_id: selectedTeacher?.id,
          school_name: selectedSchool?.name,
          report_type: reportType,
          content: content.trim(),
          document_url: documentUrl
        });

      if (error) throw error;
      
      if (selectedTeacher?.id) {
        await notificationService.trigger({
          userId: selectedTeacher.id,
          type: 'report',
          title: `New Inspector Report`,
          description: `An inspector has submitted a new ${reportType} report for your class.`,
          link: '/teacher/reports',
        });
      }

      showToast('Report published successfully!', 'success');
      setContent('');
      setFile(null);
      fetchHistory();
      setView('teachers');
    } catch (error) {
      console.error('Error submitting report:', error);
      showToast('Failed to publish report', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm('Are you sure you want to delete this report?')) return;
    
    try {
      const { error } = await supabase
        .from('inspector_reports')
        .delete()
        .eq('id', reportId);
      
      if (error) throw error;
      showToast('Report deleted', 'success');
      fetchHistory();
    } catch (error) {
      showToast('Failed to delete report', 'error');
    }
  };

  const goBack = () => {
    if (view === 'report') setView('teachers');
    else if (view === 'teachers') setView('schools');
  };

  return (
    <div className="p-6 h-full flex flex-col pt-4 overflow-y-auto pb-24">
      <div className="mb-6 flex items-center gap-4">
        {view !== 'schools' && (
          <button onClick={goBack} className="p-2 -ml-2 rounded-full hover:bg-brand-surface text-brand-text-secondary transition-colors">
            <ArrowLeft size={24} />
          </button>
        )}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse"></span>
            <p className="text-brand-text-secondary text-xs uppercase tracking-wider font-semibold">Inspector Portal</p>
          </div>
          <h1 className="text-2xl font-heading font-bold text-brand-text-primary tracking-tight">
            {view === 'schools' ? 'Schools Directory' : 
             view === 'teachers' ? selectedSchool?.name : 
             'New Report'}
          </h1>
        </div>
      </div>
      
      {loading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}

      {!loading && (
        <AnimatePresence mode="wait">
          {view === 'schools' && (
            <motion.div 
              key="schools"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-3"
            >
              {schools.length === 0 ? (
                <div className="text-center py-12">
                  <Building2 size={48} className="mx-auto text-brand-text-secondary opacity-20 mb-4" />
                  <p className="text-brand-text-secondary">No schools available</p>
                </div>
              ) : (
                schools.map((school) => (
                  <button
                    key={school.id}
                    onClick={() => handleSchoolClick(school)}
                    className="w-full flex items-center gap-4 p-4 rounded-2xl bg-white border border-brand-border/50 hover:border-brand-primary/50 transition-all text-left shadow-sm group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                      <Building2 size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-brand-text-primary group-hover:text-brand-primary transition-colors">{school.name}</h3>
                      <p className="text-xs text-brand-text-secondary">{school.address || 'Central District'}</p>
                    </div>
                    <ChevronRight size={20} className="text-brand-text-secondary opacity-40 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))
              )}
            </motion.div>
          )}

          {view === 'teachers' && (
            <motion.div 
              key="teachers"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-3"
            >
              {teachers.length === 0 ? (
                <div className="text-center py-12">
                  <User size={48} className="mx-auto text-brand-text-secondary opacity-20 mb-4" />
                  <p className="text-brand-text-secondary">No teachers found in this school</p>
                </div>
              ) : (
                teachers.map((teacher) => (
                  <button
                    key={teacher.id}
                    onClick={() => handleTeacherClick(teacher)}
                    className="w-full flex items-center gap-4 p-4 rounded-2xl bg-white border border-brand-border/50 hover:border-brand-primary/50 transition-all text-left shadow-sm group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-500 overflow-hidden">
                      {teacher.avatar_url ? (
                        <img src={teacher.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User size={24} />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-brand-text-primary group-hover:text-brand-primary transition-colors">{teacher.fullname}</h3>
                      <p className="text-xs text-brand-text-secondary">{teacher.email}</p>
                    </div>
                    <div className="px-3 py-1 rounded-full bg-brand-surface text-[10px] font-bold text-brand-text-secondary group-hover:bg-brand-primary/10 group-hover:text-brand-primary transition-colors">
                      CREATE REPORT
                    </div>
                  </button>
                ))
              )}
            </motion.div>
          )}

          {view === 'report' && (
            <motion.div 
              key="report"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              <div className="p-4 rounded-2xl bg-brand-surface border border-brand-border/50">
                <p className="text-xs text-brand-text-secondary uppercase tracking-wider font-bold mb-2">Subject Teacher</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-500 overflow-hidden">
                    {selectedTeacher?.avatar_url ? (
                      <img src={selectedTeacher.avatar_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User size={20} />
                    )}
                  </div>
                  <p className="font-bold text-brand-text-primary">{selectedTeacher?.fullname}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-brand-text-secondary uppercase tracking-wider mb-2 block px-1">Report Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['report', 'mark', 'opinion', 'rule'] as const).map((type) => (
                      <button
                        key={type}
                        onClick={() => {
                          setReportType(type);
                          if (type === 'mark' || type === 'opinion') setFile(null);
                        }}
                        className={`py-3 px-4 rounded-xl border text-sm font-bold capitalize transition-all ${
                          reportType === type 
                          ? 'bg-brand-primary border-brand-primary text-white shadow-lg shadow-brand-primary/20' 
                          : 'bg-white border-brand-border text-brand-text-secondary hover:border-brand-primary/30'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {(reportType === 'report' || reportType === 'rule') && (
                  <div>
                    <label className="text-xs font-bold text-brand-text-secondary uppercase tracking-wider mb-2 block px-1">Upload Document</label>
                    <div className="relative">
                      <input
                        type="file"
                        onChange={(e) => setFile(e.target.files?.[0] || null)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        accept=".pdf,.doc,.docx,.jpg,.png"
                      />
                      <div className={`p-4 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center gap-2 ${
                        file ? 'bg-brand-primary/5 border-brand-primary text-brand-primary' : 'bg-white border-brand-border text-brand-text-secondary'
                      }`}>
                        <FileText size={24} />
                        <span className="text-sm font-medium">{file ? file.name : 'Select PDF or Image'}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs font-bold text-brand-text-secondary uppercase tracking-wider mb-2 block px-1">Evaluation & Feedback</label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Provide professional feedback..."
                    className="w-full h-40 p-4 rounded-2xl bg-white border border-brand-border/50 focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none text-brand-text-primary placeholder:text-brand-text-secondary/50 transition-all resize-none"
                  />
                </div>

                <div className="pt-4">
                  <Button 
                    onClick={handleSubmitReport} 
                    isLoading={submitting}
                    leftIcon={<Send size={18} />}
                  >
                    Publish Report
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {view === 'schools' && history.length > 0 && (
        <div className="mt-12">
          <h2 className="text-lg font-heading font-bold text-brand-text-primary mb-4">Recent Submissions</h2>
          <div className="space-y-3">
            {history.map((item) => (
              <div key={item.id} className="p-4 rounded-2xl bg-white border border-brand-border/40 flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-surface flex items-center justify-center text-brand-text-secondary">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-brand-text-primary capitalize">{item.report_type}: {item.teacher?.fullname}</h4>
                    <p className="text-[10px] text-brand-text-secondary">{new Date(item.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <button 
                  onClick={() => handleDeleteReport(item.id)}
                  className="p-2 rounded-full text-brand-danger opacity-0 group-hover:opacity-100 hover:bg-brand-danger/10 transition-all"
                >
                  <ShieldAlert size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
