'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MobileLayout } from '@/components/MobileLayout';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Mail, Lock, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { motion } from 'framer-motion';
import { useToast } from '@/components/Toast';

export default function ParentSignInScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      showToast(error.message, 'error');
      setLoading(false);
    } else {
      showToast('Welcome back!', 'success');
      router.push('/parent');
    }
  };

  return (
    <MobileLayout showBackButton>
      <div className="flex-1 flex flex-col p-8">
        <div className="pt-12 pb-10">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: 40 }}
            className="h-1 bg-brand-primary rounded-full mb-6"
          />
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-heading font-black tracking-tight text-brand-text-primary mb-2"
          >
            Welcome Back
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-brand-text-secondary font-medium"
          >
            Sign in to your parent account
          </motion.p>
        </div>

        <motion.form 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          onSubmit={handleSignIn} 
          className="space-y-4 flex-1"
        >
          {error && (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-4 rounded-2xl bg-brand-danger/5 border border-brand-danger/20 flex items-center gap-3 text-brand-danger mb-4"
            >
              <AlertCircle size={18} className="shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </motion.div>
          )}

          <Input
            icon={<Mail size={20} />}
            placeholder="Email Address"
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            icon={<Lock size={20} />}
            placeholder="Password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          
          <div className="flex justify-end pt-2 pb-6">
            <button type="button" className="text-sm text-brand-primary font-bold tracking-tight hover:opacity-80 transition-opacity">
              Forgot password?
            </button>
          </div>

          <Button type="submit" isLoading={loading} variant="primary">
            Sign In
          </Button>

          <div className="text-center pt-8">
            <p className="text-brand-text-secondary text-sm font-medium">
              Don&apos;t have an account?{' '}
              <Link href="/auth/parent/sign-up" className="text-brand-primary font-bold hover:opacity-80 transition-opacity">
                Sign Up
              </Link>
            </p>
          </div>
        </motion.form>
      </div>
    </MobileLayout>
  );
}
