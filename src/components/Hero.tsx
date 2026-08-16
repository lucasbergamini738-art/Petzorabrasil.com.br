import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

interface HeroProps {
  onShopNow: () => void;
  onExplore: () => void;
}

export default function Hero({ onShopNow, onExplore }: HeroProps) {
  return (
    <section id="hero-petzora" className="relative overflow-hidden bg-gradient-to-r from-blue-50 via-white to-orange-50/50 py-16 sm:py-24 border-b border-gray-100">
      
      {/* Absolute decorative background blobs */}
      <div className="absolute top-0 right-0 -z-10 h-96 w-96 rounded-full bg-blue-200/20 blur-3xl" />
      <div className="absolute bottom-0 left-0 -z-10 h-72 w-72 rounded-full bg-orange-200/20 blur-3xl" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        {/* Left text column */}
        <div className="lg:col-span-7 space-y-6 text-left">
          
          <div className="inline-flex items-center space-x-2 bg-blue-100/60 border border-blue-200/50 px-3.5 py-1.5 rounded-full text-blue-700 text-xs font-semibold tracking-wide">
            <Sparkles size={14} className="text-blue-600 animate-pulse" />
            <span>EXCLUSIVO: FRETE GRÁTIS</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 tracking-tight leading-tight">
              O melhor para quem <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-orange-500">
                faz parte da família.
              </span>
            </h1>
            <p className="text-base sm:text-lg text-gray-600 max-w-xl leading-relaxed">
              Produtos selecionados para proporcionar conforto, diversão e bem-estar ao seu melhor amigo. Qualidade e carinho em cada detalhe.
            </p>
          </div>

          {/* Call to Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
            <button
              onClick={onShopNow}
              className="inline-flex items-center justify-center space-x-2 bg-blue-600 hover:bg-orange-500 text-white font-bold text-sm px-8 py-4 rounded-xl shadow-lg shadow-blue-600/20 hover:shadow-orange-500/20 transition-all duration-300 transform hover:-translate-y-0.5 cursor-pointer"
            >
              <span>Comprar Agora</span>
              <ArrowRight size={16} />
            </button>
            <button
              onClick={onExplore}
              className="inline-flex items-center justify-center bg-white hover:bg-gray-50 text-gray-800 font-bold text-sm px-8 py-4 rounded-xl border border-gray-200 shadow-sm hover:border-gray-300 transition-all duration-300 cursor-pointer"
            >
              Ver Produtos
            </button>
          </div>

          {/* Social Proof */}
          <div className="pt-6 border-t border-gray-100 flex items-center space-x-6">
            <div className="flex -space-x-2">
              <img className="h-9 w-9 rounded-full ring-2 ring-white object-cover" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80" alt="Cliente 1" referrerPolicy="no-referrer" />
              <img className="h-9 w-9 rounded-full ring-2 ring-white object-cover" src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80" alt="Cliente 2" referrerPolicy="no-referrer" />
              <img className="h-9 w-9 rounded-full ring-2 ring-white object-cover" src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80" alt="Cliente 3" referrerPolicy="no-referrer" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">+10.000 Pets Felizes</p>
              <p className="text-[11px] text-gray-500">Avaliação ⭐ 4.9/5 estrelas no Brasil</p>
            </div>
          </div>

        </div>

        {/* Right image column */}
        <div className="lg:col-span-5 relative">
          <div className="relative mx-auto max-w-md lg:max-w-none">
            
            {/* Outer Decorative Rings */}
            <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-blue-600/10 to-orange-500/10 -z-10" />
            
            {/* Main Visual */}
            <div className="overflow-hidden rounded-[2rem] border-4 border-white shadow-2xl relative aspect-square">
              <img 
                src="https://images.unsplash.com/photo-1534361960057-19889db9621e?auto=format&fit=crop&w=800&q=80" 
                alt="Cachorro feliz sorrindo" 
                className="h-full w-full object-cover transform hover:scale-105 transition-transform duration-700 ease-out"
                referrerPolicy="no-referrer"
              />
              {/* Floating review card */}
              <div className="absolute bottom-5 left-5 right-5 bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-white/40 flex items-center space-x-3">
                <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold shrink-0">
                  🐾
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">"Meu pet amou os brinquedos!"</p>
                  <p className="text-[10px] text-gray-500">Patrícia R., tutora do Pipoca 🐶</p>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}
