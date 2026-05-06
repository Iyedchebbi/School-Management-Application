'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Avatar } from '@/components/Avatar';
import { User, Mail, School, LogOut, Camera } from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function InspectorProfileScreen() {
  const { profile, signOut, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [fullname, setFullname] = useState(profile?.fullname || '');
  const [school, setSchool] = useState(profile?.school_name || '');
  const [loading, setLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ fullname, school_name: school })
        .eq('id', profile?.id);
      
      if (error) throw error;
      
      await refreshProfile();
      showToast('Profile updated successfully!', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile?.id) return;
    setUploadingAvatar(true);
    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${profile.id}-${Math.random()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file);
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
      
      const { error: updateError } = await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', profile.id);
      if (updateError) throw updateError;
      
      await refreshProfile();
      showToast('Avatar updated!', 'success');
    } catch(err: any) {
      showToast('Failed to upload image.', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <div className="p-6 pb-24">
      <h1 className="text-2xl font-heading font-bold text-brand-text-primary mb-6 pt-4">Profile Settings</h1>
      
      <div className="bg-brand-card/50 border border-brand-border/60 rounded-2xl p-6 shadow-lg mb-6 flex flex-col items-center relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/10 to-brand-secondary/5 opacity-50"></div>
        
        <div className="relative mb-4">
          <label className={`cursor-pointer group relative block rounded-full overflow-hidden p-1 bg-gradient-to-tr from-brand-primary to-brand-secondary ${uploadingAvatar ? 'opacity-70 animate-pulse' : ''}`}>
            <Avatar src={profile?.avatar_url} size="xl" className="border-4 border-brand-card" />
            <div className="absolute inset-0 bg-brand-bg/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera size={24} className="text-brand-text-primary mb-1" />
              <span className="text-[10px] font-bold text-brand-text-primary uppercase tracking-wider">Change</span>
            </div>
            <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} disabled={uploadingAvatar} />
          </label>
        </div>

        <h2 className="text-xl font-heading font-semibold text-brand-text-primary relative">{profile?.fullname}</h2>
        <p className="text-brand-text-secondary text-sm relative">{profile?.email}</p>
        <div className="mt-2 text-xs font-medium bg-cyan-500/10 text-cyan-500 px-3 py-1 rounded-full border border-cyan-500/20 relative">
          Inspector Account
        </div>
      </div>

      <div className="bg-brand-card/30 border border-brand-border/60 rounded-2xl p-6 shadow-md mb-6 space-y-4">
        <h3 className="text-xs font-semibold text-brand-text-secondary uppercase tracking-wider mb-4">Personal Information</h3>
        <Input 
          label="Full Name" 
          icon={<User size={18} />} 
          value={fullname} 
          onChange={e => setFullname(e.target.value)} 
        />
        <Input 
          label="School / District Name" 
          icon={<School size={18} />} 
          value={school} 
          onChange={e => setSchool(e.target.value)} 
        />
        <Input 
          label="Email Address" 
          icon={<Mail size={18} />} 
          value={profile?.email || ''} 
          disabled 
          className="opacity-50 cursor-not-allowed" 
        />
      </div>

      <div className="space-y-4 pb-8">
        <Button onClick={handleSave} isLoading={loading}>
          Save Changes
        </Button>
        <Button variant="danger" leftIcon={<LogOut size={18} />} onClick={signOut}>
          Logout
        </Button>
      </div>
    </div>
  );
}

