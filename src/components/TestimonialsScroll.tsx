import React from 'react';
import { motion } from 'motion/react';
import { Star, CheckCircle, Quote } from 'lucide-react';

interface Testimonial {
  id: string;
  name: string;
  location: string;
  pet: string;
  rating: number;
  comment: string;
  image: string;
  productBought: string;
}

export default function TestimonialsScroll() {
  const testimonials: Testimonial[] = [
    {
      id: 'test-1',
      name: 'Camila Rodrigues',
      location: 'São Paulo, SP',
      pet: 'Thor (Golden Retriever)',
      rating: 5,
      comment: 'A caminha ortopédica mudou o descanso do Thor! O tecido é super resistente, fácil de lavar e a entrega foi super rápida em 2 dias.',
      image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
      productBought: 'Cama Nuvem Ortopédica',
    },
    {
      id: 'test-2',
      name: 'Renato Oliveira',
      location: 'Curitiba, PR',
      pet: 'Pipoca (Spitz Alemão)',
      rating: 5,
      comment: 'Comprei a coleira anti-puxão e o bebedouro automático. O suporte pelo WhatsApp me ajudou no tamanho certinho. Recomendo de olhos fechados!',
      image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80',
      productBought: 'Peitoral Anti-Puxão Comfort',
    },
    {
      id: 'test-3',
      name: 'Juliana Mendes',
      location: 'Belo Horizonte, MG',
      pet: 'Luna & Mel (Vira-latas)',
      rating: 5,
      comment: 'Os brinquedos interativos seguram a energia das minhas duas cadelas por horas. Chegou tudo bem embalado e o brinde foi um amor!',
      image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
      productBought: 'Kit Brinquedos Mordedores Interativos',
    },
  ];

  return (
    <section className="py-16 bg-gradient-to-b from-white via-slate-50/50 to-white border-b border-slate-100 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header with scroll reveal */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-2xl mx-auto mb-12 space-y-2"
        >
          <span className="text-[10px] font-black text-orange-600 bg-orange-100 px-3 py-1 rounded-full uppercase tracking-wider">
            Histórias Reais
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
            Quem compra na Petzora recomenda
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-normal">
            Mais de 10.000 clientes satisfeitos em todo o Brasil. Veja o que dizem os tutores:
          </p>
        </motion.div>

        {/* Staggered Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((test, idx) => (
            <motion.div
              key={test.id}
              initial={{ opacity: 0, y: 35, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{
                duration: 0.6,
                delay: idx * 0.15,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: -6, transition: { duration: 0.25 } }}
              className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs hover:shadow-xl hover:shadow-slate-200/60 hover:border-blue-200 transition-all duration-300 flex flex-col justify-between relative group"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1 text-amber-400">
                    {Array.from({ length: test.rating }).map((_, i) => (
                      <Star key={i} size={14} fill="currentColor" className="stroke-amber-400" />
                    ))}
                  </div>
                  <Quote size={20} className="text-slate-200 group-hover:text-blue-200 transition-colors" />
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal italic">
                  "{test.comment}"
                </p>
              </div>

              <div className="pt-5 mt-5 border-t border-slate-100 flex items-center space-x-3">
                <img
                  src={test.image}
                  alt={test.name}
                  className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-2xs shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-1.5">
                    <h4 className="text-xs font-bold text-slate-900 truncate">{test.name}</h4>
                    <span title="Compra Verificada" className="flex items-center">
                      <CheckCircle size={13} className="text-blue-600 shrink-0" />
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 truncate">{test.pet} • {test.location}</p>
                  <span className="inline-block mt-0.5 text-[9px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md truncate max-w-full">
                    {test.productBought}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
