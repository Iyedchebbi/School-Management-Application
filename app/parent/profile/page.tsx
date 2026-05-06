'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { LogOut, Camera, User, Mail } from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function ParentProfileScreen() {
  const { profile, signOut, refreshProfile } = useAuth();
  const { showToast } = useToast();
  
  const [fullname, setFullname] = useState(profile?.fullname || '');
  const [loading, setLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ fullname })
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
      <h1 className="text-2xl font-heading font-bold text-brand-text-primary mb-8 pt-4">Profile</h1>
      
      <div className="flex flex-col items-center mb-10">
        <div className="relative mb-4 group cursor-pointer">
          <label className={`relative block rounded-full overflow-hidden p-1 bg-gradient-to-tr from-brand-primary/40 to-brand-secondary/40 ${uploadingAvatar ? 'animate-pulse opacity-70' : ''}`}>
            <Avatar src={profile?.avatar_url} size="xl" />
            <div className="absolute inset-0 bg-brand-bg/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera size={24} className="text-brand-text-primary mb-1" />
              <span className="text-[10px] font-bold text-brand-text-primary uppercase tracking-wider">Change</span>
            </div>
            <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} disabled={uploadingAvatar} />
          </label>
        </div>
        <h2 className="text-xl font-heading font-semibold text-brand-text-primary">{profile?.fullname}</h2>
        <p className="text-brand-text-secondary">Parent Account</p>
      </div>

      <div className="bg-brand-card rounded-2xl p-6 border border-brand-border/60 mb-8 space-y-4">
        <h3 className="text-xs font-semibold text-brand-text-secondary uppercase tracking-wider mb-2">Account Details</h3>
        <Input 
          label="Full Name" 
          icon={<User size={18} />} 
          value={fullname} 
          onChange={e => setFullname(e.target.value)} 
        />
        <Input 
          label="Email Address" 
          icon={<Mail size={18} />} 
          value={profile?.email || ''} 
          disabled 
          className="opacity-50" 
        />
      </div>

      <div className="space-y-4">
        <Button onClick={handleSave} isLoading={loading}>
          Save Profile
        </Button>
        <Button variant="danger" leftIcon={<LogOut size={18} />} onClick={signOut}>
          Logout 
        </Button>
      </div>
    </div>
  );
}
