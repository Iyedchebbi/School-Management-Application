import { cn } from '@/lib/utils';
import { motion, HTMLMotionProps } from 'framer-motion';

interface GradientCardProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  className?: string;
  gradient?: string;
}

export function GradientCard({ children, className, gradient, ...props }: GradientCardProps) {
  return (
    <motion.div
      className={cn(
        "relative rounded-2xl overflow-hidden group transition-all duration-300",
        className
      )}
      whileTap={{ scale: 0.98 }}
      {...props}
    >
      <div className={cn(
        "absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity duration-500 bg-gradient-to-br",
        gradient || "from-brand-primary to-brand-secondary"
      )} />
      <div className="relative h-full w-full bg-white rounded-2xl p-5 border border-brand-border/60 transition-all shadow-[0_1px_3px_rgba(0,0,0,0.02)] group-hover:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.08)] group-hover:border-brand-primary/20">
        {children}
      </div>
    </motion.div>
  );
}
