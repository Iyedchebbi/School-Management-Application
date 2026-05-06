export async function GET() {
  const { createClient } = require('@supabase/supabase-js');
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  
  const { data, error } = await supabase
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
    .limit(10);
    
  return new Response(JSON.stringify({ data, error }, null, 2), {
    headers: { 'Content-Type': 'application/json' }
  });
}
