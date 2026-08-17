import React from 'react';
import { motion, Variants } from 'motion/react';
import { Truck, ShieldCheck, Heart } from 'lucide-react';

export default function Benefits() {
  const benefitsList = [
    {
      id: 'benefit-frete',
      icon: <Truck className="text-blue-600" size={24} />,
      bg: 'bg-blue-50 border-blue-100',
      title: 'Frete Grátis Brasil',
      description: 'Envio rápido e seguro com código de rastreamento direto no seu WhatsApp e e-mail.',
    },
    {
      id: 'benefit-seguro',
      icon: <ShieldCheck className="text-emerald-600" size={24} />,
      bg: 'bg-emerald-50 border-emerald-100',
      title: 'Compra 100% Protegida',
      description: 'Criptografia bancária SSL e aprovação instantânea com confirmação automática.',
    },
    {
      id: 'benefit-suporte',
      icon: <Heart className="text-rose-500" size={24} />,
      bg: 'bg-rose-50 border-rose-100',
      title: 'Atendimento Humanizado',
      description: 'Especialistas apaixonados por animais prontos para tirar dúvidas e ajudar na escolha.',
    },
  ];

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 25 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: 'easeOut',
      },
    },
  };

  return (
    <section id="beneficios-petzora" className="bg-white py-10 border-b border-slate-100 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-40px' }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {benefitsList.map((benefit) => (
            <motion.div
              key={benefit.id}
              id={benefit.id}
              variants={itemVariants}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="flex items-start space-x-4 p-5 rounded-2xl border border-slate-150 bg-slate-50/50 hover:bg-white hover:border-slate-200 hover:shadow-lg hover:shadow-slate-200/50 transition-colors duration-300 group"
            >
              <div className={`p-3 rounded-2xl border ${benefit.bg} shadow-2xs shrink-0 group-hover:scale-110 transition-transform duration-300`}>
                {benefit.icon}
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 leading-tight group-hover:text-blue-600 transition-colors">
                  {benefit.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed font-normal">
                  {benefit.description}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
