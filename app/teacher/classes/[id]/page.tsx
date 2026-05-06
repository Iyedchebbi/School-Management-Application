'use client';

import { useEffect, useState, use, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { MobileLayout } from '@/components/MobileLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { generateUniqueStudentCode } from '@/lib/studentCodeGenerator';
import { Users, FileText, CheckSquare, Calendar, Plus, Copy, X, Edit2, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/Avatar';
import { GradientCard } from '@/components/GradientCard';
import { Modal } from '@/components/Modal';
import { notificationService } from '@/lib/notification-service';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/context/AuthContext';

export default function ClassDetailScreen({ params }: { params: Promise<{ id: string }> }) {
  const { id: classId } = use(params);
  const { showToast } = useToast();
  const [classInfo, setClassInfo] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('students');
  const [loading, setLoading] = useState(true);

  const fetchClassInfo = useCallback(async () => {
    const { data } = await supabase.from('classes').select('*').eq('id', classId).single();
    setClassInfo(data);
    setLoading(false);
  }, [classId]);

  useEffect(() => {
    fetchClassInfo();

    // Mark join notifications as read
    const markJoinsRead = async () => {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('link', `/teacher/classes/${classId}`)
        .eq('type', 'student_join')
        .eq('is_read', false);
    };
    markJoinsRead();
  }, [fetchClassInfo, classId]);

  if (loading) return null;

  return (
    <MobileLayout showBackButton title={classInfo?.class_name || 'Class Details'}>
      <div className="flex flex-col h-full overflow-hidden w-full">
        {/* Tab Header */}
        <div className="flex w-full bg-white border-b border-brand-border p-2 relative z-40 shrink-0 shadow-sm">
          <div className="flex w-full gap-2 items-center justify-between max-w-md mx-auto">
            <TabButton active={activeTab === 'students'} onClick={() => setActiveTab('students')} icon={Users} label="Students" />
            <TabButton active={activeTab === 'content'} onClick={() => setActiveTab('content')} icon={FileText} label="Content" />
            <TabButton active={activeTab === 'marks'} onClick={() => setActiveTab('marks')} icon={CheckSquare} label="Marks" />
            <TabButton active={activeTab === 'attendance'} onClick={() => setActiveTab('attendance')} icon={Calendar} label="Attend" />
          </div>
        </div>

        {/* Tab Content Area. Scrollable. */}
        <div className="flex-1 overflow-y-auto w-full px-4 py-2 scrollbar-hide pb-24 bg-brand-bg">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'students' && <StudentsTab classId={classId} teacherId={classInfo?.teacher_id} />}
              {activeTab === 'content' && <ContentTab classId={classId} teacherId={classInfo?.teacher_id} className={classInfo?.class_name} />}
              {activeTab === 'marks' && <MarksTab classId={classId} />}
              {activeTab === 'attendance' && <AttendanceTab classId={classId} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MobileLayout>
  );
}

function TabButton({ active, onClick, icon: Icon, label }: any) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 flex flex-col items-center justify-center p-2.5 rounded-xl transition-all min-w-[70px] relative overflow-hidden ${
        active ? 'bg-white shadow-sm ring-1 ring-brand-border' : 'hover:bg-gray-50 text-brand-text-secondary'
      }`}
    >
      <Icon size={18} className={cn("transition-colors", active ? 'text-brand-primary stroke-[2.5]' : 'text-brand-text-secondary opacity-60')} />
      <span className={cn(
        "text-[10px] mt-1 font-bold uppercase tracking-wider transition-colors",
        active ? 'text-brand-text-primary' : 'text-brand-text-secondary opacity-60'
      )}>
        {label}
      </span>
      {active && (
        <motion.div layoutId="tabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-primary" />
      )}
    </button>
  );
}

function StudentsTab({ classId, teacherId }: { classId: string, teacherId: string }) {
  const { showToast } = useToast();
  const [students, setStudents] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  
  // For Edit
  const [editingStudent, setEditingStudent] = useState<any>(null);

  const fetchStudents = useCallback(async () => {
    const { data } = await supabase.from('students').select('*').eq('class_id', classId).order('fullname');
    setStudents(data || []);
  }, [classId]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleSaveStudent = async () => {
    if (!newStudentName) return;
    setAdding(true);

    if (editingStudent) {
      // Update existing student
      const { error } = await supabase.from('students')
        .update({ fullname: newStudentName })
        .eq('id', editingStudent.id);
      
      if (!error) {
        fetchStudents();
        closeModals();
        showToast('Student info updated!', 'success');
      } else {
        showToast(error.message, 'error');
      }
    } else {
      // Add new student
      const code = await generateUniqueStudentCode();
      const { error } = await supabase.from('students').insert([
        { class_id: classId, teacher_id: teacherId, fullname: newStudentName, student_code: code }
      ]);
      
      if (!error) {
        setGeneratedCode(code);
        fetchStudents();
        showToast('Student enrolled!', 'success');
      } else {
        showToast(error.message, 'error');
      }
    }
    setAdding(false);
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (window.confirm("Are you sure you want to delete this student?")) {
      const { error } = await supabase.from('students').delete().eq('id', studentId);
      if (!error) {
        showToast('Student removed', 'info');
        fetchStudents();
      } else {
        showToast(error.message, 'error');
      }
    }
  };

  const handleCopyCode = () => {
    if (generatedCode) {
      navigator.clipboard.writeText(generatedCode);
    }
  };

  const openEditModal = (student: any) => {
    setEditingStudent(student);
    setNewStudentName(student.fullname);
    setShowModal(true);
  };

  const closeModals = () => {
    setShowModal(false);
    setNewStudentName('');
    setGeneratedCode(null);
    setEditingStudent(null);
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex items-center justify-between px-2">
        <h2 className="text-xl font-heading font-black text-brand-text-primary tracking-tight">CLASS ROSTER</h2>
        <button 
          onClick={() => { setEditingStudent(null); setNewStudentName(''); setShowModal(true); }}
          className="w-10 h-10 bg-brand-primary text-white rounded-xl flex items-center justify-center shadow-lg shadow-brand-primary/20 hover:scale-105 transition-transform"
        >
          <Plus size={22} className="stroke-[3]" />
        </button>
      </div>

      <div className="space-y-3 px-1">
        {students.map(student => (
          <div key={student.id} className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-brand-border shadow-sm transition-all hover:border-brand-primary/30 group">
            <div className="w-12 h-12 rounded-xl bg-gray-50 border border-brand-border flex items-center justify-center shrink-0">
               <Avatar size="md" alt={student.fullname} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-[16px] font-bold text-brand-text-primary truncate tracking-tight">{student.fullname}</h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-black text-brand-text-secondary bg-gray-100 px-2 py-0.5 rounded tracking-widest uppercase">
                  CODE: {student.student_code}
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-1 shrink-0">
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(student.student_code);
                  alert('Code copied!');
                }}
                className="w-9 h-9 rounded-lg bg-gray-50 border border-brand-border flex items-center justify-center text-brand-text-secondary hover:text-brand-primary hover:bg-brand-primary/10 transition-colors"
                title="Copy Code"
              >
                <Copy size={14} />
              </button>
              <button 
                onClick={() => openEditModal(student)}
                className="w-9 h-9 rounded-lg bg-gray-50 border border-brand-border flex items-center justify-center text-brand-text-secondary hover:text-brand-primary transition-colors"
                title="Edit Student"
              >
                <Edit2 size={14} />
              </button>
              <button 
                onClick={() => handleDeleteStudent(student.id)}
                className="w-9 h-9 rounded-lg bg-gray-50 border border-brand-border flex items-center justify-center text-brand-text-secondary hover:text-brand-danger hover:bg-brand-danger/10 transition-colors"
                title="Delete Student"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}

        {students.length === 0 && (
          <div className="text-center py-12 text-brand-text-secondary bg-white rounded-3xl border border-brand-border border-dashed shadow-sm">
            <div className="w-16 h-16 bg-gray-50 border border-brand-border rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Users size={28} className="text-brand-text-secondary opacity-30" />
            </div>
            <p className="font-bold text-[14px] text-brand-text-primary">No students enrolled</p>
            <p className="text-[12px] mt-1 opacity-70">Add students to start tracking progress.</p>
          </div>
        )}
      </div>

      {/* Add/Edit Student Modal */}
      <Modal isOpen={showModal} onClose={closeModals} title={editingStudent ? 'Edit Student' : 'Add Student'}>
        {!generatedCode ? (
          <>
            <div className="mb-8">
              <Input 
                label="Student Full Name" 
                placeholder="e.g. John Doe"
                value={newStudentName}
                onChange={e => setNewStudentName(e.target.value)}
                className="text-lg py-5"
              />
            </div>
            <Button onClick={handleSaveStudent} isLoading={adding} className="h-14 text-lg">
              {editingStudent ? 'Save Changes' : 'Confirm & Generate Code'}
            </Button>
          </>
        ) : (
          <div className="text-center py-4">
            <div className="w-20 h-20 bg-emerald-50 border border-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 text-brand-success shadow-sm">
              <CheckSquare size={36} className="stroke-[2.5]" />
            </div>
            <h3 className="text-2xl font-heading font-black text-brand-text-primary mb-2 tracking-tight">STUDENT ADDED!</h3>
            <p className="text-brand-text-secondary text-[15px] mb-8 leading-relaxed px-4">
              Student has been enrolled. Provide this unique code to the parents for access.
            </p>
            
            <div className="bg-gray-50 border border-brand-border rounded-[2rem] p-8 flex flex-col items-center justify-center mb-8 shadow-inner">
              <span className="text-4xl font-mono font-black text-brand-primary tracking-[0.25em] mb-6">
                {generatedCode}
              </span>
              <Button variant="outline" onClick={handleCopyCode} className="w-full h-12 bg-white" leftIcon={<Copy size={16}/>}>
                Copy Code
              </Button>
            </div>
            
            <Button onClick={closeModals} className="h-14">Close & Back to List</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function ContentTab({ classId, teacherId, className }: { classId: string, teacherId: string, className?: string }) {
  const { showToast } = useToast();
  const [courses, setCourses] = useState<any[]>([]);
  const [filterType, setFilterType] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('course');
  const [file, setFile] = useState<File | null>(null);
  const [adding, setAdding] = useState(false);
  
  // For Edit
  const [editingCourse, setEditingCourse] = useState<any>(null);

  const fetchCourses = useCallback(async () => {
    const { data } = await supabase.from('courses').select('*').eq('class_id', classId).order('created_at', { ascending: false });
    setCourses(data || []);
  }, [classId]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const filteredCourses = filterType === 'all' ? courses : courses.filter(c => c.type === filterType);

  const openEditModal = (course: any) => {
    setEditingCourse(course);
    setTitle(course.title);
    setDescription(course.description || '');
    setType(course.type || 'course');
    setFile(null);
    setShowModal(true);
  };

  const closeModals = () => {
    setShowModal(false);
    setTitle('');
    setDescription('');
    setType('course');
    setFile(null);
    setEditingCourse(null);
  };

  const handleSaveCourse = async () => {
    if (!title) return;
    setAdding(true);
    let fileUrl = editingCourse ? editingCourse.file_url : null;
    
    if (file) {
      const fileExt = file.name.split('.').pop();
      const randomId = crypto.randomUUID();
      const filePath = `${classId}/${randomId}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('class_content').upload(filePath, file);
      if (!uploadError) {
        const { data } = supabase.storage.from('class_content').getPublicUrl(filePath);
        fileUrl = data.publicUrl;
      }
    }

    if (editingCourse) {
      const { error } = await supabase.from('courses')
        .update({ title, description, type, file_url: fileUrl })
        .eq('id', editingCourse.id);
      if (!error) {
        fetchCourses();
        closeModals();
        showToast('Content updated!', 'success');
      } else {
        showToast(error.message, 'error');
      }
    } else {
      const { data, error } = await supabase.from('courses').insert([
        { class_id: classId, teacher_id: teacherId, title, description, type, file_url: fileUrl }
      ]).select().single();
      
      if (!error) {
        // Trigger notification for parents
        notificationService.notifyParentsOfClass(classId, {
          type: 'content',
          title: `New Content: ${title}`,
          description: `Teacher added new ${type} for ${className || 'your class'}.`,
          link: '/parent/classwork'
        });
        
        fetchCourses();
        closeModals();
        showToast('Content uploaded!', 'success');
      } else {
        showToast(error.message, 'error');
      }
    }
    setAdding(false);
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (window.confirm("Are you sure you want to delete this content?")) {
      const { error } = await supabase.from('courses').delete().eq('id', courseId);
      if (!error) {
        showToast('Content deleted', 'info');
        fetchCourses();
      } else {
        showToast(error.message, 'error');
      }
    }
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex items-center justify-between px-2">
        <h2 className="text-xl font-heading font-black text-brand-text-primary tracking-tight uppercase">COURSE CONTENT</h2>
        <button 
          onClick={() => { setEditingCourse(null); setTitle(''); setDescription(''); setType(filterType === 'all' ? 'course' : filterType); setFile(null); setShowModal(true); }}
          className="w-10 h-10 bg-brand-primary text-white rounded-xl flex items-center justify-center shadow-lg shadow-brand-primary/20 hover:scale-105 transition-transform"
        >
          <Plus size={22} className="stroke-[3]" />
        </button>
      </div>

      <div className="px-2 overflow-x-auto scrollbar-hide">
        <div className="flex gap-2 min-w-max pb-2">
          {['all', 'course', 'exercise', 'homework', 'test'].map(t => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={cn(
                "px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border",
                filterType === t 
                  ? "bg-brand-text-primary text-white border-brand-text-primary" 
                  : "bg-white border-brand-border text-brand-text-secondary hover:border-brand-primary/30"
              )}
            >
              {t === 'all' ? 'All Content' : t}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4 px-1">
        {filteredCourses.map(course => (
          <div key={course.id} className="flex flex-col gap-4 p-5 rounded-[2rem] bg-white border border-brand-border shadow-sm transition-all hover:shadow-[0_12px_24px_-4px_rgba(0,0,0,0.05)]">
            <div className="flex justify-between items-start">
              <div className="flex-1 min-w-0 pr-4">
                <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-black text-brand-primary uppercase tracking-widest bg-brand-primary/10 px-2.5 py-1 rounded-md border border-brand-primary/10">
                      {course.type}
                    </span>
                </div>
                <h3 className="text-[17px] font-bold text-brand-text-primary leading-tight tracking-tight uppercase">{course.title}</h3>
              </div>
              <div className="flex items-center space-x-1 shrink-0">
                {course.file_url && (
                  <a 
                    href={course.file_url} target="_blank" rel="noopener noreferrer"
                    className="w-9 h-9 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary hover:bg-brand-primary hover:text-white transition-all transform active:scale-95"
                    title="Download File"
                  >
                    <FileText size={16} />
                  </a>
                )}
                <button 
                  onClick={() => openEditModal(course)}
                  className="w-9 h-9 rounded-xl bg-gray-50 border border-brand-border flex items-center justify-center text-brand-text-secondary hover:text-brand-primary transition-all"
                >
                  <Edit2 size={16} />
                </button>
                <button 
                  onClick={() => handleDeleteCourse(course.id)}
                  className="w-9 h-9 rounded-xl bg-gray-50 border border-brand-border flex items-center justify-center text-brand-text-secondary hover:text-brand-danger transition-all"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            {course.description && (
              <p className="text-[14px] text-brand-text-secondary leading-relaxed bg-brand-bg/50 p-4 rounded-2xl border border-brand-border/60">{course.description}</p>
            )}
          </div>
        ))}
        {filteredCourses.length === 0 && (
          <div className="text-center py-16 bg-white rounded-3xl border border-brand-border border-dashed shadow-sm">
            <div className="w-16 h-16 bg-gray-50 border border-brand-border rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FileText size={28} className="text-brand-text-secondary opacity-30" />
            </div>
            <p className="font-bold text-[14px] text-brand-text-primary uppercase tracking-wider">No {filterType !== 'all' ? filterType : 'content'} found</p>
            <p className="text-[12px] mt-1 text-brand-text-secondary">Upload materials for your students.</p>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={closeModals} title={editingCourse ? 'Edit Content' : 'Add Content'}>
        <div className="space-y-5 mb-8">
          <Input 
            label="Title" 
            placeholder="e.g. Chapter 1: Introduction"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="text-lg py-5"
          />
          
          <div>
            <label className="block text-[13px] font-bold text-brand-text-primary uppercase tracking-widest mb-2 ml-1">Type</label>
            <div className="relative group">
              <select 
                value={type}
                onChange={e => setType(e.target.value)}
                className="w-full h-14 bg-white border border-brand-border rounded-xl px-4 text-brand-text-primary appearance-none outline-none focus:ring-4 focus:ring-brand-primary/10 transition-all font-medium text-[15px]"
              >
                <option value="course">Course Material</option>
                <option value="exercise">Exercise</option>
                <option value="homework">Homework</option>
                <option value="test">Test</option>
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-brand-text-secondary">
                  <Plus size={16} className="rotate-45" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-bold text-brand-text-primary uppercase tracking-widest mb-2 ml-1">Description</label>
            <textarea 
              className="w-full p-4 bg-white text-brand-text-primary border border-brand-border rounded-xl outline-none focus:ring-4 focus:ring-brand-primary/10 placeholder:text-brand-text-secondary/50 resize-none h-32 text-[15px] font-medium transition-all"
              placeholder="Provide a brief description of the content..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-[13px] font-bold text-brand-text-primary uppercase tracking-widest mb-2 ml-1">File Attachment (Optional)</label>
            <div className="border border-brand-border border-dashed rounded-xl p-6 bg-gray-50 flex flex-col items-center justify-center">
              <input 
                type="file" 
                id="file-upload"
                onChange={e => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-2 group">
                 <div className="w-10 h-10 rounded-full bg-white border border-brand-border flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                    <Plus size={20} className="text-brand-primary stroke-[3]" />
                 </div>
                 <span className="text-[13px] font-bold text-brand-text-primary tracking-tight">
                    {file ? file.name : "Tap to choose a file"}
                 </span>
                 <span className="text-[11px] text-brand-text-secondary uppercase tracking-widest font-black">
                    Max 10MB
                 </span>
              </label>
            </div>
            {editingCourse?.file_url && !file && (
              <p className="text-[11px] font-bold text-brand-primary/80 mt-2 uppercase tracking-wider text-center">Existing file will be kept if none selected</p>
            )}
          </div>
        </div>
        
        <Button onClick={handleSaveCourse} isLoading={adding} className="h-14 text-lg">
          {editingCourse ? 'Save Changes' : 'Upload Content Now'}
        </Button>
      </Modal>
    </div>
  );
}

function MarksTab({ classId }: { classId: string }) {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [marks, setMarks] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [filterMaterial, setFilterMaterial] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [mark, setMark] = useState('');
  const [maxMark, setMaxMark] = useState('20');
  const [material, setMaterial] = useState('Science');
  const [studentId, setStudentId] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingMark, setEditingMark] = useState<any>(null);

  const materialsList = ['Science', 'Arabic', 'French', 'Math', 'English', 'History', 'General'];

  const fetchData = useCallback(async () => {
    const [marksRes, studentsRes] = await Promise.all([
      supabase.from('marks').select('*, students(fullname)').eq('class_id', classId).order('created_at', { ascending: false }),
      supabase.from('students').select('*').eq('class_id', classId).order('fullname')
    ]);
    if (marksRes.data) setMarks(marksRes.data);
    if (studentsRes.data) {
      setStudents(studentsRes.data);
      if (studentsRes.data.length > 0 && !studentId) {
        setStudentId(studentsRes.data[0].id);
      }
    }
  }, [classId, studentId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredMarks = filterMaterial === 'all' 
    ? marks 
    : marks.filter(m => m.material_category === filterMaterial || (!m.material_category && filterMaterial === 'General'));

  const closeModals = () => {
    setShowModal(false);
    setEditingMark(null);
    setTitle('');
    setMark('');
    setMaxMark('20');
    setMaterial(filterMaterial === 'all' ? 'Science' : filterMaterial);
    if (students.length > 0) setStudentId(students[0].id);
  };

  const handleSaveMark = async () => {
    if (!title || !mark || !studentId) return;
    setAdding(true);

    const markData = {
      class_id: classId,
      student_id: studentId,
      teacher_id: profile?.id,
      title,
      mark: parseFloat(mark),
      max_mark: parseFloat(maxMark) || 20,
      material_category: material,
    };

    if (editingMark) {
      const { error } = await supabase.from('marks').update(markData).eq('id', editingMark.id);
      if (!error) {
        fetchData();
        closeModals();
        showToast('Mark updated!', 'success');
      } else {
        showToast(error.message, 'error');
      }
    } else {
      const { error } = await supabase.from('marks').insert([markData]);
      if (!error) {
        // Trigger notification for parents
        notificationService.notifyParentsOfStudent(studentId, {
          type: 'mark',
          title: `New Mark Added`,
          description: `Your child received ${mark}/${maxMark} in ${material}.`,
          link: `/parent/student/${studentId}`
        });
        
        fetchData();
        closeModals();
        showToast('Mark saved and parents notified!', 'success');
      } else {
        showToast(error.message, 'error');
      }
    }
    setAdding(false);
  };

  const handleDeleteMark = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this mark?")) {
      const { error } = await supabase.from('marks').delete().eq('id', id);
      if (!error) {
        showToast('Mark deleted', 'info');
        fetchData();
      } else {
        showToast(error.message, 'error');
      }
    }
  };

  const openEditModal = (m: any) => {
    setEditingMark(m);
    setTitle(m.title);
    setMark(m.mark.toString());
    setMaxMark(m.max_mark.toString());
    setMaterial(m.material_category || 'General');
    setStudentId(m.student_id);
    setShowModal(true);
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex items-center justify-between px-2">
        <h2 className="text-2xl font-bold text-brand-text-primary tracking-tight">Class Marks</h2>
        <button 
          onClick={() => { closeModals(); setShowModal(true); }}
          className="px-4 py-2 bg-brand-primary hover:bg-brand-secondary rounded-xl text-sm font-bold shadow-lg transition-colors text-white"
        >
          + Add Mark
        </button>
      </div>

      <div className="px-2 overflow-x-auto scrollbar-hide">
        <div className="flex gap-2 min-w-max pb-2">
          <button
            onClick={() => setFilterMaterial('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
              filterMaterial === 'all' ? 'bg-brand-primary text-brand-text-primary border-brand-primary border' : 'bg-brand-surface border border-brand-border/60 text-brand-text-secondary hover:bg-brand-primary/10'
            }`}
          >
            All Materials
          </button>
          {materialsList.map(mat => (
            <button
              key={mat}
              onClick={() => setFilterMaterial(mat)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                filterMaterial === mat ? 'bg-brand-primary text-brand-text-primary border-brand-primary border' : 'bg-brand-surface border border-brand-border/60 text-brand-text-secondary hover:bg-brand-primary/10'
              }`}
            >
              {mat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 px-1">
        {filteredMarks.map((m) => (
          <div key={m.id} className="flex flex-col gap-3 p-5 rounded-2xl bg-brand-surface border border-brand-border/60 backdrop-blur-xl transition-all hover:bg-brand-primary/10">
            <div className="flex justify-between items-start">
              <div className="pr-4">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-base font-bold text-brand-text-primary">{m.title}</h3>
                  <span className="text-[10px] uppercase tracking-widest font-bold bg-brand-surface text-brand-text-secondary px-2 py-0.5 rounded border border-brand-border/60">
                    {m.material_category || 'General'}
                  </span>
                </div>
                <p className="text-sm border border-brand-primary/20 bg-brand-primary/10 text-brand-primary px-3 py-1 rounded-full inline-block font-bold">
                  {m.mark} / {m.max_mark}
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <Avatar size="sm" alt={m.students?.fullname || 'Student'} />
                  <span className="text-sm font-medium text-brand-text-secondary">{m.students?.fullname || 'Unknown Student'}</span>
                </div>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <button 
                  onClick={() => openEditModal(m)}
                  className="w-10 h-10 rounded-full bg-brand-bg/20 flex items-center justify-center text-brand-text-secondary hover:text-brand-text-primary transition-colors"
                >
                  <Edit2 size={16} />
                </button>
                <button 
                  onClick={() => handleDeleteMark(m.id)}
                  className="w-10 h-10 rounded-full bg-brand-bg/20 flex items-center justify-center text-brand-text-secondary hover:text-red-500 hover:bg-red-500/20 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredMarks.length === 0 && (
          <div className="text-center py-12 text-brand-text-secondary bg-brand-surface rounded-2xl border border-brand-border/60 border-dashed">
            <CheckSquare size={48} className="mx-auto mb-4 opacity-50" />
            <p className="font-medium text-sm">No marks added for {filterMaterial !== 'all' ? filterMaterial : 'this class'} yet.</p>
            <p className="text-xs mt-2 opacity-75">Click 'Add Mark' to assign grades.</p>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={closeModals} title={editingMark ? 'Edit Mark' : 'Add Mark'}>
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-xs font-semibold text-brand-text-secondary mb-1">Student</label>
            <select 
              value={studentId}
              onChange={e => setStudentId(e.target.value)}
              className="w-full h-12 bg-brand-surface border border-brand-border/60 rounded-xl px-4 text-brand-text-primary appearance-none outline-none focus:border-brand-primary transition-all"
            >
              <option disabled value="">Select a student...</option>
              {students.map(s => (
                <option key={s.id} value={s.id} className="bg-brand-card">{s.fullname}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-text-secondary mb-1">Material Category</label>
            <select 
              value={material}
              onChange={e => setMaterial(e.target.value)}
              className="w-full h-12 bg-brand-surface border border-brand-border/60 rounded-xl px-4 text-brand-text-primary appearance-none outline-none focus:border-brand-primary transition-all"
            >
              {materialsList.map(mat => (
                <option key={mat} value={mat} className="bg-brand-card">{mat}</option>
              ))}
            </select>
          </div>
          
          <Input 
            label="Assessment Title" 
            placeholder="e.g. Midterm Exam"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />

          <div className="flex gap-4">
            <div className="flex-1">
              <Input 
                label="Student's Mark" 
                placeholder="e.g. 18"
                type="number"
                value={mark}
                onChange={e => setMark(e.target.value)}
              />
            </div>
            <div className="flex-1">
              <Input 
                label="Max Mark" 
                placeholder="e.g. 20"
                type="number"
                value={maxMark}
                onChange={e => setMaxMark(e.target.value)}
              />
            </div>
          </div>
        </div>
        
        <Button onClick={handleSaveMark} isLoading={adding}>
          {editingMark ? 'Save Changes' : 'Save Mark'}
        </Button>
      </Modal>
    </div>
  );
}

function AttendanceTab({ classId }: { classId: string }) {
  const { profile } = useAuth();
  const [attendance, setAttendance] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState('present');
  const [studentId, setStudentId] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingAttendance, setEditingAttendance] = useState<any>(null);

  const fetchData = useCallback(async () => {
    const [attendanceRes, studentsRes] = await Promise.all([
      supabase.from('attendance').select('*, students(fullname)').eq('class_id', classId).order('date', { ascending: false }),
      supabase.from('students').select('*').eq('class_id', classId).order('fullname')
    ]);
    if (attendanceRes.data) setAttendance(attendanceRes.data);
    if (studentsRes.data) {
      setStudents(studentsRes.data);
      if (studentsRes.data.length > 0 && !studentId) {
        setStudentId(studentsRes.data[0].id);
      }
    }
  }, [classId, studentId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const closeModals = () => {
    setShowModal(false);
    setEditingAttendance(null);
    setDate(new Date().toISOString().split('T')[0]);
    setStatus('present');
    if (students.length > 0) setStudentId(students[0].id);
  };

  const handleSaveAttendance = async () => {
    if (!date || !status || !studentId) return;
    setAdding(true);

    const attendanceData = {
      class_id: classId,
      student_id: studentId,
      teacher_id: profile?.id,
      date,
      status,
    };

    if (editingAttendance) {
      const { error } = await supabase.from('attendance').update(attendanceData).eq('id', editingAttendance.id);
      if (!error) {
        fetchData();
        closeModals();
      }
    } else {
      const { error } = await supabase.from('attendance').insert([attendanceData]);
      if (!error) {
        // Trigger notification for parents if absent or late
        if (status === 'absent' || status === 'late') {
          notificationService.notifyParentsOfStudent(studentId, {
            type: 'attendance',
            title: `Attendance Alert`,
            description: `Your child was marked as ${status} on ${new Date(date).toLocaleDateString()}.`,
            link: `/parent/student/${studentId}`
          });
        }
        
        fetchData();
        closeModals();
      }
    }
    setAdding(false);
  };

  const handleDeleteAttendance = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this record?")) {
      await supabase.from('attendance').delete().eq('id', id);
      fetchData();
    }
  };

  const openEditModal = (a: any) => {
    setEditingAttendance(a);
    setDate(a.date);
    setStatus(a.status);
    setStudentId(a.student_id);
    setShowModal(true);
  };

  const getStatusColor = (s: string) => {
    switch(s) {
      case 'present': return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500';
      case 'absent': return 'bg-red-500/10 border-red-500/20 text-red-500';
      case 'late': return 'bg-amber-500/10 border-amber-500/20 text-amber-500';
      default: return 'bg-brand-primary/10 border-brand-border/60 text-brand-text-primary';
    }
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex items-center justify-between px-2">
        <h2 className="text-2xl font-bold text-brand-text-primary tracking-tight">Class Attendance</h2>
        <button 
          onClick={() => { closeModals(); setShowModal(true); }}
          className="px-4 py-2 bg-brand-primary hover:bg-brand-secondary rounded-xl text-sm font-bold shadow-lg transition-colors text-white"
        >
          + Add Record
        </button>
      </div>

      <div className="space-y-6 px-1">
        {Array.from(new Set(attendance.map(a => a.date))).map(dateStr => {
          const records = attendance.filter(a => a.date === dateStr);
          return (
            <div key={dateStr as string} className="space-y-3">
              <div className="flex items-center gap-4">
                <div className="h-px bg-brand-primary/10 flex-1"></div>
                <h3 className="text-xs font-bold text-brand-text-secondary uppercase tracking-widest px-2">{new Date(dateStr as string).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</h3>
                <div className="h-px bg-brand-primary/10 flex-1"></div>
              </div>
              {records.map((a) => (
                <div key={a.id} className="flex flex-col gap-3 p-4 rounded-2xl bg-brand-surface border border-brand-border/60 backdrop-blur-xl transition-all hover:bg-brand-primary/10">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <Avatar size="sm" alt={a.students?.fullname || 'Student'} />
                      <h3 className="text-base font-bold text-brand-text-primary">{a.students?.fullname || 'Unknown Student'}</h3>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-full border ${getStatusColor(a.status)}`}>
                        {a.status}
                      </span>
                      <div className="flex items-center space-x-1 shrink-0 ml-2">
                        <button 
                          onClick={() => openEditModal(a)}
                          className="w-8 h-8 rounded-full bg-brand-bg/20 flex items-center justify-center text-brand-text-secondary hover:text-brand-text-primary transition-colors"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => handleDeleteAttendance(a.id)}
                          className="w-8 h-8 rounded-full bg-brand-bg/20 flex items-center justify-center text-brand-text-secondary hover:text-red-500 hover:bg-red-500/20 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          );
        })}

        {attendance.length === 0 && (
          <div className="text-center py-12 text-brand-text-secondary bg-brand-surface rounded-2xl border border-brand-border/60 border-dashed">
            <Calendar size={48} className="mx-auto mb-4 opacity-50" />
            <p className="font-medium text-sm">No attendance recorded.</p>
            <p className="text-xs mt-2 opacity-75">Click 'Add Record' to track attendance.</p>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={closeModals} title={editingAttendance ? 'Edit Attendance' : 'Record Attendance'}>
        <div className="space-y-6 mb-8">
          <div>
            <label className="block text-xs font-semibold text-brand-text-secondary mb-1">Student</label>
            <select 
              value={studentId}
              onChange={e => setStudentId(e.target.value)}
              className="w-full h-12 bg-brand-surface border border-brand-border/60 rounded-xl px-4 text-brand-text-primary appearance-none outline-none focus:border-brand-primary transition-all"
            >
              <option disabled value="">Select a student...</option>
              {students.map(s => (
                <option key={s.id} value={s.id} className="bg-brand-card">{s.fullname}</option>
              ))}
            </select>
          </div>
          
          <Input 
            label="Date" 
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
          />

          <div>
            <label className="block text-xs font-semibold text-brand-text-secondary mb-3">Status</label>
            <div className="flex gap-2">
              {(['present', 'absent', 'late'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  className={`flex-1 py-3 rounded-xl text-sm font-bold capitalize transition-all border ${
                    status === s 
                      ? s === 'present' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500' 
                      : s === 'absent' ? 'bg-red-500/20 border-red-500 text-red-500' 
                      : 'bg-amber-500/20 border-amber-500 text-amber-500'
                      : 'bg-brand-surface border-brand-border/60 text-brand-text-secondary hover:bg-brand-primary/10'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        <Button onClick={handleSaveAttendance} isLoading={adding}>
          {editingAttendance ? 'Save Changes' : 'Save Record'}
        </Button>
      </Modal>
    </div>
  );
}
