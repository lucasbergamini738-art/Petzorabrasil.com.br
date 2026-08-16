import React from 'react';
import { 
  Instagram, 
  Facebook, 
  Twitter, 
  MessageSquare, 
  ShieldCheck, 
  CreditCard, 
  Truck, 
  RefreshCw,
  Lock
} from 'lucide-react';

interface FooterProps {
  onNavigate: (page: string) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer id="footer-petzora" className="bg-gray-900 text-gray-300 pt-16 pb-8 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        
        {/* Brand Column */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <span className="text-2xl font-black text-white tracking-tight flex items-center">
              Pet<span className="text-brand-orange text-orange-500">zora</span>
            </span>
          </div>
          <p className="text-sm text-gray-400">
            Tudo para quem faz parte da família. Oferecemos produtos inovadores e de altíssima qualidade para garantir o bem-estar do seu pet.
          </p>
          <div className="flex space-x-4 pt-2">
            <a href="#instagram" className="p-2 bg-gray-800 hover:bg-orange-500 hover:text-white rounded-full transition-colors duration-300 text-gray-400">
              <Instagram size={18} />
            </a>
            <a href="#facebook" className="p-2 bg-gray-800 hover:bg-blue-600 hover:text-white rounded-full transition-colors duration-300 text-gray-400">
              <Facebook size={18} />
            </a>
            <a href="#tiktok" className="p-2 bg-gray-800 hover:bg-orange-600 hover:text-white rounded-full transition-colors duration-300 text-gray-400">
              <span className="font-bold text-xs">TK</span>
            </a>
            <a href="#whatsapp" className="p-2 bg-gray-800 hover:bg-green-600 hover:text-white rounded-full transition-colors duration-300 text-gray-400">
              <MessageSquare size={18} />
            </a>
          </div>
        </div>

        {/* Navigation Links Column */}
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">Institucional</h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <button onClick={() => onNavigate('sobre')} className="hover:text-orange-500 transition-colors cursor-pointer text-left w-full">
                Quem Somos
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pol-frete')} className="hover:text-orange-500 transition-colors cursor-pointer text-left w-full">
                Política de Entrega e Frete
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pol-troca')} className="hover:text-orange-500 transition-colors cursor-pointer text-left w-full">
                Trocas e Devoluções
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pol-reembolso')} className="hover:text-orange-500 transition-colors cursor-pointer text-left w-full">
                Política de Reembolso
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pol-privacidade')} className="hover:text-orange-500 transition-colors cursor-pointer text-left w-full">
                Política de Privacidade (LGPD)
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('pol-termos')} className="hover:text-orange-500 transition-colors cursor-pointer text-left w-full">
                Termos de Uso
              </button>
            </li>
          </ul>
        </div>

        {/* Help & Support Column */}
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">Suporte</h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <button onClick={() => onNavigate('faq')} className="hover:text-orange-500 transition-colors cursor-pointer text-left w-full">
                Perguntas Frequentes (FAQ)
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('contato')} className="hover:text-orange-500 transition-colors cursor-pointer text-left w-full">
                Fale Conosco / Contato
              </button>
            </li>
            <li className="pt-2 text-xs text-gray-400">
              <span className="block font-semibold text-white">Atendimento Humano:</span>
              Seg. a Sex. das 9h às 18h<br />
              suporte@petzora.com.br<br />
              +55 (11) 99999-8888
            </li>
          </ul>
        </div>

        {/* Security and Newsletter Column */}
        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-3">Newsletter</h3>
            <p className="text-xs text-gray-400 mb-3">Receba ofertas exclusivas, cupons de desconto e dicas para o seu pet.</p>
            <form onSubmit={(e) => { e.preventDefault(); alert('Inscrição realizada com sucesso! Cupom enviado ao seu e-mail.'); }} className="flex">
              <input 
                type="email" 
                placeholder="Seu melhor e-mail" 
                required
                className="bg-gray-800 text-white placeholder-gray-500 text-xs rounded-l px-3 py-2 w-full focus:outline-none focus:ring-1 focus:ring-orange-500 border border-gray-700"
              />
              <button 
                type="submit" 
                className="bg-orange-500 text-white font-semibold text-xs px-4 rounded-r hover:bg-orange-600 transition-colors cursor-pointer"
              >
                Cadastrar
              </button>
            </form>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-2.5">Segurança & Selos</h3>
            <div className="grid grid-cols-2 gap-2 text-xs text-gray-400">
              <div className="flex items-center space-x-1.5 bg-gray-800 p-1.5 rounded border border-gray-700">
                <Lock size={14} className="text-green-400" />
                <span className="text-[10px] leading-tight">SSL Criptografado</span>
              </div>
              <div className="flex items-center space-x-1.5 bg-gray-800 p-1.5 rounded border border-gray-700">
                <ShieldCheck size={14} className="text-green-400" />
                <span className="text-[10px] leading-tight">LGPD Seguro</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Payment Methods and Footer Copyright */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-gray-800 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0 text-xs text-gray-400">
        
        <div className="flex flex-col md:flex-row items-center md:space-x-4 space-y-2 md:space-y-0">
          <span>Formas de Pagamento:</span>
          <div className="flex flex-wrap gap-2 justify-center">
            <span className="px-2 py-1 bg-gray-800 rounded border border-gray-700 font-bold text-[10px] text-white">PIX</span>
            <span className="px-2 py-1 bg-gray-800 rounded border border-gray-700 font-bold text-[10px] text-white">VISA</span>
            <span className="px-2 py-1 bg-gray-800 rounded border border-gray-700 font-bold text-[10px] text-white">MASTERCARD</span>
            <span className="px-2 py-1 bg-gray-800 rounded border border-gray-700 font-bold text-[10px] text-white">ELO</span>
            <span className="px-2 py-1 bg-gray-800 rounded border border-gray-700 font-bold text-[10px] text-white">AMEX</span>
            <span className="px-2 py-1 bg-gray-800 rounded border border-gray-700 font-bold text-[10px] text-white">HIPERCARD</span>
          </div>
        </div>

        <div className="text-center md:text-right space-y-1">
          <p>© {currentYear} Petzora Ltda. Todos os direitos reservados. CNPJ: 12.345.678/0001-99</p>
          <p className="text-[10px] text-gray-500">Desenvolvido com tecnologia de ponta para sua segurança.</p>
        </div>

      </div>
    </footer>
  );
}
