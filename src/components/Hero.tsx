import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, Sparkles, ShieldCheck, Truck, Star, Award, Heart } from 'lucide-react';

interface HeroProps {
  onShopNow: () => void;
  onExplore: () => void;
}

export default function Hero({ onShopNow, onExplore }: HeroProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Parallax scroll hooks
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start']
  });

  const imageY = useTransform(scrollYProgress, [0, 1], [0, 45]);
  const floatingCardY = useTransform(scrollYProgress, [0, 1], [0, -35]);
  const badgeY = useTransform(scrollYProgress, [0, 1], [0, -20]);
  const bgGlowY = useTransform(scrollYProgress, [0, 1], [0, 60]);

  return (
    <section 
      ref={containerRef}
      id="hero-petzora" 
      className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-amber-50/20 py-16 sm:py-24 border-b border-slate-100"
    >
      {/* Decorative ambient subtle background glows with scroll parallax & breathing motion */}
      <motion.div 
        style={{ y: bgGlowY }}
        animate={{ 
          scale: [1, 1.08, 1],
          opacity: [0.35, 0.55, 0.35]
        }}
        transition={{ 
          duration: 7,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="absolute top-1/4 right-5 -z-10 h-96 w-96 rounded-full bg-blue-400/15 blur-3xl pointer-events-none" 
      />
      <motion.div 
        style={{ y: bgGlowY }}
        animate={{ 
          scale: [1, 1.12, 1],
          opacity: [0.3, 0.5, 0.3]
        }}
        transition={{ 
          duration: 9,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1.2
        }}
        className="absolute bottom-10 left-10 -z-10 h-80 w-80 rounded-full bg-orange-400/15 blur-3xl pointer-events-none" 
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
        
        {/* Left text column with smooth entrance animation */}
        <motion.div 
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-20px' }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7 space-y-7 text-left"
        >
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.88 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="inline-flex items-center space-x-2 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/70 px-4 py-1.5 rounded-full text-blue-700 text-xs font-bold tracking-wide shadow-2xs"
          >
            <Sparkles size={14} className="text-blue-600 animate-pulse" />
            <span>FRETE GRÁTIS EM TODO O BRASIL • PIX APROVAÇÃO IMEDIATA</span>
          </motion.div>

          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.12] font-display">
              O melhor para quem <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-orange-500">
                faz parte da família.
              </span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed font-normal">
              Acessórios, camas ortopédicas e brinquedos interativos selecionados por especialistas para proporcionar saúde, diversão e bem-estar ao seu companheiro.
            </p>
          </div>

          {/* Call to Actions with interactive hover scale */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-1">
            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={onShopNow}
              className="group inline-flex items-center justify-center space-x-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm px-8 py-4 rounded-2xl shadow-lg shadow-blue-600/25 hover:shadow-blue-600/35 transition-all duration-300 cursor-pointer"
            >
              <span>Comprar Agora</span>
              <ArrowRight size={17} className="transform group-hover:translate-x-1.5 transition-transform duration-200" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={onExplore}
              className="inline-flex items-center justify-center bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm px-8 py-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-slate-300 transition-all duration-200 cursor-pointer"
            >
              Explorar Coleção
            </motion.button>
          </div>

          {/* Social Proof & Guarantees */}
          <motion.div 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="pt-6 border-t border-slate-100 flex flex-wrap items-center gap-6 sm:gap-10"
          >
            <div className="flex items-center space-x-3">
              <div className="flex -space-x-2.5">
                <img className="h-10 w-10 rounded-full ring-2 ring-white object-cover shadow-2xs" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80" alt="Cliente 1" referrerPolicy="no-referrer" />
                <img className="h-10 w-10 rounded-full ring-2 ring-white object-cover shadow-2xs" src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80" alt="Cliente 2" referrerPolicy="no-referrer" />
                <img className="h-10 w-10 rounded-full ring-2 ring-white object-cover shadow-2xs" src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80" alt="Cliente 3" referrerPolicy="no-referrer" />
              </div>
              <div>
                <div className="flex items-center space-x-1 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={13} fill="currentColor" className="stroke-amber-400" />
                  ))}
                  <span className="text-xs font-black text-slate-900 pl-1">4.9/5</span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium">+10.000 tutores satisfeitos</p>
              </div>
            </div>

            <div className="hidden sm:flex items-center space-x-2 text-xs font-semibold text-slate-600 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-150">
              <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
              <span>Garantia de Satisfação de 7 dias</span>
            </div>
          </motion.div>

        </motion.div>

        {/* Right image column with scroll parallax and 3D depth */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.94, y: 35 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          className="lg:col-span-5 relative"
        >
          <div className="relative mx-auto max-w-md lg:max-w-none">
            
            {/* Outer Accent Backdrop with subtle counter-tilt */}
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-blue-600/10 via-indigo-600/10 to-orange-500/15 -z-10 transform rotate-1" />
            
            {/* Main Visual Frame with parallax motion */}
            <motion.div 
              style={{ y: imageY }}
              className="overflow-hidden rounded-3xl border-4 border-white shadow-2xl relative aspect-square group bg-slate-100"
            >
              <img 
                src="https://images.unsplash.com/photo-1534361960057-19889db9621e?auto=format&fit=crop&w=800&q=80" 
                alt="Cachorro feliz brincando" 
                className="h-full w-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"
                referrerPolicy="no-referrer"
              />
              
              {/* Floating Verified Feedback Card with dynamic parallax offset */}
              <motion.div 
                style={{ y: floatingCardY }}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className="absolute bottom-5 left-5 right-5 bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-white/60 flex items-center space-x-3.5"
              >
                <div className="h-11 w-11 rounded-2xl bg-blue-100/80 text-blue-700 flex items-center justify-center font-bold text-lg shrink-0 shadow-2xs">
                  🐶
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">"Meu cãozinho adorou a nova caminha!"</p>
                  <p className="text-[10px] text-slate-500 font-medium">Mariana S. • Compra Verificada no PIX</p>
                </div>
              </motion.div>

              {/* Floating Express Badge with parallax */}
              <motion.div 
                style={{ y: badgeY }}
                className="absolute top-4 right-4 bg-slate-900/90 backdrop-blur-md text-white px-3 py-1.5 rounded-xl text-[10px] font-bold flex items-center space-x-1.5 shadow-lg"
              >
                <Truck size={13} className="text-amber-400" />
                <span>Envio Imediato</span>
              </motion.div>

            </motion.div>

          </div>
        </motion.div>

      </div>
    </section>
  );
}
