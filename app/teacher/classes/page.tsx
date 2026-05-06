'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { GradientCard } from '@/components/GradientCard';
import { Modal } from '@/components/Modal';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { BookOpen, Users, FileText, CheckSquare, Plus, X, User, Edit2, Trash2, MoreVertical } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/Toast';

export default function ClassesListScreen() {
  const { profile } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newClass, setNewClass] = useState({ name: '', level: '' });
  const [creating, setCreating] = useState(false);
  const [editingClass, setEditingClass] = useState<any>(null);
  const [newJoins, setNewJoins] = useState<Set<string>>(new Set());

  const fetchClasses = useCallback(async () => {
    if (!profile?.id) return;
    const { data } = await supabase
      .from('classes')
      .select('*, students(count)')
      .eq('teacher_id', profile.id)
      .order('created_at', { ascending: false });
    setClasses(data || []);
    
    // Fetch if there are unread join notifications for these classes
    const { data: joinNotifs } = await supabase
      .from('notifications')
      .select('link')
      .eq('user_id', profile.id)
      .eq('type', 'student_join')
      .eq('is_read', false);
    
    const joinPaths = new Set(joinNotifs?.map(n => n.link) || []);
    setNewJoins(joinPaths);
    
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    fetchClasses();
  }, [fetchClasses]);

  const handleCreateClass = async () => {
    if (!newClass.name || !newClass.level || !profile?.id) return;
    setCreating(true);

    if (editingClass) {
      const { error } = await supabase.from('classes')
        .update({ class_name: newClass.name, level: newClass.level })
        .eq('id', editingClass.id);
      if (!error) {
        setShowModal(false);
        setNewClass({ name: '', level: '' });
        setEditingClass(null);
        fetchClasses();
        showToast('Class updated successfully!', 'success');
      } else {
        showToast(error.message, 'error');
      }
    } else {
      const { error } = await supabase.from('classes').insert([
        { teacher_id: profile.id, class_name: newClass.name, level: newClass.level }
      ]);
      if (!error) {
        setShowModal(false);
        setNewClass({ name: '', level: '' });
        fetchClasses();
        showToast('Class created successfully!', 'success');
      } else {
        showToast(error.message, 'error');
      }
    }
    setCreating(false);
  };

  const handleDeleteClass = async (e: React.MouseEvent, classId: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this class? All associated students and data will be lost.')) {
      const { error } = await supabase.from('classes').delete().eq('id', classId);
      if (!error) {
        showToast('Class deleted', 'info');
        fetchClasses();
      } else {
        showToast(error.message, 'error');
      }
    }
  };

  const openEditModal = (e: React.MouseEvent, cls: any) => {
    e.stopPropagation();
    setEditingClass(cls);
    setNewClass({ name: cls.class_name, level: cls.level });
    setShowModal(true);
  };

  return (
    <div className="p-6 h-full flex flex-col bg-brand-bg">
      <div className="flex items-center justify-between mb-8 pt-4">
        <h1 className="text-3xl font-heading font-black text-brand-text-primary tracking-tight">My Classes</h1>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-brand-primary text-white w-12 h-12 flex items-center justify-center rounded-xl transition-all shadow-[0_8px_24px_-4px_rgba(0,82,255,0.4)] hover:scale-105 active:scale-95"
        >
          <Plus size={24} className="stroke-[3]" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto pb-10 scrollbar-hide">
        {loading ? (
          <p className="text-brand-text-secondary text-center py-10 font-bold uppercase tracking-widest text-[11px]">Loading classes...</p>
        ) : classes.length === 0 ? (
          <div className="text-center py-20 bg-white border border-brand-border border-dashed rounded-[2rem] shadow-sm">
            <div className="w-20 h-20 bg-gray-50 border border-brand-border rounded-2xl flex items-center justify-center mx-auto mb-6">
              <BookOpen size={32} className="text-brand-text-secondary opacity-40" />
            </div>
            <h3 className="text-xl font-heading font-bold text-brand-text-primary mb-2">No active classes</h3>
            <p className="text-brand-text-secondary text-sm max-w-[200px] mx-auto">Create your first class to start managing your students.</p>
          </div>
        ) : (
          classes.map((cls, idx) => {
            return (
              <motion.div
                key={cls.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="p-6 rounded-[2rem] bg-white border border-brand-border relative overflow-hidden shadow-[0_4px_12px_rgba(0,0,0,0.02)] cursor-pointer hover:shadow-[0_20px_40px_-10px_rgba(0,0,0,0.08)] transition-all group"
                onClick={() => router.push(`/teacher/classes/${cls.id}`)}
              >
                {newJoins.has(`/teacher/classes/${cls.id}`) && (
                  <div className="absolute top-0 right-0 w-8 h-8 bg-brand-danger flex items-center justify-center rounded-bl-2xl shadow-sm z-20">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  </div>
                )}
                <div className="absolute top-6 right-6 flex space-x-2">
                  <button 
                    onClick={(e) => openEditModal(e, cls)}
                    className="w-9 h-9 rounded-xl bg-gray-50 border border-brand-border flex items-center justify-center text-brand-text-secondary hover:text-brand-primary hover:bg-brand-primary/10 transition-colors"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button 
                    onClick={(e) => handleDeleteClass(e, cls.id)}
                    className="w-9 h-9 rounded-xl bg-gray-50 border border-brand-border flex items-center justify-center text-brand-text-secondary hover:text-brand-danger hover:bg-brand-danger/10 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="flex flex-col h-full">
                  <div className="mb-6">
                    <span className="text-[11px] font-black uppercase tracking-widest text-brand-primary bg-brand-primary/10 px-3 py-1 rounded-full">
                      {cls.level}
                    </span>
                    <h3 className="text-2xl font-heading font-black mt-3 mb-1 text-brand-text-primary tracking-tight leading-tight uppercase">{cls.class_name}</h3>
                  </div>

                  <div className="flex items-center justify-between mt-auto pt-6 border-t border-brand-border/60">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-brand-text-secondary">
                          <Users size={16} className="stroke-[2.5]" /> 
                        </div>
                        <span className="font-bold text-[13px] text-brand-text-secondary uppercase tracking-wider">{cls.students[0]?.count || 0} Enrolled</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-2 animate-in fade-in duration-700">
                        {[1,2].map(i => (
                          <div key={i} className="w-7 h-7 rounded-lg border-2 border-white bg-gray-100 flex items-center justify-center">
                            <User size={12} className="text-brand-text-secondary opacity-40" />
                          </div>
                        ))}
                      </div>
                      <div className="w-8 h-8 bg-brand-text-primary rounded-lg flex items-center justify-center text-white shadow-lg group-hover:bg-brand-primary transition-all">
                        <Plus size={16} className="stroke-[3]" />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Add Class Modal */}
      <Modal 
        isOpen={showModal} 
        onClose={() => { setShowModal(false); setEditingClass(null); setNewClass({ name: '', level: '' }); }} 
        title={editingClass ? 'Edit Class' : 'Create New Class'}
      >
        <div className="space-y-5 mb-8">
          <Input 
            label="Class Name" 
            placeholder="e.g. Mathematics 101"
            value={newClass.name}
            onChange={e => setNewClass({ ...newClass, name: e.target.value })}
            className="text-lg py-5"
          />
          <Input 
            label="Level / Grade" 
            placeholder="e.g. 10th Grade"
            value={newClass.level}
            onChange={e => setNewClass({ ...newClass, level: e.target.value })}
            className="text-lg py-5"
          />
        </div>
        
        <Button onClick={handleCreateClass} isLoading={creating} className="h-14 text-lg">
          {editingClass ? 'Save Changes' : 'Confirm & Create'}
        </Button>
      </Modal>
    </div>
  );
}

function ActionIcon({ icon: Icon, label }: any) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="w-10 h-10 rounded-full bg-brand-surface flex items-center justify-center text-brand-text-secondary">
        <Icon size={18} />
      </div>
      <span className="text-[10px] text-brand-text-secondary font-medium">{label}</span>
    </div>
  );
}
