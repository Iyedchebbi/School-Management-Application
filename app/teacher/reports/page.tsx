'use client';

import { useState, useEffect } from 'react';
import { FileText, Calendar, User, ChevronRight, MessageCircle, Star, ShieldAlert, ClipboardCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';

interface Report {
  id: string;
  inspector_id: string;
  report_type: 'report' | 'mark' | 'opinion' | 'rule';
  content: string;
  document_url?: string;
  created_at: string;
  inspector: {
    fullname: string;
    avatar_url?: string;
  };
}

export default function TeacherReportsScreen() {
  const { profile } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  const fetchReports = async () => {
    try {
      const { data, error } = await supabase
        .from('inspector_reports')
        .select(`
          *,
          inspector:profiles!inspector_id(fullname, avatar_url)
        `)
        .eq('teacher_id', profile?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReports(data || []);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile) {
      fetchReports();
    }
  }, [profile]);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'report': return <ClipboardCheck size={20} />;
      case 'mark': return <Star size={20} />;
      case 'opinion': return <MessageCircle size={20} />;
      case 'rule': return <ShieldAlert size={20} />;
      default: return <FileText size={20} />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'report': return 'brand-primary';
      case 'mark': return 'amber-500';
      case 'opinion': return 'indigo-500';
      case 'rule': return 'brand-danger';
      default: return 'brand-text-secondary';
    }
  };

  return (
    <div className="p-6 h-full flex flex-col pt-4 overflow-y-auto pb-24">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse"></span>
          <p className="text-brand-text-secondary text-xs uppercase tracking-wider font-semibold">Teacher Dashboard</p>
        </div>
        <h1 className="text-2xl font-heading font-bold text-brand-text-primary tracking-tight">Inspector Reports</h1>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : reports.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <div className="w-20 h-20 bg-brand-surface rounded-full flex items-center justify-center mb-6 text-brand-text-secondary/30">
            <FileText size={40} />
          </div>
          <h3 className="text-lg font-heading font-bold text-brand-text-primary mb-2">No reports yet</h3>
          <p className="text-brand-text-secondary text-sm max-w-[240px]">When an inspector visits your class and submits a report, it will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <motion.div
              layout
              key={report.id}
              onClick={() => setSelectedReport(selectedReport?.id === report.id ? null : report)}
              className="bg-white rounded-2xl border border-brand-border/50 overflow-hidden shadow-sm hover:border-brand-primary/30 transition-all cursor-pointer"
            >
              <div className="p-4 flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-opacity-10 text-${getTypeColor(report.report_type)} bg-${getTypeColor(report.report_type)}`}>
                  {getTypeIcon(report.report_type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <span className={`text-[10px] font-black uppercase tracking-widest text-${getTypeColor(report.report_type)}`}>
                      {report.report_type}
                    </span>
                    <span className="text-[10px] text-brand-text-secondary flex items-center gap-1">
                      <Calendar size={10} />
                      {format(new Date(report.created_at), 'MMM d, yyyy')}
                    </span>
                  </div>
                  <h3 className="font-bold text-brand-text-primary truncate">{report.inspector?.fullname || 'Ministry Inspector'}</h3>
                  <p className={`text-sm text-brand-text-secondary ${selectedReport?.id === report.id ? '' : 'line-clamp-1'}`}>
                    {report.content}
                  </p>
                </div>
                <ChevronRight 
                  size={20} 
                  className={`text-brand-text-secondary transition-transform duration-300 ${selectedReport?.id === report.id ? 'rotate-90' : ''}`} 
                />
              </div>

              <AnimatePresence>
                {selectedReport?.id === report.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="px-4 pb-4 border-t border-brand-border/30 pt-4 bg-brand-surface/30"
                  >
                    <div className="prose prose-sm max-w-none text-brand-text-primary leading-relaxed whitespace-pre-wrap">
                      {report.content}
                    </div>
                    
                    {report.document_url && (
                      <div className="mt-4">
                        <a 
                          href={report.document_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 p-3 rounded-xl bg-brand-primary/10 text-brand-primary text-sm font-bold hover:bg-brand-primary/20 transition-all w-fit"
                        >
                          <FileText size={18} />
                          Download Official Document
                        </a>
                      </div>
                    )}
                    
                    <div className="mt-6 flex items-center justify-between pt-4 border-t border-brand-border/30">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-brand-surface flex items-center justify-center overflow-hidden border border-brand-border/40">
                          {report.inspector?.avatar_url ? (
                            <img src={report.inspector.avatar_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <User size={14} className="text-brand-text-secondary" />
                          )}
                        </div>
                        <span className="text-xs font-bold text-brand-text-primary">{report.inspector?.fullname}</span>
                      </div>
                      <div className="px-3 py-1 rounded-full bg-white border border-brand-border/50 text-[10px] font-bold text-brand-text-secondary uppercase">
                        Verified
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
