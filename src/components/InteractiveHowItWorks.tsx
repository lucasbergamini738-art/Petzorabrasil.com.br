import React from 'react';
import { motion } from 'motion/react';
import { Search, CreditCard, Gift, Truck, CheckCircle2, ShieldCheck, Heart } from 'lucide-react';

export default function InteractiveHowItWorks() {
  const steps = [
    {
      step: '01',
      title: 'Curadoria Exclusiva',
      description: 'Testamos a durabilidade, ergonomia e segurança atóxica de cada acessório antes de disponibilizar.',
      icon: <Search className="text-blue-600" size={24} />,
      bg: 'bg-blue-50 border-blue-100',
    },
    {
      step: '02',
      title: 'Checkout Transparente',
      description: 'Pague via PIX com aprovação instantânea ou parcele em até 12x no cartão com criptografia SSL.',
      icon: <CreditCard className="text-emerald-600" size={24} />,
      bg: 'bg-emerald-50 border-emerald-100',
    },
    {
      step: '03',
      title: 'Embalagem Especial',
      description: 'Seu pedido é inspecionado, higienizado e embalado com todo carinho e um mimo surpresa.',
      icon: <Gift className="text-orange-500" size={24} />,
      bg: 'bg-orange-50 border-orange-100',
    },
    {
      step: '04',
      title: 'Entrega com Rastreio',
      description: 'Acompanhe cada etapa da entrega com atualizações automáticas enviadas no seu WhatsApp e e-mail.',
      icon: <Truck className="text-indigo-600" size={24} />,
      bg: 'bg-indigo-50 border-indigo-100',
    },
  ];

  return (
    <section className="py-16 bg-slate-50 border-b border-slate-100 relative overflow-hidden">
      
      {/* Decorative ambient elements */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-2xl mx-auto mb-14 space-y-2"
        >
          <span className="text-[10px] font-black text-blue-600 bg-blue-100 px-3 py-1 rounded-full uppercase tracking-wider">
            Experiência Petzora
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
            Como funciona a sua compra segura
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-normal">
            Do primeiro clique até a chegada na sua porta, tudo pensado para a felicidade do seu pet.
          </p>
        </motion.div>

        {/* 4 Connected Step Cards with Scroll Reveal */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
          
          {steps.map((item, index) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 35, scale: 0.95 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{
                duration: 0.55,
                delay: index * 0.12,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: -6, transition: { duration: 0.2 } }}
              className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs hover:shadow-xl hover:shadow-slate-200/60 hover:border-blue-200 transition-all duration-300 flex flex-col justify-between relative group"
            >
              {/* Step indicator pill */}
              <div className="flex items-center justify-between mb-5">
                <div className={`p-3 rounded-2xl border ${item.bg} shadow-2xs group-hover:scale-110 transition-transform duration-300`}>
                  {item.icon}
                </div>
                <span className="text-2xl font-black text-slate-200 group-hover:text-blue-200 font-display transition-colors">
                  {item.step}
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed font-normal">
                  {item.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center space-x-1.5 text-[11px] font-semibold text-emerald-600">
                <CheckCircle2 size={13} />
                <span>Garantido pela Petzora</span>
              </div>
            </motion.div>
          ))}

        </div>

      </div>
    </section>
  );
}
