import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const { data: d2, error: e2 } = await supabase
      .from('parent_student_links')
      .select(`
        *,
        students (
          *,
          teacher_profile:profiles!students_teacher_id_fkey (*),
          classes (
            *,
            teacher_profile:profiles!classes_teacher_id_fkey (*)
          )
        )
      `)
      .limit(1);

    return NextResponse.json({ test2: { data: d2, error: e2 } });
  } catch (e: any) {
    return NextResponse.json({ test2: { data: null, error: e.message } });
  }
}
