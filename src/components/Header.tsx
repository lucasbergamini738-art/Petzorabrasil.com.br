import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  Heart, 
  ShoppingBag, 
  User, 
  Menu, 
  X, 
  HelpCircle, 
  Percent, 
  PhoneCall, 
  Sparkles,
  Lock,
  ChevronDown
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
}

export default function Header({
  cart,
  wishlist,
  activeUser,
  onOpenCart,
  onNavigate,
  onSelectProduct,
  onLoginClick,
  onAdminClick
}: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const isAdmin = !!(activeUser && activeUser.email?.toLowerCase().trim() === 'lucasbergaminipedrovalinhos@gmail.com');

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
    <header id="header-petzora" className="sticky top-0 z-40 w-full bg-white border-b border-gray-100 shadow-xs">
      
      {/* Top micro advertising header bar */}
      <div className="bg-gray-900 text-white py-2 text-[11px] font-bold text-center flex items-center justify-center space-x-1.5 px-4">
        <Sparkles size={12} className="text-orange-500 animate-bounce" />
        <span>Gatos em breve! Inicialmente focados na melhor curadoria para Cães.</span>
        <span className="hidden sm:inline text-gray-400">| Use o cupom <strong className="text-orange-500">PETZORA10</strong> e ganhe 10% OFF</span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          
          {/* Logo Section */}
          <div className="flex items-center shrink-0">
            <button 
              onClick={() => onNavigate('home')} 
              className="text-2xl font-black tracking-tight text-gray-900 flex items-center cursor-pointer focus:outline-none"
            >
              Pet<span className="text-orange-500 text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-orange-600">zora</span>
            </button>
          </div>

          {/* Center Column: Real-time Autocomplete Intelligent Search Bar */}
          <div ref={searchRef} className="hidden md:block flex-1 max-w-xl relative">
            <div className="relative">
              <input 
                type="text" 
                placeholder="Pesquise o que o seu pet precisa hoje..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                className="w-full bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-400 rounded-2xl py-2.5 pl-4 pr-11 text-xs focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-500 focus:outline-none transition-all duration-200"
              />
              <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-gray-400">
                <Search size={16} />
              </div>
            </div>

            {/* Smart Search Dropdown Popover */}
            {isSearchFocused && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-gray-100 shadow-2xl overflow-hidden z-50 p-4 space-y-4">
                
                {searchQuery.trim() === '' ? (
                  /* Initial suggestions when empty search is focused */
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Produtos sugeridos</h4>
                    <div className="space-y-2.5">
                      {suggestedProducts.map(p => (
                        <div 
                          key={p.id}
                          onClick={() => handleSearchResultClick(p)}
                          className="flex items-center space-x-3 p-1.5 hover:bg-gray-50 rounded-xl transition-all cursor-pointer"
                        >
                          <img src={p.images[0]} alt={p.name} className="w-8 h-8 rounded object-cover" referrerPolicy="no-referrer" />
                          <div className="text-xs">
                            <p className="font-bold text-gray-900 line-clamp-1">{p.name}</p>
                            <p className="text-blue-600 font-extrabold text-[11px]">R$ {p.price.toFixed(2).replace('.', ',')}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : searchedProducts.length > 0 ? (
                  /* List matched items in search */
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Resultados da busca</h4>
                    <div className="space-y-2.5">
                      {searchedProducts.map(p => (
                        <div 
                          key={p.id}
                          onClick={() => handleSearchResultClick(p)}
                          className="flex items-center space-x-3 p-1.5 hover:bg-gray-50 rounded-xl transition-all cursor-pointer"
                        >
                          <img src={p.images[0]} alt={p.name} className="w-8 h-8 rounded object-cover" referrerPolicy="no-referrer" />
                          <div className="text-xs">
                            <p className="font-bold text-gray-900 line-clamp-1">{p.name}</p>
                            <p className="text-blue-600 font-extrabold text-[11px]">R$ {p.price.toFixed(2).replace('.', ',')}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Visual state for NO results */
                  <div className="py-4 text-center text-xs text-gray-500">
                    Nenhum produto encontrado para "<strong>{searchQuery}</strong>". <br />
                    Tente buscar por "escova" ou "brinquedo".
                  </div>
                )}

              </div>
            )}
          </div>

          {/* Right Action Icons column */}
          <div className="flex items-center space-x-1 sm:space-x-3">
            
            {/* Wishlist triggers */}
            <button 
              onClick={() => onNavigate('conta-favoritos')}
              className="p-2.5 text-gray-600 hover:text-red-500 rounded-xl hover:bg-gray-50 relative cursor-pointer"
              title="Favoritos"
            >
              <Heart size={20} />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 h-4 w-4 bg-red-500 text-white rounded-full text-[9px] font-black flex items-center justify-center animate-pulse">
                  {wishlist.length}
                </span>
              )}
            </button>

            {/* Cart Indicators */}
            <button 
              onClick={onOpenCart}
              className="p-2.5 text-gray-600 hover:text-blue-600 rounded-xl hover:bg-gray-50 relative cursor-pointer"
              title="Meu Carrinho"
            >
              <ShoppingBag size={20} />
              {cartCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-4 w-4 bg-blue-600 text-white rounded-full text-[9px] font-black flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Member Menu Trigger */}
            <div className="relative">
              <button 
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center space-x-1 p-1.5 sm:p-2 border border-gray-200 rounded-2xl hover:border-blue-300 hover:bg-blue-50/20 transition-all cursor-pointer text-gray-700"
              >
                <div className="h-7 w-7 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-extrabold text-xs">
                  {activeUser ? activeUser.firstName[0] : <User size={15} />}
                </div>
                <span className="hidden sm:inline text-xs font-bold pl-0.5">{activeUser ? activeUser.firstName : 'Conta'}</span>
                <ChevronDown size={12} className="text-gray-400 shrink-0" />
              </button>

              {/* Account Dropdown popover menu */}
              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 bg-white rounded-2xl border border-gray-100 shadow-2xl p-2.5 w-48 z-50 text-xs">
                  {activeUser ? (
                    <div className="space-y-1">
                      <div className="px-3 py-2 border-b border-gray-100">
                        <p className="font-bold text-gray-900 leading-none">{activeUser.firstName} {activeUser.lastName}</p>
                        <p className="text-[9px] text-gray-400 mt-1 truncate">{activeUser.email}</p>
                      </div>
                      
                      <button 
                        onClick={() => { onNavigate('conta'); setIsUserMenuOpen(false); }}
                        className="w-full text-left p-2 hover:bg-gray-50 hover:text-blue-600 font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        Minha Conta
                      </button>
                      
                      {isAdmin && (
                        <button 
                          onClick={() => { onAdminClick(); setIsUserMenuOpen(false); }}
                          className="w-full text-left p-2 hover:bg-blue-50 text-blue-700 font-extrabold rounded-lg transition-colors cursor-pointer"
                        >
                          🛡️ Painel Admin
                        </button>
                      )}

                      <button 
                        onClick={() => { onLoginClick(); setIsUserMenuOpen(false); }}
                        className="w-full text-left p-2 hover:bg-red-50 text-red-500 font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        Sair da Conta
                      </button>
                    </div>
                  ) : (
                    <div className="p-2 space-y-2">
                      <p className="text-[10px] text-gray-400 text-center">Faça login para salvar seus pedidos e endereços.</p>
                      <button 
                        onClick={() => { onLoginClick(); setIsUserMenuOpen(false); }}
                        className="w-full bg-blue-600 hover:bg-orange-500 text-white font-bold py-2 rounded-xl transition-colors cursor-pointer text-center"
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
              className="md:hidden p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-50 rounded-xl cursor-pointer"
            >
              <Menu size={20} />
            </button>

          </div>

        </div>
      </div>

      {/* Center Row Bottom: Navigation Menu items */}
      <div className="hidden md:block border-t border-gray-50 bg-gray-50/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center space-x-8 h-12 text-xs font-bold text-gray-600">
            <button onClick={() => onNavigate('home')} className="hover:text-blue-600 cursor-pointer transition-colors">Início</button>
            <button onClick={() => onNavigate('shop')} className="hover:text-blue-600 cursor-pointer transition-colors">Produtos</button>
            <button onClick={() => onNavigate('cachorros')} className="hover:text-blue-600 cursor-pointer transition-colors text-blue-700 flex items-center space-x-1">
              <span>Cachorros</span>
              <span className="text-[10px]">🐶</span>
            </button>
            <span className="relative group cursor-not-allowed text-gray-400 flex items-center space-x-1" title="Disponível em breve!">
              <span>Gatos</span>
              <span className="text-[10px]">🐱</span>
              <span className="text-[8px] font-bold text-orange-600 bg-orange-100 border border-orange-200 px-1 py-0.2 rounded shrink-0">Em breve</span>
            </span>
            <button onClick={() => onNavigate('promocoes')} className="hover:text-blue-600 cursor-pointer transition-colors text-orange-600 flex items-center space-x-1">
              <Percent size={12} />
              <span>Promoções</span>
            </button>
            <button onClick={() => onNavigate('contato')} className="hover:text-blue-600 cursor-pointer transition-colors flex items-center space-x-1">
              <PhoneCall size={12} />
              <span>Contato</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Mobile Drawer Slide-in overlay menu */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div onClick={() => setIsMobileMenuOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-xs" />
          
          <div className="relative flex flex-col w-full max-w-xs bg-white h-full shadow-2xl p-6 border-r border-gray-100 text-xs">
            
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <span className="text-lg font-black text-gray-900">Pet<span className="text-orange-500">zora</span></span>
              <button 
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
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
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-2 pl-3 pr-9"
                />
                <button className="absolute inset-y-0 right-3 flex items-center text-gray-400">
                  <Search size={14} />
                </button>
              </div>

              {searchQuery.trim() !== '' && (
                <div className="bg-gray-50 rounded-xl p-2 border border-gray-100 mt-2 space-y-2 max-h-36 overflow-y-auto">
                  {searchedProducts.map(p => (
                    <div 
                      key={p.id}
                      onClick={() => { handleSearchResultClick(p); setIsMobileMenuOpen(false); }}
                      className="flex items-center space-x-2 p-1 hover:bg-white rounded cursor-pointer"
                    >
                      <img src={p.images[0]} alt={p.name} className="w-6 h-6 object-cover rounded" />
                      <span className="font-bold text-[10px] text-gray-800 truncate">{p.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile menu navigation link triggers */}
            <nav className="flex flex-col space-y-3.5 font-bold text-gray-600 flex-1">
              <button onClick={() => { onNavigate('home'); setIsMobileMenuOpen(false); }} className="text-left py-1 hover:text-blue-600 transition-colors">Início</button>
              <button onClick={() => { onNavigate('shop'); setIsMobileMenuOpen(false); }} className="text-left py-1 hover:text-blue-600 transition-colors">Produtos</button>
              <button onClick={() => { onNavigate('cachorros'); setIsMobileMenuOpen(false); }} className="text-left py-1 hover:text-blue-600 text-blue-700 transition-colors">Cachorros 🐶</button>
              
              <span className="text-gray-400 py-1 flex items-center justify-between">
                <span>Gatos 🐱</span>
                <span className="text-[8px] font-bold text-orange-600 bg-orange-100 px-1 py-0.2 rounded uppercase">Em breve</span>
              </span>

              <button onClick={() => { onNavigate('promocoes'); setIsMobileMenuOpen(false); }} className="text-left py-1 hover:text-blue-600 text-orange-600 transition-colors">Promoções %</button>
              <button onClick={() => { onNavigate('contato'); setIsMobileMenuOpen(false); }} className="text-left py-1 hover:text-blue-600 transition-colors">Fale Conosco</button>
              
              <div className="h-px bg-gray-100 my-4" />

              {isAdmin && (
                <button 
                  onClick={() => { onAdminClick(); setIsMobileMenuOpen(false); }}
                  className="text-left py-1 text-blue-700 font-extrabold flex items-center space-x-1"
                >
                  <span>🛡️ Painel Administrativo</span>
                </button>
              )}
            </nav>

            <div className="pt-4 border-t border-gray-100 flex items-center space-x-2 text-[10px] text-gray-400">
              <Lock size={12} className="text-green-500" />
              <span>Conexão SSL Segura</span>
            </div>

          </div>
        </div>
      )}

    </header>
  );
}
