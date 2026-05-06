-- Schools
create table if not exists public.schools (
  id uuid default gen_random_uuid() primary key,
  name text unique not null,
  address text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Seed some schools
insert into public.schools (name) values 
  ('Green Horizon Academy'), 
  ('Future Leaders School'), 
  ('St. Mary High'), 
  ('Tech Valley Institute')
on conflict (name) do nothing;

-- Profiles
create table if not exists public.profiles (
  id uuid references auth.users not null primary key,
  fullname text,
  email text,
  role text check (role in ('teacher', 'parent', 'inspector')),
  school_name text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Classes
create table public.classes (
  id uuid default gen_random_uuid() primary key,
  teacher_id uuid references public.profiles(id) not null,
  class_name text not null,
  level text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Students
create table public.students (
  id uuid default gen_random_uuid() primary key,
  class_id uuid references public.classes(id) on delete cascade not null,
  teacher_id uuid references public.profiles(id) not null,
  fullname text not null,
  student_code text unique not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Parent Profiles
create table public.parent_profiles (
  id uuid default gen_random_uuid() primary key,
  fullname text not null,
  student_code text references public.students(student_code) on delete cascade not null,
  student_id uuid references public.students(id) on delete cascade not null,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Courses
create table public.courses (
  id uuid default gen_random_uuid() primary key,
  class_id uuid references public.classes(id) on delete cascade not null,
  teacher_id uuid references public.profiles(id) not null,
  title text not null,
  description text,
  type text check (type in ('course', 'test', 'exercise', 'homework')),
  file_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Marks
create table public.marks (
  id uuid default gen_random_uuid() primary key,
  student_id uuid references public.students(id) on delete cascade not null,
  teacher_id uuid references public.profiles(id) not null,
  subject text not null,
  mark numeric not null,
  max_mark numeric not null,
  comment text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Attendance
create table public.attendance (
  id uuid default gen_random_uuid() primary key,
  student_id uuid references public.students(id) on delete cascade not null,
  teacher_id uuid references public.profiles(id) not null,
  date date not null,
  status text check (status in ('present', 'absent', 'late')),
  note text
);

-- Messages
-- Note: If table already exists with text columns, you may need to cast them:
-- ALTER TABLE public.messages ALTER COLUMN sender_id TYPE uuid USING sender_id::uuid;
-- ALTER TABLE public.messages ALTER COLUMN receiver_id TYPE uuid USING receiver_id::uuid;

create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  sender_id uuid references public.profiles(id) not null,
  sender_role text not null,
  receiver_id uuid references public.profiles(id) not null,
  receiver_role text not null,
  content text not null,
  category text default 'General',
  room_id text not null,
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for messages
alter table public.messages enable row level security;

-- Policies for messages (Dropped first to ensure fresh creation)
drop policy if exists "Users can view messages they sent or received" on public.messages;
drop policy if exists "Users can insert messages they send" on public.messages;
drop policy if exists "Users can update is_read status of messages they received" on public.messages;

create policy "Users can view messages they sent or received"
  on public.messages for select
  using ( auth.uid() = sender_id or auth.uid() = receiver_id );

create policy "Users can insert messages they send"
  on public.messages for insert
  with check ( auth.uid() = sender_id );

create policy "Users can update is_read status of messages they received"
  on public.messages for update
  using ( auth.uid() = receiver_id )
  with check ( auth.uid() = receiver_id );

-- Enable Realtime for messages
alter publication supabase_realtime add table messages;

-- Inspector Reports
create table public.inspector_reports (
  id uuid default gen_random_uuid() primary key,
  inspector_id uuid references public.profiles(id) not null,
  teacher_id uuid references public.profiles(id) not null,
  school_name text not null,
  report_type text check (report_type in ('report', 'mark', 'opinion', 'rule')),
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for inspector reports
alter table public.inspector_reports enable row level security;

create policy "Inspectors can insert reports"
  on public.inspector_reports for insert
  with check ( auth.uid() = inspector_id );

create policy "Inspectors can view their own reports"
  on public.inspector_reports for select
  using ( auth.uid() = inspector_id );

create policy "Teachers can view reports about them"
  on public.inspector_reports for select
  using ( auth.uid() = teacher_id );

-- Notifications
create table public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) not null,
  type text not null,
  title text not null,
  description text,
  link text,
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for notifications
alter table public.notifications enable row level security;

create policy "Users can view their own notifications"
  on public.notifications for select
  using ( auth.uid() = user_id );

create policy "Users can update their own notifications"
  on public.notifications for update
  using ( auth.uid() = user_id );

create policy "Service can insert notifications"
  on public.notifications for insert
  with check (true);

-- Enable Realtime for notifications
begin;
  -- Remove if already exists to avoid errors
  alter publication supabase_realtime fetch table notifications;
exception
  when others then
    alter publication supabase_realtime add table notifications;
end;

-- Parent Student Links
create table public.parent_student_links (
  id uuid default gen_random_uuid() primary key,
  parent_id uuid references public.profiles(id) not null,
  student_id uuid references public.students(id) on delete cascade not null,
  student_code text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- -- STORAGE BUCKETS SETUP -- --

-- Insert Storage Buckets
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) ON CONFLICT (id) DO NOTHING;
insert into storage.buckets (id, name, public) values ('class_content', 'class_content', true) ON CONFLICT (id) DO NOTHING;

-- Enable RLS for profiles
alter table public.profiles enable row level security;

create policy "Authenticated users can view profiles" on public.profiles for select using (auth.role() = 'authenticated');

create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id);

-- Allow Public Access to Storage Buckets for Avatars and Class Content
create policy "Allow all operations for avatars" on storage.objects for all using ( bucket_id = 'avatars' ) with check ( bucket_id = 'avatars' );
create policy "Allow all operations for class_content" on storage.objects for all using ( bucket_id = 'class_content' ) with check ( bucket_id = 'class_content' );

