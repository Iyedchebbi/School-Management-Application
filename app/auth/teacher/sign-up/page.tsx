'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MobileLayout } from '@/components/MobileLayout';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { User, Mail, School, Lock, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { motion } from 'framer-motion';
import { useToast } from '@/components/Toast';

export default function TeacherSignUpScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    fullname: '',
    email: '',
    schoolName: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullname || !formData.email || !formData.schoolName || !formData.password || !formData.confirmPassword) {
      setError('Please fill in all fields');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');

    // Sign up with metadata for the DB trigger
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: formData.email,
      password: formData.password,
      options: {
        data: {
          fullname: formData.fullname,
          role: 'teacher',
          school_name: formData.schoolName
        }
      }
    });

    if (authError) {
      setError(authError.message);
      showToast(authError.message, 'error');
      setLoading(false);
      return;
    }

    if (authData.user) {
      showToast('Account created successfully!', 'success');
      // The profile is created via DB trigger, so we can redirect immediately
      // We give the trigger a tiny bit of time or just rely on the redirect behavior
      router.replace('/teacher');
    }
  };

  return (
    <MobileLayout showBackButton>
      <div className="flex-1 flex flex-col p-6 overflow-y-auto">
        <div className="pt-4 pb-8">
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-heading font-bold text-brand-text-primary mb-2"
          >
            Create Account
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-brand-text-secondary"
          >
            Join WeSchool as a Teacher
          </motion.p>
        </div>

        <motion.form 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          onSubmit={handleSignUp} 
          className="space-y-4"
        >
          {error && (
            <div className="p-4 rounded-xl bg-brand-danger/10 border border-brand-danger/20 flex items-center gap-3 text-brand-danger mb-4">
              <AlertCircle size={20} className="shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <Input
            name="fullname"
            icon={<User size={20} />}
            placeholder="Full Name"
            value={formData.fullname}
            onChange={handleChange}
          />
          <Input
            name="email"
            icon={<Mail size={20} />}
            placeholder="Email Address"
            type="email"
            value={formData.email}
            onChange={handleChange}
          />
          <Input
            name="schoolName"
            icon={<School size={20} />}
            placeholder="School Name"
            value={formData.schoolName}
            onChange={handleChange}
          />
          <Input
            name="password"
            icon={<Lock size={20} />}
            placeholder="Password"
            type="password"
            value={formData.password}
            onChange={handleChange}
          />
          <Input
            name="confirmPassword"
            icon={<Lock size={20} />}
            placeholder="Confirm Password"
            type="password"
            value={formData.confirmPassword}
            onChange={handleChange}
          />
          
          <div className="pt-4">
            <Button type="submit" isLoading={loading}>
              Sign Up
            </Button>
          </div>

          <div className="text-center pt-4 pb-8">
            <p className="text-brand-text-secondary text-sm">
              Already have an account?{' '}
              <Link href="/auth/teacher/sign-in" className="text-brand-primary font-medium hover:underline">
                Sign In
              </Link>
            </p>
          </div>
        </motion.form>
      </div>
    </MobileLayout>
  );
}
