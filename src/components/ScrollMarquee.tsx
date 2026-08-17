import React from 'react';
import { motion } from 'motion/react';
import { Truck, ShieldCheck, Heart, Sparkles, Star, Zap } from 'lucide-react';

export default function ScrollMarquee() {
  const marqueeItems = [
    { icon: <Truck size={15} className="text-amber-300" />, text: 'FRETE GRÁTIS PARA TODO O BRASIL' },
    { icon: <Sparkles size={15} className="text-orange-300" />, text: 'PAGAMENTO INSTANTÂNEO VIA PIX' },
    { icon: <ShieldCheck size={15} className="text-emerald-300" />, text: 'COMPRA 100% SEGURA & PROTEGIDA' },
    { icon: <Star size={15} className="text-yellow-300" />, text: 'AVALIAÇÃO 4.9/5 POR MAIS DE 10.000 TUTORES' },
    { icon: <Heart size={15} className="text-rose-300" />, text: 'CURADORIA DE ESPECIALISTAS VETERINÁRIOS' },
    { icon: <Zap size={15} className="text-blue-300" />, text: 'DESPACHO EXPRESS EM ATÉ 24H ÚTEIS' },
  ];

  return (
    <div className="relative overflow-hidden bg-slate-900 text-white py-3 border-y border-slate-800 select-none">
      {/* Side gradient masks for smooth fade in/out */}
      <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-slate-900 to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-slate-900 to-transparent z-10 pointer-events-none" />

      <motion.div
        className="flex whitespace-nowrap gap-10 items-center"
        animate={{ x: ['0%', '-50%'] }}
        transition={{
          repeat: Infinity,
          ease: 'linear',
          duration: 25,
        }}
      >
        {/* Double array to make infinite seamless loop */}
        {[...marqueeItems, ...marqueeItems].map((item, index) => (
          <div
            key={index}
            className="inline-flex items-center space-x-2 text-[11px] font-black uppercase tracking-wider text-slate-200"
          >
            {item.icon}
            <span>{item.text}</span>
            <span className="text-slate-600 font-bold ml-6">•</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
