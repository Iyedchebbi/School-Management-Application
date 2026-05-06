'use client';

import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Send, User, ChevronLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { Avatar } from './Avatar';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  sender_id: string;
  content: string;
  category?: string;
  created_at: string;
  is_read: boolean;
}

const CATEGORIES = ['General', 'Urgent', 'Question', 'Feedback', 'Incident', 'Report'];

interface ChatRoomProps {
  roomId: string;
  otherUser: {
    id: string;
    fullname: string;
    avatar_url?: string;
    role: string;
  };
  onBack?: () => void;
}

export function ChatRoom({ roomId, otherUser, onBack }: ChatRoomProps) {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('General');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (!roomId) return;

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true });

      if (!error && data) {
        setMessages(data);
      }
      setLoading(false);
      scrollToBottom();
    };

    fetchMessages();

    // Mark messages as read
    const markAsRead = async () => {
      if (!profile || !roomId) return;
      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('room_id', roomId)
        .eq('receiver_id', profile.id)
        .eq('is_read', false);
    };

    markAsRead();

    // Subscribe to new messages
    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const newMessage = payload.new as Message;
          setMessages((prev) => [...prev, newMessage]);
          setTimeout(scrollToBottom, 100);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, profile]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !profile) return;

    const messageContent = newMessage;
    const messageCategory = selectedCategory;
    setNewMessage('');

    const { error } = await supabase.from('messages').insert({
      room_id: roomId,
      sender_id: profile.id,
      sender_role: profile.role,
      content: messageContent,
      category: messageCategory,
      receiver_id: otherUser.id,
      receiver_role: otherUser.role,
    });

    if (error) {
      console.error('Error sending message:', error);
      // Optional: show error to user
    }
  };

  return (
    <div className="flex flex-col h-full bg-brand-background overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-brand-surface bg-white/80 backdrop-blur-md flex items-center gap-3 shrink-0">
        {onBack && (
          <button onClick={onBack} className="p-1 -ml-1 text-brand-text-secondary hover:text-brand-text-primary transition-colors">
            <ChevronLeft size={24} />
          </button>
        )}
        <Avatar src={otherUser.avatar_url} size="md" />
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-brand-text-primary truncate">{otherUser.fullname}</h3>
          <p className="text-xs text-brand-text-secondary capitalize">{otherUser.role}</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full gap-4 text-brand-text-secondary opacity-50">
            <div className="w-8 h-8 border-2 border-brand-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm">Loading chat...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-brand-text-secondary opacity-60">
            <div className="w-12 h-12 bg-brand-surface rounded-full flex items-center justify-center mb-3">
              <Send size={24} className="rotate-45 -translate-y-0.5 -translate-x-0.5" />
            </div>
            <p className="text-sm font-medium">No messages yet</p>
            <p className="text-xs">Send a message to start the conversation</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_id === profile?.id;
            return (
              <div
                key={msg.id}
                className={cn(
                  "flex flex-col max-w-[85%]",
                  isMe ? "ml-auto items-end" : "mr-auto items-start"
                )}
              >
                <div
                  className={cn(
                    "px-4 py-2.5 rounded-2xl text-sm shadow-sm transition-all",
                    isMe 
                      ? "bg-brand-primary text-white rounded-tr-none" 
                      : "bg-white text-brand-text-primary rounded-tl-none border border-brand-surface"
                  )}
                >
                  {msg.category && msg.category !== 'General' && (
                    <span className={cn(
                      "inline-block px-1.5 py-0.5 rounded text-[10px] uppercase font-bold mb-1",
                      isMe ? "bg-white/20 text-white" : "bg-brand-surface text-brand-primary"
                    )}>
                      {msg.category}
                    </span>
                  )}
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
                <span className="text-[10px] text-brand-text-secondary mt-1 px-1 opacity-70">
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-brand-surface shrink-0">
        <div className="flex gap-2 overflow-x-auto pb-3 mb-1 no-scrollbar">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all border",
                selectedCategory === cat 
                  ? "bg-brand-primary border-brand-primary text-white" 
                  : "bg-brand-surface border-transparent text-brand-text-secondary hover:border-brand-primary/30"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 bg-brand-background border border-brand-surface rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-brand-text-primary"
          />
          <Button 
            type="submit" 
            disabled={!newMessage.trim()}
            className="w-10 h-10 rounded-full p-0 flex items-center justify-center bg-brand-primary shrink-0"
          >
            <Send size={18} className="translate-x-0.5 -translate-y-0.5" />
          </Button>
        </div>
      </form>
    </div>
  );
}
