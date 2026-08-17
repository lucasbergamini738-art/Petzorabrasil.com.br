import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, HelpCircle, ShieldCheck, Truck, RefreshCw, MessageSquare } from 'lucide-react';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  icon: React.ReactNode;
}

export default function FaqAccordionSection() {
  const [openId, setOpenId] = useState<string | null>('faq-1');

  const faqs: FaqItem[] = [
    {
      id: 'faq-1',
      question: 'Como funciona o Frete Grátis e qual o prazo de entrega?',
      answer: 'Oferecemos Frete Grátis para todo o Brasil em compras a partir de R$ 99. O prazo médio varia de 2 a 7 dias úteis dependendo da sua região, com código de rastreamento enviado automaticamente no seu WhatsApp e e-mail logo após o envio.',
      icon: <Truck className="text-blue-600 shrink-0" size={18} />
    },
    {
      id: 'faq-2',
      question: 'Como funciona o pagamento via PIX?',
      answer: 'Ao finalizar sua compra, é gerado um QR Code e um código PIX Copia e Cola dinâmico do Mercado Pago. A aprovação é imediata em poucos segundos e seu pedido entra instantaneamente em fila prioritária de separação.',
      icon: <ShieldCheck className="text-emerald-600 shrink-0" size={18} />
    },
    {
      id: 'faq-3',
      question: 'Posso trocar se o tamanho não servir no meu cão ou gato?',
      answer: 'Sim! Garantimos a primeira troca 100% gratuita em até 7 dias corridos após o recebimento. Basta entrar em contato com nosso suporte que geramos a etiqueta reversa sem burocracia.',
      icon: <RefreshCw className="text-orange-500 shrink-0" size={18} />
    },
    {
      id: 'faq-4',
      question: 'Os materiais dos brinquedos e acessórios são seguros e atóxicos?',
      answer: 'Com certeza. Todos os produtos passam por curadoria especializada. Nossos tecidos, borrachas e plásticos são livres de BPA, chumbo e ftalatos prejudiciais à saúde dos animais.',
      icon: <HelpCircle className="text-indigo-600 shrink-0" size={18} />
    },
    {
      id: 'faq-5',
      question: 'Como falar com o atendimento humanizado?',
      answer: 'Nossa equipe de suporte está disponível de segunda a sábado no WhatsApp e por e-mail para ajudar você a escolher o melhor tamanho ou tirar qualquer dúvida técnica.',
      icon: <MessageSquare className="text-purple-600 shrink-0" size={18} />
    }
  ];

  const toggleFaq = (id: string) => {
    setOpenId(prev => (prev === id ? null : id));
  };

  return (
    <section className="py-16 bg-white border-b border-slate-100 overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header with scroll reveal */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-12 space-y-2"
        >
          <span className="text-[10px] font-black text-indigo-600 bg-indigo-100 px-3 py-1 rounded-full uppercase tracking-wider">
            Tire Suas Dúvidas
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
            Perguntas Frequentes dos Tutores
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-normal">
            Tudo o que você precisa saber sobre prazos, trocas, segurança e pagamentos.
          </p>
        </motion.div>

        {/* Accordion list */}
        <div className="space-y-3.5">
          {faqs.map((faq, index) => {
            const isOpen = openId === faq.id;
            return (
              <motion.div
                key={faq.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-20px' }}
                transition={{
                  duration: 0.45,
                  delay: index * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                  isOpen 
                    ? 'border-blue-300 bg-blue-50/20 shadow-md shadow-blue-500/5' 
                    : 'border-slate-200/80 bg-white hover:border-slate-300'
                }`}
              >
                <button
                  onClick={() => toggleFaq(faq.id)}
                  className="w-full p-4 sm:p-5 flex items-center justify-between text-left cursor-pointer gap-3"
                  aria-expanded={isOpen}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="p-2 rounded-xl bg-slate-100 border border-slate-200 shrink-0">
                      {faq.icon}
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-slate-900">
                      {faq.question}
                    </span>
                  </div>
                  <motion.div
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className="p-1 rounded-full text-slate-400 shrink-0"
                  >
                    <ChevronDown size={18} />
                  </motion.div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="px-5 pb-5 pt-1 text-xs text-slate-600 leading-relaxed font-normal border-t border-blue-100/50">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
