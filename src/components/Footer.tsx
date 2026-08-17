import React from 'react';
import { motion } from 'motion/react';
import { 
  Instagram, 
  Facebook, 
  MessageSquare, 
  ShieldCheck, 
  Lock,
  PawPrint,
  Sparkles,
  Mail,
  Phone,
  Clock,
  Sun,
  Moon
} from 'lucide-react';

interface FooterProps {
  onNavigate: (page: string) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onSetTheme?: (theme: 'light' | 'dark') => void;
}

export default function Footer({ 
  onNavigate,
  theme = 'light',
  onToggleTheme,
  onSetTheme
}: FooterProps) {
  const currentYear = new Date().getFullYear();

  const handleSelectTheme = (newTheme: 'light' | 'dark') => {
    if (onSetTheme) {
      onSetTheme(newTheme);
    } else if (onToggleTheme && theme !== newTheme) {
      onToggleTheme();
    }
  };

  return (
    <footer id="footer-petzora" className="bg-slate-950 text-slate-400 text-xs border-t border-slate-800">
      
      {/* Top Newsletter Bar */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-30px' }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="border-b border-slate-800/80 bg-slate-900/50 py-10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start space-x-2 text-white font-bold text-base">
              <Sparkles size={18} className="text-amber-400" />
              <span>Receba 10% OFF na sua primeira compra</span>
            </div>
            <p className="text-xs text-slate-400">Cadastre seu e-mail para novidades, descontos exclusivos e guias de bem-estar animal.</p>
          </div>
          
          <form onSubmit={(e) => { e.preventDefault(); alert('Inscrição realizada! Use o cupom BEMVINDO10 no checkout.'); }} className="flex w-full md:w-auto gap-2">
            <input 
              type="email" 
              placeholder="Digite seu melhor e-mail..." 
              required
              className="bg-slate-900 border border-slate-700 text-white placeholder-slate-500 text-xs rounded-2xl px-4 py-3 w-full md:w-72 focus:outline-none focus:border-blue-500 shadow-inner"
            />
            <button 
              type="submit" 
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold px-6 py-3 rounded-2xl transition-all shadow-lg shadow-blue-600/25 shrink-0 cursor-pointer"
            >
              Cadastrar
            </button>
          </form>
        </div>
      </motion.div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        
        {/* Brand Column */}
        <motion.div 
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-30px' }}
          transition={{ duration: 0.5, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-4"
        >
          <div onClick={() => onNavigate('home')} className="flex items-center space-x-2.5 cursor-pointer">
            <div className="h-9 w-9 rounded-2xl bg-gradient-to-tr from-blue-600 to-orange-500 flex items-center justify-center text-white shadow-md">
              <PawPrint size={20} />
            </div>
            <span className="text-xl font-black text-white tracking-tight font-display">
              Pet<span className="text-orange-500">zora</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed font-normal">
            Tudo para quem faz parte da família. Curadoria especializada de produtos inovadores para garantir saúde, diversão e bem-estar.
          </p>
          
          <div className="flex space-x-3 pt-1">
            <a href="#instagram" className="h-9 w-9 rounded-xl bg-slate-900 hover:bg-gradient-to-tr hover:from-purple-600 hover:to-pink-600 flex items-center justify-center text-slate-400 hover:text-white transition-all shadow-sm">
              <Instagram size={17} />
            </a>
            <a href="#facebook" className="h-9 w-9 rounded-xl bg-slate-900 hover:bg-blue-600 flex items-center justify-center text-slate-400 hover:text-white transition-all shadow-sm">
              <Facebook size={17} />
            </a>
            <a href="#whatsapp" className="h-9 w-9 rounded-xl bg-slate-900 hover:bg-emerald-600 flex items-center justify-center text-slate-400 hover:text-white transition-all shadow-sm">
              <MessageSquare size={17} />
            </a>
          </div>

          {/* Theme Selector Widget */}
          <div className="pt-3 border-t border-slate-900">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                {theme === 'dark' ? <Moon size={13} className="text-blue-400" /> : <Sun size={13} className="text-amber-400" />}
                <span>Tema da Loja</span>
              </span>
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">
                {theme === 'dark' ? 'Escuro' : 'Claro'}
              </span>
            </div>

            <div className="inline-flex p-1 bg-slate-900/90 rounded-2xl border border-slate-800 w-full">
              <button
                type="button"
                id="theme-toggle-light-btn"
                onClick={() => handleSelectTheme('light')}
                className={`flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  theme === 'light'
                    ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Sun size={14} className={theme === 'light' ? 'text-slate-950 fill-slate-950' : 'text-slate-400'} />
                <span>Claro</span>
              </button>

              <button
                type="button"
                id="theme-toggle-dark-btn"
                onClick={() => handleSelectTheme('dark')}
                className={`flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Moon size={14} className={theme === 'dark' ? 'text-white fill-white' : 'text-slate-400'} />
                <span>Escuro</span>
              </button>
            </div>
          </div>

        </motion.div>

        {/* Navigation Links Column */}
        <motion.div 
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-30px' }}
          transition={{ duration: 0.5, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-3"
        >
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">Institucional</h3>
          <ul className="space-y-2 font-medium">
            <li>
              <button onClick={() => onNavigate('sobre')} className="hover:text-white transition-colors cursor-pointer text-left w-full">
                Quem Somos
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pol-frete')} className="hover:text-white transition-colors cursor-pointer text-left w-full">
                Política de Entrega e Frete
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pol-troca')} className="hover:text-white transition-colors cursor-pointer text-left w-full">
                Trocas e Devoluções
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pol-reembolso')} className="hover:text-white transition-colors cursor-pointer text-left w-full">
                Política de Reembolso
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pol-privacidade')} className="hover:text-white transition-colors cursor-pointer text-left w-full">
                Política de Privacidade (LGPD)
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pol-termos')} className="hover:text-white transition-colors cursor-pointer text-left w-full">
                Termos de Uso
              </button>
            </li>
          </ul>
        </motion.div>

        {/* Help & Support Column */}
        <motion.div 
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-30px' }}
          transition={{ duration: 0.5, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-3"
        >
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">Atendimento</h3>
          <ul className="space-y-2.5 font-medium">
            <li>
              <button onClick={() => onNavigate('faq')} className="hover:text-white transition-colors cursor-pointer text-left w-full">
                Perguntas Frequentes (FAQ)
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('contato')} className="hover:text-white transition-colors cursor-pointer text-left w-full">
                Fale Conosco / Contato
              </button>
            </li>
            <li className="pt-2 space-y-1.5 text-slate-400">
              <div className="flex items-center space-x-2">
                <Clock size={13} className="text-blue-400 shrink-0" />
                <span>Seg. a Sex. das 9h às 18h</span>
              </div>
              <div className="flex items-center space-x-2">
                <Mail size={13} className="text-emerald-400 shrink-0" />
                <span className="truncate">suporte@petzora.com.br</span>
              </div>
              <div className="flex items-center space-x-2">
                <Phone size={13} className="text-orange-400 shrink-0" />
                <span>(11) 98765-4321</span>
              </div>
            </li>
          </ul>
        </motion.div>

        {/* Security & Badges Column */}
        <motion.div 
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-30px' }}
          transition={{ duration: 0.5, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-4"
        >
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">Segurança & PIX</h3>
          
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5">
            <div className="flex items-center space-x-2 text-emerald-400 font-bold text-xs">
              <ShieldCheck size={16} />
              <span>PIX com Notificação em Tempo Real</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              Pagamento instantâneo confirmado automaticamente via webhook em segundos.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center space-x-1.5 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
              <Lock size={14} className="text-emerald-400 shrink-0" />
              <span className="text-[10px] font-bold text-slate-300">SSL 256 bits</span>
            </div>
            <div className="flex items-center space-x-1.5 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
              <ShieldCheck size={14} className="text-blue-400 shrink-0" />
              <span className="text-[10px] font-bold text-slate-300">LGPD 100%</span>
            </div>
          </div>
        </motion.div>

      </div>

      {/* Payment Methods and Footer Copyright */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 border-t border-slate-900 flex flex-col md:flex-row justify-between items-center gap-4 text-[11px] text-slate-500">
        
        <div className="flex flex-wrap items-center gap-2 justify-center">
          <span className="text-slate-400 font-bold mr-1">Pagamentos aceitos:</span>
          <span className="px-2.5 py-1 bg-slate-900 rounded-lg border border-slate-800 font-black text-[10px] text-emerald-400">⚡ PIX</span>
          <span className="px-2.5 py-1 bg-slate-900 rounded-lg border border-slate-800 font-bold text-[10px] text-slate-300">VISA</span>
          <span className="px-2.5 py-1 bg-slate-900 rounded-lg border border-slate-800 font-bold text-[10px] text-slate-300">MASTERCARD</span>
          <span className="px-2.5 py-1 bg-slate-900 rounded-lg border border-slate-800 font-bold text-[10px] text-slate-300">ELO</span>
          <span className="px-2.5 py-1 bg-slate-900 rounded-lg border border-slate-800 font-bold text-[10px] text-slate-300">HIPERCARD</span>
        </div>

        <div className="text-center md:text-right space-y-0.5">
          <p>© {currentYear} Petzora Comércio Digital Ltda. CNPJ: 12.345.678/0001-99</p>
          <p className="text-[10px] text-slate-600">Todos os direitos reservados.</p>
        </div>

      </div>
    </footer>
  );
}

