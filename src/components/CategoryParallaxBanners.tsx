import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Sparkles, Dog, Cat, ShieldCheck, Heart } from 'lucide-react';

interface CategoryParallaxBannersProps {
  onSelectCategory: (category: 'all' | 'dog' | 'cat') => void;
}

export default function CategoryParallaxBanners({ onSelectCategory }: CategoryParallaxBannersProps) {
  const categories = [
    {
      id: 'cat-dog',
      title: 'Mundo dos Cães',
      subtitle: 'Camas ortopédicas, peitorais ergonômicos e brinquedos anti-estresse.',
      image: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80',
      badge: 'Favorito dos Tutores',
      badgeBg: 'bg-blue-600 text-white',
      accentColor: 'from-blue-600/90 via-blue-900/80 to-slate-950/90',
      target: 'dog' as const,
      icon: <Dog size={22} className="text-blue-400" />
    },
    {
      id: 'cat-cat',
      title: 'Espaço dos Felinos',
      subtitle: 'Fontes de água inox, arranhadores confortáveis e enriquecimento ambiental.',
      image: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=600&q=80',
      badge: 'Novidades Exclusivas',
      badgeBg: 'bg-orange-500 text-white',
      accentColor: 'from-orange-600/90 via-amber-900/80 to-slate-950/90',
      target: 'cat' as const,
      icon: <Cat size={22} className="text-orange-400" />
    }
  ];

  return (
    <section className="py-14 bg-white border-b border-slate-100 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header with scroll trigger */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-2xl mx-auto mb-10 space-y-2"
        >
          <div className="inline-flex items-center space-x-2 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full text-indigo-700 text-[10px] font-black uppercase tracking-wider">
            <Sparkles size={12} className="text-indigo-600" />
            <span>Navegue por Categoria</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
            Criado para atender a necessidade do seu pet
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-normal">
            Soluções pensadas no conforto, postura e alegria diária de cada espécie.
          </p>
        </motion.div>

        {/* 2 Big Interactive Visual Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, x: idx % 2 === 0 ? -30 : 30, scale: 0.96 }}
              whileInView={{ opacity: 1, x: 0, scale: 1 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ 
                duration: 0.65, 
                delay: idx * 0.15, 
                ease: [0.22, 1, 0.36, 1] 
              }}
              whileHover={{ y: -6, transition: { duration: 0.25 } }}
              onClick={() => onSelectCategory(cat.target)}
              className="group relative rounded-3xl overflow-hidden shadow-md hover:shadow-2xl hover:shadow-slate-900/20 cursor-pointer min-h-[320px] sm:min-h-[360px] flex flex-col justify-end p-6 sm:p-8 transition-all duration-300"
            >
              {/* Background Image with Zoom on hover */}
              <img
                src={cat.image}
                alt={cat.title}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                referrerPolicy="no-referrer"
              />

              {/* Gradient Overlay for high legibility */}
              <div className={`absolute inset-0 bg-gradient-to-t ${cat.accentColor} opacity-85 group-hover:opacity-90 transition-opacity duration-300`} />

              {/* Top Floating Badge */}
              <div className="absolute top-6 left-6 flex items-center space-x-2">
                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm ${cat.badgeBg}`}>
                  {cat.badge}
                </span>
              </div>

              {/* Content Box */}
              <div className="relative z-10 space-y-3">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 text-white">
                    {cat.icon}
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-display">
                    {cat.title}
                  </h3>
                </div>

                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal max-w-md">
                  {cat.subtitle}
                </p>

                <div className="pt-2 flex items-center text-white text-xs font-bold space-x-2 group-hover:translate-x-1.5 transition-transform duration-200">
                  <span>Explorar Linha Completa</span>
                  <ArrowRight size={15} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
