import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { Users, Award, ShieldCheck, Zap } from 'lucide-react';

interface StatItem {
  id: string;
  icon: React.ReactNode;
  value: number;
  suffix: string;
  prefix?: string;
  label: string;
  description: string;
}

function Counter({ value, duration = 2 }: { value: number; duration?: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });

  useEffect(() => {
    if (!isInView) return;

    let start = 0;
    const end = value;
    const totalFrames = Math.round(duration * 60);
    let frame = 0;

    const timer = setInterval(() => {
      frame++;
      const progress = frame / totalFrames;
      // Ease out cubic
      const current = Math.round(end * (1 - Math.pow(1 - progress, 3)));
      setCount(current);

      if (frame >= totalFrames) {
        clearInterval(timer);
        setCount(end);
      }
    }, 1000 / 60);

    return () => clearInterval(timer);
  }, [isInView, value, duration]);

  return <span ref={ref}>{count.toLocaleString('pt-BR')}</span>;
}

export default function TrustStats() {
  const stats: StatItem[] = [
    {
      id: 'stat-tutors',
      icon: <Users className="text-blue-600" size={22} />,
      value: 12500,
      prefix: '+',
      suffix: '',
      label: 'Tutores Atendidos',
      description: 'Cães e gatos mais felizes em todo o Brasil',
    },
    {
      id: 'stat-satisfaction',
      icon: <Award className="text-amber-500" size={22} />,
      value: 99,
      prefix: '',
      suffix: '%',
      label: 'Taxa de Satisfação',
      description: 'Avaliação excelente pós-compra',
    },
    {
      id: 'stat-dispatch',
      icon: <Zap className="text-orange-500" size={22} />,
      value: 24,
      prefix: 'Até ',
      suffix: 'h',
      label: 'Despacho Expresso',
      description: 'Envio rápido com rastreio imediato',
    },
    {
      id: 'stat-security',
      icon: <ShieldCheck className="text-emerald-600" size={22} />,
      value: 100,
      prefix: '',
      suffix: '%',
      label: 'Segurança Garantida',
      description: 'Criptografia e compra protegida',
    },
  ];

  return (
    <section className="bg-slate-900 text-white py-12 border-y border-slate-800 relative overflow-hidden">
      {/* Subtle ambient lighting */}
      <div className="absolute top-0 right-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{
                duration: 0.5,
                delay: index * 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="flex flex-col items-center text-center p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 backdrop-blur-xs hover:border-slate-600/80 transition-colors"
            >
              <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 mb-3 shadow-inner">
                {stat.icon}
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-white font-display mb-1">
                {stat.prefix}
                <Counter value={stat.value} duration={2 + index * 0.2} />
                {stat.suffix}
              </div>
              <p className="text-xs font-bold text-slate-200 mb-0.5">{stat.label}</p>
              <p className="text-[11px] text-slate-400 font-normal leading-relaxed">{stat.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
