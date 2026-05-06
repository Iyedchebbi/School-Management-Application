import { supabase } from './supabase';

export async function generateUniqueStudentCode(): Promise<string> {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  let isUnique = false;

  while (!isUnique) {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    const { data } = await supabase
      .from('students')
      .select('id')
      .eq('student_code', code)
      .single();

    if (!data) {
      isUnique = true;
    }
  }

  return code;
}
