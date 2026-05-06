'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { MobileLayout } from '@/components/MobileLayout';
import { ChevronRight } from 'lucide-react';

const SLIDES = [
  {
    id: 1,
    title: "Welcome to WeSchool",
    subtitle: "The all-in-one platform connecting teachers, parents and inspectors for a smarter school experience.",
    image: "https://images.unsplash.com/photo-1577896851231-70ef18881754?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: 2,
    title: "Manage Your Classroom",
    subtitle: "Add classes, students, upload lessons, tests and track attendance and marks — all in one place.",
    image: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: 3,
    title: "Stay Connected",
    subtitle: "Real-time chat, instant updates and full visibility for every member of your school community.",
    image: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=1000&auto=format&fit=crop"
  }
];

export default function OnboardingScreen() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const router = useRouter();

  const handleNext = () => {
    if (currentSlide === SLIDES.length - 1) {
      router.push('/role');
    } else {
      setCurrentSlide(prev => prev + 1);
    }
  };

  const slide = SLIDES[currentSlide];

  return (
    <MobileLayout noPaddingBottom>
      <div className="flex-1 flex flex-col relative overflow-hidden bg-brand-bg">
        {/* Background Image transition */}
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute inset-0 z-0 h-[65%]"
          >
            <Image
              src={slide.image}
              alt={slide.title}
              fill
              className="object-cover"
              referrerPolicy="no-referrer"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-bg via-transparent to-black/30" />
          </motion.div>
        </AnimatePresence>

        {/* Skip button tops right */}
        {currentSlide < SLIDES.length - 1 && (
          <button 
            onClick={() => router.push('/role')}
            className="absolute top-6 right-6 z-20 text-white hover:text-white/80 font-medium text-[13px] px-4 py-2 bg-black/20 rounded-full backdrop-blur-md transition-colors"
          >
            Skip
          </button>
        )}

        {/* Content Box */}
        <div className="absolute bottom-0 inset-x-0 z-10 flex flex-col items-center px-6 pb-12 pt-16 bg-brand-bg rounded-t-[2.5rem]">
          <div className="w-12 h-1.5 bg-brand-border rounded-full mb-8" />
          
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.4 }}
              className="mb-8 text-center px-2"
            >
              <h2 className="text-[28px] font-heading font-bold mb-4 text-brand-text-primary tracking-tight leading-tight">{slide.title}</h2>
              <p className="text-brand-text-secondary text-[15px] leading-relaxed max-w-sm mx-auto">
                {slide.subtitle}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Centered Dots */}
          <div className="flex items-center justify-center gap-2 mb-10">
            {SLIDES.map((_, idx) => (
              <motion.div
                key={idx}
                animate={{
                  width: idx === currentSlide ? 24 : 8,
                  backgroundColor: idx === currentSlide ? 'var(--color-brand-primary)' : 'var(--color-brand-border)',
                }}
                transition={{ duration: 0.3 }}
                className="h-2 rounded-full"
              />
            ))}
          </div>

          <motion.button 
            whileHover={{ scale: 1.02 }} 
            whileTap={{ scale: 0.98 }}
            onClick={handleNext}
            className="flex items-center justify-center w-[80px] h-[80px] bg-brand-text-primary rounded-full shadow-[0_8px_24px_rgba(17,24,39,0.2)] group"
          >
            <ChevronRight className="w-8 h-8 text-white transition-transform group-hover:translate-x-1" />
          </motion.button>
          
          {currentSlide === SLIDES.length - 1 && (
             <motion.p
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               className="mt-4 text-[13px] font-semibold text-brand-text-primary tracking-wide uppercase"
             >
               Get Started
             </motion.p>
          )}
        </div>
      </div>
    </MobileLayout>
  );
}
