import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import { ArrowUp, PawPrint } from 'lucide-react';

export default function ScrollToTopButton() {
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const { scrollYProgress } = useScroll();

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > 250);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    return smoothProgress.on('change', (latest) => {
      setScrollProgress(latest);
    });
  }, [smoothProgress]);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  // SVG Circle calculations
  const size = 52;
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - scrollProgress * circumference;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.5, y: 30 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          className="fixed bottom-6 left-6 z-40"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Subtle percentage tooltip on hover */}
          <AnimatePresence>
            {isHovered && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="absolute left-15 top-1/2 -translate-y-1/2 bg-slate-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-xl shadow-lg whitespace-nowrap pointer-events-none border border-slate-700"
              >
                Voltar ao topo ({Math.round(scrollProgress * 100)}%)
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={scrollToTop}
            className="group relative flex items-center justify-center w-13 h-13 rounded-2xl bg-white shadow-xl shadow-slate-900/10 border border-slate-200/80 text-slate-700 hover:text-white hover:border-blue-600 transition-all duration-300 cursor-pointer overflow-hidden active:scale-95"
            aria-label="Rolar para o topo"
            title="Voltar ao Topo"
          >
            {/* Background color hover transition */}
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-600 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            {/* Circular Progress Ring */}
            <svg
              className="absolute inset-0 w-full h-full transform -rotate-90 pointer-events-none p-1"
              viewBox={`0 0 ${size} ${size}`}
            >
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                className="stroke-slate-100 group-hover:stroke-blue-700/30 transition-colors"
                strokeWidth={strokeWidth}
                fill="none"
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                className="stroke-orange-500 transition-all duration-75"
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="none"
              />
            </svg>

            {/* Icon swap on hover with spring animation */}
            <div className="relative z-10 flex items-center justify-center">
              <ArrowUp
                size={20}
                className="transform group-hover:-translate-y-6 group-hover:opacity-0 transition-all duration-300 ease-out"
              />
              <PawPrint
                size={20}
                className="absolute transform translate-y-6 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 ease-out text-white"
              />
            </div>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
