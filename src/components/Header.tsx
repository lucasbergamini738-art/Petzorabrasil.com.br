import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  Heart, 
  ShoppingBag, 
  User, 
  Menu, 
  X, 
  Percent, 
  PhoneCall, 
  Sparkles,
  Lock,
  ChevronDown,
  PawPrint,
  Sun,
  Moon
} from 'lucide-react';
import { Product, CartItem } from '../types';
import { INITIAL_PRODUCTS } from '../data/products';

interface HeaderProps {
  cart: CartItem[];
  wishlist: string[];
  activeUser: any;
  onOpenCart: () => void;
  onNavigate: (page: string) => void;
  onSelectProduct: (product: Product) => void;
  onLoginClick: () => void;
  onAdminClick: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export default function Header({
  cart,
  wishlist,
  activeUser,
  onOpenCart,
  onNavigate,
  onSelectProduct,
  onLoginClick,
  onAdminClick,
  theme = 'light',
  onToggleTheme
}: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Display gate only: the admin routes are authorized server-side by the session.
  const isAdmin = activeUser?.role === 'admin';

  // Close search dropdown if click is outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter products for intelligent search dropdown
  const searchedProducts = searchQuery.trim() 
    ? INITIAL_PRODUCTS.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : [];

  const suggestedProducts = INITIAL_PRODUCTS.slice(0, 3);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const handleSearchResultClick = (product: Product) => {
    onSelectProduct(product);
    setSearchQuery('');
    setIsSearchFocused(false);
  };

  return (
    <header id="header-petzora" className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-100/80 shadow-xs transition-all">
      
      {/* Top micro announcement header bar */}
      <div className="bg-slate-950 text-white py-2 text-[11px] font-semibold text-center flex items-center justify-center space-x-2 px-4 tracking-wide">
        <span className="flex items-center space-x-1 text-amber-400 font-bold bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20 text-[10px]">
          <Sparkles size={11} className="animate-pulse" />
          <span>NOVIDADE</span>
        </span>
        <span className="text-slate-200">Gatos em breve! Curadoria premium focada em Cães.</span>
        <span className="hidden sm:inline text-slate-400">|</span>
        <span className="hidden sm:inline text-slate-300">
          Cupom de 10% OFF: <strong className="text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded font-mono font-bold">PETZORA10</strong>
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          
          {/* Logo Section */}
          <div className="flex items-center shrink-0">
            <button 
              onClick={() => onNavigate('home')} 
              className="group flex items-center space-x-2.5 cursor-pointer focus:outline-none"
            >
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform duration-300">
                <PawPrint size={20} className="transform group-hover:rotate-12 transition-transform duration-300" />
              </div>
              <span className="text-2xl font-black tracking-tight text-slate-900 flex items-center font-display">
                Pet<span className="text-orange-500">zora</span>
              </span>
            </button>
          </div>

          {/* Center Column: Real-time Autocomplete Intelligent Search Bar */}
          <div ref={searchRef} className="hidden md:block flex-1 max-w-xl relative">
            <div className="relative group">
              <input 
                type="text" 
                placeholder="Buscar rações, brinquedos, camas e acessórios para seu cão..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                className="w-full bg-slate-50/90 border border-slate-200/90 text-slate-900 placeholder-slate-400 rounded-2xl py-2.5 pl-4 pr-11 text-xs focus:bg-white focus:ring-3 focus:ring-blue-500/15 focus:border-blue-600 focus:outline-none transition-all duration-200 shadow-2xs"
              />
              <div className="absolute inset-y-0 right-3.5 flex items-center pointer-events-none text-slate-400 group-hover:text-blue-600 transition-colors">
                <Search size={16} />
              </div>
            </div>

            {/* Smart Search Dropdown Popover */}
            {isSearchFocused && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-slate-100 shadow-2xl overflow-hidden z-50 p-4 space-y-4 animate-in fade-in duration-200">
                
                {searchQuery.trim() === '' ? (
                  /* Initial suggestions when empty search is focused */
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Produtos em alta</h4>
                    <div className="space-y-2">
                      {suggestedProducts.map(p => (
                        <div 
                          key={p.id}
                          onClick={() => handleSearchResultClick(p)}
                          className="flex items-center space-x-3 p-2 hover:bg-slate-50 rounded-xl transition-all cursor-pointer group"
                        >
                          <img src={p.images[0]} alt={p.name} className="w-10 h-10 rounded-lg object-cover border border-slate-100" referrerPolicy="no-referrer" />
                          <div className="text-xs flex-1 min-w-0">
                            <p className="font-bold text-slate-900 line-clamp-1 group-hover:text-blue-600 transition-colors">{p.name}</p>
                            <p className="text-blue-600 font-extrabold text-[11px]">R$ {p.price.toFixed(2).replace('.', ',')}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : searchedProducts.length > 0 ? (
                  /* List matched items in search */
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Resultados da busca ({searchedProducts.length})</h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {searchedProducts.map(p => (
                        <div 
                          key={p.id}
                          onClick={() => handleSearchResultClick(p)}
                          className="flex items-center space-x-3 p-2 hover:bg-slate-50 rounded-xl transition-all cursor-pointer group"
                        >
                          <img src={p.images[0]} alt={p.name} className="w-10 h-10 rounded-lg object-cover border border-slate-100" referrerPolicy="no-referrer" />
                          <div className="text-xs flex-1 min-w-0">
                            <p className="font-bold text-slate-900 line-clamp-1 group-hover:text-blue-600 transition-colors">{p.name}</p>
                            <p className="text-blue-600 font-extrabold text-[11px]">R$ {p.price.toFixed(2).replace('.', ',')}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Visual state for NO results */
                  <div className="py-6 text-center text-xs text-slate-500 space-y-1">
                    <p className="font-semibold text-slate-700">Nenhum produto encontrado para "<strong>{searchQuery}</strong>".</p>
                    <p className="text-[11px] text-slate-400">Tente buscar por termos como "escova", "brinquedo" ou "cama".</p>
                  </div>
                )}

              </div>
            )}
          </div>

          {/* Right Action Icons column */}
          <div className="flex items-center space-x-1.5 sm:space-x-3">
            
            {/* Quick Theme Toggle in Header */}
            {onToggleTheme && (
              <button
                type="button"
                id="header-theme-toggle-btn"
                onClick={onToggleTheme}
                className="p-2.5 text-slate-600 hover:text-amber-500 rounded-xl hover:bg-slate-100/70 relative cursor-pointer transition-colors"
                title={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
              >
                {theme === 'dark' ? (
                  <Sun size={20} className="text-amber-400 fill-amber-400/20" />
                ) : (
                  <Moon size={20} className="text-slate-600 hover:text-blue-600" />
                )}
              </button>
            )}

            {/* Wishlist trigger */}
            <button 
              onClick={() => onNavigate('conta-favoritos')}
              className="p-2.5 text-slate-600 hover:text-red-500 rounded-xl hover:bg-slate-100/70 relative cursor-pointer transition-colors"
              title="Favoritos"
            >
              <Heart size={20} />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 h-4 w-4 bg-red-500 text-white rounded-full text-[9px] font-black flex items-center justify-center shadow-xs animate-in zoom-in duration-200">
                  {wishlist.length}
                </span>
              )}
            </button>

            {/* Cart Indicators */}
            <button 
              onClick={onOpenCart}
              className="p-2.5 text-slate-600 hover:text-blue-600 rounded-xl hover:bg-slate-100/70 relative cursor-pointer transition-colors"
              title="Meu Carrinho"
            >
              <ShoppingBag size={20} />
              {cartCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-4 w-4 bg-blue-600 text-white rounded-full text-[9px] font-black flex items-center justify-center shadow-xs animate-in zoom-in duration-200">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Member Menu Trigger */}
            <div className="relative">
              <button 
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center space-x-2 p-1.5 sm:py-2 sm:px-3 border border-slate-200 rounded-2xl hover:border-blue-300 hover:bg-blue-50/40 transition-all cursor-pointer text-slate-700 shadow-2xs"
              >
                <div className="h-7 w-7 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center font-extrabold text-xs shadow-2xs">
                  {activeUser ? activeUser.firstName[0] : <User size={15} />}
                </div>
                <span className="hidden sm:inline text-xs font-bold text-slate-800">{activeUser ? activeUser.firstName : 'Conta'}</span>
                <ChevronDown size={13} className="text-slate-400 shrink-0" />
              </button>

              {/* Account Dropdown popover menu */}
              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 bg-white rounded-2xl border border-slate-100 shadow-2xl p-2.5 w-52 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                  {activeUser ? (
                    <div className="space-y-1">
                      <div className="px-3 py-2.5 border-b border-slate-100 bg-slate-50/50 rounded-xl mb-1">
                        <p className="font-bold text-slate-900 leading-none">{activeUser.firstName} {activeUser.lastName}</p>
                        <p className="text-[10px] text-slate-400 mt-1 truncate font-medium">{activeUser.email}</p>
                      </div>
                      
                      <button 
                        onClick={() => { onNavigate('conta'); setIsUserMenuOpen(false); }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 hover:text-blue-600 font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        📦 Meus Pedidos & Rastreio
                      </button>

                      <button 
                        onClick={() => { onNavigate('conta-favoritos'); setIsUserMenuOpen(false); }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 hover:text-red-500 font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        ❤️ Meus Favoritos ({wishlist.length})
                      </button>
                      
                      {isAdmin && (
                        <button 
                          onClick={() => { onAdminClick(); setIsUserMenuOpen(false); }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 text-blue-700 font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          🛡️ Painel Admin
                        </button>
                      )}

                      <div className="h-px bg-slate-100 my-1" />

                      <button 
                        onClick={() => { onLoginClick(); setIsUserMenuOpen(false); }}
                        className="w-full text-left px-3 py-2 hover:bg-red-50 text-red-600 font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        Sair da Conta
                      </button>
                    </div>
                  ) : (
                    <div className="p-3 space-y-3">
                      <p className="text-[11px] text-slate-500 text-center font-medium">Acesse seus pedidos, favoritos e endereços salvos.</p>
                      <button 
                        onClick={() => { onLoginClick(); setIsUserMenuOpen(false); }}
                        className="w-full bg-blue-600 hover:bg-orange-500 text-white font-bold py-2.5 rounded-xl transition-colors cursor-pointer text-center text-xs shadow-sm shadow-blue-600/20"
                      >
                        Entrar / Cadastrar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile menu trigger button */}
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2.5 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors"
            >
              <Menu size={20} />
            </button>

          </div>

        </div>
      </div>

      {/* Center Row Bottom: Navigation Menu items */}
      <div className="hidden md:block border-t border-slate-100 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center space-x-8 h-12 text-xs font-bold text-slate-600">
            <button onClick={() => onNavigate('home')} className="hover:text-blue-600 cursor-pointer transition-colors py-1">Início</button>
            <button onClick={() => onNavigate('shop')} className="hover:text-blue-600 cursor-pointer transition-colors py-1">Todos os Produtos</button>
            <button onClick={() => onNavigate('cachorros')} className="hover:text-blue-600 cursor-pointer transition-colors text-blue-700 flex items-center space-x-1 py-1">
              <span>Cachorros</span>
              <span className="text-[11px]">🐶</span>
            </button>
            <span className="relative group cursor-not-allowed text-slate-400 flex items-center space-x-1.5 py-1" title="Disponível em breve!">
              <span>Gatos</span>
              <span className="text-[11px]">🐱</span>
              <span className="text-[9px] font-bold text-orange-600 bg-orange-100/80 border border-orange-200 px-1.5 py-0.2 rounded-full shrink-0">Em breve</span>
            </span>
            <button onClick={() => onNavigate('promocoes')} className="hover:text-orange-600 cursor-pointer transition-colors text-orange-600 flex items-center space-x-1 py-1 font-extrabold">
              <Percent size={13} />
              <span>Promoções</span>
            </button>
            <button onClick={() => onNavigate('contato')} className="hover:text-blue-600 cursor-pointer transition-colors flex items-center space-x-1 py-1">
              <PhoneCall size={13} />
              <span>Contato & Suporte</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Mobile Drawer Slide-in overlay menu */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div onClick={() => setIsMobileMenuOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" />
          
          <div className="relative flex flex-col w-full max-w-xs bg-white h-full shadow-2xl p-6 border-r border-slate-100 text-xs animate-in slide-in-from-left duration-300">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div 
                onClick={() => { onNavigate('home'); setIsMobileMenuOpen(false); }}
                className="flex items-center space-x-2 cursor-pointer"
              >
                <div className="h-8 w-8 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                  <PawPrint size={16} />
                </div>
                <span className="text-xl font-black text-slate-900 font-display">Pet<span className="text-orange-500">zora</span></span>
              </div>
              <button 
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Mobile search bar inside drawer */}
            <div className="py-4">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Pesquisar produtos..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-3.5 pr-9 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <button className="absolute inset-y-0 right-3 flex items-center text-slate-400">
                  <Search size={14} />
                </button>
              </div>

              {searchQuery.trim() !== '' && (
                <div className="bg-slate-50 rounded-xl p-2 border border-slate-100 mt-2 space-y-2 max-h-40 overflow-y-auto">
                  {searchedProducts.map(p => (
                    <div 
                      key={p.id}
                      onClick={() => { handleSearchResultClick(p); setIsMobileMenuOpen(false); }}
                      className="flex items-center space-x-2 p-1.5 hover:bg-white rounded-lg cursor-pointer"
                    >
                      <img src={p.images[0]} alt={p.name} className="w-7 h-7 object-cover rounded-md" />
                      <span className="font-bold text-[11px] text-slate-800 truncate">{p.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile menu navigation link triggers */}
            <nav className="flex flex-col space-y-2 font-bold text-slate-700 flex-1">
              <button onClick={() => { onNavigate('home'); setIsMobileMenuOpen(false); }} className="text-left p-2.5 rounded-xl hover:bg-slate-50 transition-colors">Início</button>
              <button onClick={() => { onNavigate('shop'); setIsMobileMenuOpen(false); }} className="text-left p-2.5 rounded-xl hover:bg-slate-50 transition-colors">Todos os Produtos</button>
              <button onClick={() => { onNavigate('cachorros'); setIsMobileMenuOpen(false); }} className="text-left p-2.5 rounded-xl hover:bg-blue-50 text-blue-700 transition-colors">Cachorros 🐶</button>
              
              <span className="text-slate-400 p-2.5 flex items-center justify-between">
                <span>Gatos 🐱</span>
                <span className="text-[9px] font-bold text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full uppercase">Em breve</span>
              </span>

              <button onClick={() => { onNavigate('promocoes'); setIsMobileMenuOpen(false); }} className="text-left p-2.5 rounded-xl hover:bg-orange-50 text-orange-600 transition-colors">Promoções %</button>
              <button onClick={() => { onNavigate('contato'); setIsMobileMenuOpen(false); }} className="text-left p-2.5 rounded-xl hover:bg-slate-50 transition-colors">Fale Conosco / Suporte</button>
              
              <div className="h-px bg-slate-100 my-2" />

              {isAdmin && (
                <button 
                  onClick={() => { onAdminClick(); setIsMobileMenuOpen(false); }}
                  className="text-left p-2.5 rounded-xl bg-blue-50 text-blue-700 font-bold flex items-center space-x-1.5"
                >
                  <span>🛡️ Painel Administrativo</span>
                </button>
              )}
            </nav>

            <div className="pt-4 border-t border-slate-100 flex items-center space-x-2 text-[11px] text-slate-400 font-medium">
              <Lock size={13} className="text-emerald-500" />
              <span>Checkout e Dados 100% Criptografados</span>
            </div>

          </div>
        </div>
      )}

    </header>
  );
}

