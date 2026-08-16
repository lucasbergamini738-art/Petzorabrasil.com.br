import React from 'react';
import { Truck, ShieldCheck, CreditCard, Heart } from 'lucide-react';

export default function Benefits() {
  const benefitsList = [
    {
      id: 'benefit-frete',
      icon: <Truck className="text-blue-600" size={32} />,
      title: 'Frete Grátis',
      description: 'Envio rápido com código de rastreamento para todo o Brasil.',
    },
    {
      id: 'benefit-seguro',
      icon: <ShieldCheck className="text-green-600" size={32} />,
      title: 'Compra 100% Segura',
      description: 'Seus dados protegidos por criptografia de nível bancário SSL.',
    },
    {
      id: 'benefit-suporte',
      icon: <Heart className="text-red-500" size={32} />,
      title: 'Atendimento Humanizado',
      description: 'Equipe de suporte apaixonada por pets pronta para ajudar você.',
    },
  ];

  return (
    <section id="beneficios-petzora" className="bg-white py-12 border-y border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {benefitsList.map((benefit) => (
            <div 
              key={benefit.id} 
              id={benefit.id}
              className="flex items-start space-x-4 p-5 rounded-2xl border border-gray-100 bg-gray-50 hover:bg-white hover:shadow-xl hover:scale-102 transition-all duration-300"
            >
              <div className="p-3 bg-white rounded-xl shadow-sm border border-gray-100 shrink-0">
                {benefit.icon}
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-gray-900 leading-tight">
                  {benefit.title}
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  {benefit.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
