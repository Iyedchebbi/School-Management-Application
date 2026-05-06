import { supabase } from './supabase';

export type NotificationType = 'message' | 'mark' | 'attendance' | 'content' | 'student_join' | 'report';

interface CreateNotificationParams {
  userId: string;
  type: NotificationType;
  title: string;
  description?: string;
  link?: string;
}

export const notificationService = {
  async trigger(params: CreateNotificationParams) {
    try {
      const { error } = await supabase.from('notifications').insert({
        user_id: params.userId,
        type: params.type,
        title: params.title,
        description: params.description,
        link: params.link,
      });

      if (error) console.error('Error triggering notification:', error);
    } catch (err) {
      console.error('Notification service error:', err);
    }
  },

  async notifyParentsOfStudent(studentId: string, params: Omit<CreateNotificationParams, 'userId'>) {
    try {
      // Find all parents linked to this student
      const { data: links } = await supabase
        .from('parent_student_links')
        .select('parent_id')
        .eq('student_id', studentId);

      if (links && links.length > 0) {
        const notifications = links.map(link => ({
          user_id: link.parent_id,
          type: params.type,
          title: params.title,
          description: params.description,
          link: params.link,
        }));

        await supabase.from('notifications').insert(notifications);
      }
    } catch (err) {
      console.error('Error notifying parents:', err);
    }
  },

  async notifyParentsOfClass(classId: string, params: Omit<CreateNotificationParams, 'userId'>) {
    try {
      // Find all students in this class
      const { data: students } = await supabase
        .from('students')
        .select('id')
        .eq('class_id', classId);

      if (students && students.length > 0) {
        const studentIds = students.map(s => s.id);
        
        // Find all parents linked to these students
        const { data: links } = await supabase
          .from('parent_student_links')
          .select('parent_id')
          .in('student_id', studentIds);

        if (links && links.length > 0) {
          // Unique parent IDs
          const parentIds = Array.from(new Set(links.map(l => l.parent_id)));
          
          const notifications = parentIds.map(pid => ({
            user_id: pid,
            type: params.type,
            title: params.title,
            description: params.description,
            link: params.link,
          }));

          await supabase.from('notifications').insert(notifications);
        }
      }
    } catch (err) {
      console.error('Error notifying parents of class:', err);
    }
  },

  async markAsRead(notificationId: string) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', notificationId);
  },

  async markAllAsRead(userId: string) {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false);
  }
};
