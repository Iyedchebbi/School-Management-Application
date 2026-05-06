import { motion } from 'framer-motion';

export function LoadingSpinner({ fullScreen = false }: { fullScreen?: boolean }) {
  const content = (
    <div className="flex flex-col items-center justify-center space-y-4">
      <div className="relative w-16 h-16">
        <motion.div
          className="absolute inset-0 rounded-full border-4 border-brand-border/60"
        />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 rounded-full border-4 border-transparent border-t-brand-primary border-r-brand-secondary"
        />
        <div className="absolute inset-0 bg-brand-primary/20 rounded-full blur-xl animate-pulse" />
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-brand-bg/80 backdrop-blur-sm flex items-center justify-center max-w-md mx-auto sm:border-x sm:border-gray-800"
      >
        {content}
      </motion.div>
    );
  }

  return content;
}
