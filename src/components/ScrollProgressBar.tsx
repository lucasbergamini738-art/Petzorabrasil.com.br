import React from 'react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';

export default function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    restDelta: 0.001
  });

  // Calculate percentage for subtle glow
  const glowOpacity = useTransform(scrollYProgress, [0, 0.05, 1], [0, 1, 1]);

  return (
    <div className="fixed top-0 left-0 right-0 h-1.5 z-50 pointer-events-none bg-transparent overflow-hidden">
      {/* Background track subtle blur */}
      <div className="absolute inset-0 bg-slate-900/5 backdrop-blur-xs" />
      
      {/* Main Animated Progress Bar */}
      <motion.div
        className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-orange-500 origin-left relative shadow-sm"
        style={{ scaleX }}
      >
        {/* Glowing Head Bead that follows the scroll position */}
        <motion.div 
          style={{ opacity: glowOpacity }}
          className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 bg-orange-400 rounded-full blur-xs shadow-lg shadow-orange-500/80" 
        />
        <div className="absolute right-0 top-0 bottom-0 w-2 bg-white/80 rounded-full" />
      </motion.div>
    </div>
  );
}
