import React, { useState, useMemo } from 'react';
import { SlidersHorizontal, ArrowUpDown, RefreshCw, X, ShieldCheck } from 'lucide-react';
import { Product } from '../types';
import ProductCard from './ProductCard';

interface ProductGridProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, qty: number) => void;
  onToggleWishlist: (productId: string) => void;
  wishlist: string[];
  categoryFilter?: 'all' | 'dog' | 'cat' | 'promo';
}

type SortOption = 'relevance' | 'price-asc' | 'price-desc' | 'rating' | 'sales';

export default function ProductGrid({
  products,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  wishlist,
  categoryFilter = 'all'
}: ProductGridProps) {
  
  // Local states
  const [activeCategory, setActiveCategory] = useState<'all' | 'dog' | 'cat' | 'promo'>(categoryFilter);
  const [sortBy, setSortBy] = useState<SortOption>('relevance');
  
  // Price Range limits filter
  const [maxPrice, setMaxPrice] = useState<number>(300);
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Sync category state with prop trigger changes
  React.useEffect(() => {
    setActiveCategory(categoryFilter);
  }, [categoryFilter]);

  // Compute available product tags dynamically
  const availableTags = useMemo(() => {
    const tags = new Set<string>();
    products.forEach(p => {
      if (p.tag) tags.add(p.tag);
    });
    return ['all', ...Array.from(tags)];
  }, [products]);

  // Clean filters reset
  const handleResetFilters = () => {
    setActiveCategory('all');
    setMaxPrice(300);
    setSelectedTag('all');
    setSortBy('relevance');
  };

  // Perform filtering & sorting computations
  const processedProducts = useMemo(() => {
    let result = [...products];

    // 1. Filter by category
    if (activeCategory === 'dog') {
      result = result.filter(p => p.category === 'dog');
    } else if (activeCategory === 'cat') {
      result = result.filter(p => p.category === 'cat');
    } else if (activeCategory === 'promo') {
      result = result.filter(p => p.originalPrice && p.originalPrice > p.price);
    }

    // 2. Filter by max price
    result = result.filter(p => p.price <= maxPrice);

    // 3. Filter by tags
    if (selectedTag !== 'all') {
      result = result.filter(p => p.tag === selectedTag);
    }

    // 4. Sorting algorithm
    switch (sortBy) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
      case 'sales':
        // simulate best sellers by reviewing count
        result.sort((a, b) => b.reviewCount - a.reviewCount);
        break;
      default:
        // default logical relevance (ID based sorting)
        break;
    }

    return result;
  }, [products, activeCategory, maxPrice, selectedTag, sortBy]);

  return (
    <div id="product-grid-root" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      
      {/* Top filter bar header summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-5 mb-8">
        <div>
          <h2 className="text-xl font-black text-gray-900 tracking-tight font-display">
            {activeCategory === 'all' && 'Todos os Produtos'}
            {activeCategory === 'dog' && 'Linha para Cães 🐶'}
            {activeCategory === 'cat' && 'Linha para Gatos 🐱'}
            {activeCategory === 'promo' && 'Ofertas Especiais e Promoções 🏷️'}
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">Mostrando {processedProducts.length} itens premium selecionados.</p>
        </div>

        {/* Sorting controls and mobile filter togglers */}
        <div className="flex items-center gap-3 self-start md:self-auto text-xs">
          
          <button
            onClick={() => setShowMobileFilters(!showMobileFilters)}
            className="md:hidden flex items-center space-x-1.5 bg-gray-100 px-3.5 py-2 rounded-xl text-gray-700 font-bold hover:bg-gray-200 cursor-pointer"
          >
            <SlidersHorizontal size={13} />
            <span>Filtros</span>
          </button>

          <div className="flex items-center space-x-2 bg-white border border-gray-200 px-3 py-1.5 rounded-xl text-gray-600 font-bold">
            <ArrowUpDown size={13} className="text-gray-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="relevance">Mais Relevantes</option>
              <option value="price-asc">Menor Preço</option>
              <option value="price-desc">Maior Preço</option>
              <option value="rating">Melhor Avaliados</option>
              <option value="sales">Mais Vendidos</option>
            </select>
          </div>

        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        
        {/* Desktop Sidebar filter menu */}
        <aside className="hidden md:block md:col-span-3 bg-white p-5 rounded-2xl border border-gray-100 space-y-6">
          
          {/* Header clear */}
          <div className="flex items-center justify-between border-b border-gray-50 pb-3">
            <span className="font-bold text-xs text-gray-900 flex items-center space-x-1.5">
              <SlidersHorizontal size={14} className="text-gray-400" />
              <span>Filtrar Produtos</span>
            </span>
            <button
              onClick={handleResetFilters}
              className="text-[10px] font-bold text-blue-600 hover:text-orange-500 flex items-center space-x-1 transition-colors cursor-pointer"
            >
              <RefreshCw size={10} />
              <span>Limpar</span>
            </button>
          </div>

          {/* Subcategory selection triggers */}
          <div className="space-y-2 text-xs">
            <p className="font-extrabold text-gray-900 uppercase text-[10px] tracking-wider text-gray-400">Categoria</p>
            <div className="flex flex-col space-y-1 font-bold text-gray-600">
              <button
                onClick={() => setActiveCategory('all')}
                className={`text-left p-2 rounded-lg cursor-pointer transition-all ${activeCategory === 'all' ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50'}`}
              >
                Todos os Pets 🐾
              </button>
              <button
                onClick={() => setActiveCategory('dog')}
                className={`text-left p-2 rounded-lg cursor-pointer transition-all ${activeCategory === 'dog' ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50'}`}
              >
                Cachorros 🐶
              </button>
              <button
                onClick={() => setActiveCategory('cat')}
                className={`text-left p-2 rounded-lg cursor-pointer transition-all ${activeCategory === 'cat' ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50'}`}
              >
                Gatos (Em Breve) 🐱
              </button>
              <button
                onClick={() => setActiveCategory('promo')}
                className={`text-left p-2 rounded-lg cursor-pointer transition-all ${activeCategory === 'promo' ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50'}`}
              >
                Promoções % 🏷️
              </button>
            </div>
          </div>

          {/* Max Pricing limit slider */}
          <div className="space-y-3 text-xs border-t border-gray-50 pt-4">
            <div className="flex justify-between items-center font-bold">
              <span className="font-extrabold text-gray-900 uppercase text-[10px] tracking-wider text-gray-400">Preço Máximo</span>
              <span className="text-blue-600 font-extrabold">R$ {maxPrice}</span>
            </div>
            <input 
              type="range" 
              min={15}
              max={300}
              step={5}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full cursor-pointer accent-blue-600"
            />
            <div className="flex justify-between text-[10px] text-gray-400 font-semibold">
              <span>R$ 15</span>
              <span>R$ 300</span>
            </div>
          </div>

          {/* Tag filters selector */}
          <div className="space-y-2 text-xs border-t border-gray-50 pt-4">
            <p className="font-extrabold text-gray-900 uppercase text-[10px] tracking-wider text-gray-400">Destaques</p>
            <div className="flex flex-wrap gap-1.5">
              {availableTags.map((t) => (
                <button
                  key={t}
                  onClick={() => setSelectedTag(t)}
                  className={`px-3 py-1.5 rounded-full font-bold text-[10px] transition-all cursor-pointer ${
                    selectedTag === t 
                      ? 'bg-orange-500 text-white' 
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {t === 'all' ? 'Ver Todos' : t}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-gray-50 flex items-center space-x-2 text-[10px] text-gray-400 font-semibold leading-tight">
            <ShieldCheck className="text-green-500 shrink-0" size={14} />
            <span>Curadoria Premium e Segurança Petzora Homologada.</span>
          </div>

        </aside>

        {/* Mobile slide-out filters drawer overlay */}
        {showMobileFilters && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div onClick={() => setShowMobileFilters(false)} className="fixed inset-0 bg-black/50 backdrop-blur-xs" />
            
            <div className="relative flex flex-col w-full max-w-xs bg-white h-full shadow-2xl p-6 overflow-y-auto space-y-6 text-xs">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <span className="font-bold text-sm text-gray-900">Filtros</span>
                <button onClick={() => setShowMobileFilters(false)} className="p-1 text-gray-400 hover:text-gray-900">
                  <X size={18} />
                </button>
              </div>

              {/* Duplicate of mobile sidebar elements */}
              <div className="space-y-3">
                <p className="font-black text-gray-400 uppercase text-[10px]">Categoria</p>
                <div className="flex flex-col space-y-1 font-bold text-gray-600">
                  {['all', 'dog', 'cat', 'promo'].map((c) => (
                    <button
                      key={c}
                      onClick={() => { setActiveCategory(c as any); setShowMobileFilters(false); }}
                      className={`text-left p-2.5 rounded-xl ${activeCategory === c ? 'bg-blue-50 text-blue-700 font-black' : ''}`}
                    >
                      {c === 'all' && 'Todos os Pets 🐾'}
                      {c === 'dog' && 'Cachorros 🐶'}
                      {c === 'cat' && 'Gatos (Em Breve) 🐱'}
                      {c === 'promo' && 'Promoções % 🏷️'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 border-t border-gray-100 pt-4">
                <div className="flex justify-between items-center font-bold">
                  <span className="text-gray-400 text-[10px] uppercase">Preço Máximo</span>
                  <span className="text-blue-600 font-black">R$ {maxPrice}</span>
                </div>
                <input 
                  type="range" 
                  min={15}
                  max={300}
                  step={5}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <button
                onClick={() => { handleResetFilters(); setShowMobileFilters(false); }}
                className="w-full bg-gray-100 text-gray-700 font-bold py-2.5 rounded-xl transition-colors text-center cursor-pointer"
              >
                Limpar Todos os Filtros
              </button>
            </div>
          </div>
        )}

        {/* Right side catalog main columns */}
        <main className="md:col-span-9">
          {processedProducts.length === 0 ? (
            <div className="p-16 text-center border border-dashed border-gray-100 rounded-3xl space-y-4">
              <span className="text-4xl">🔍</span>
              <div>
                <h3 className="font-bold text-sm text-gray-900">Nenhum produto corresponde aos filtros</h3>
                <p className="text-xs text-gray-400 max-w-xs mx-auto mt-1 leading-relaxed">
                  Tente aumentar o limite de preço máximo ou escolher outra categoria para ver produtos premium disponíveis.
                </p>
              </div>
              <button
                onClick={handleResetFilters}
                className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2 px-5 rounded-xl transition-colors cursor-pointer shadow-sm"
              >
                Restaurar Catálogo Geral
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {processedProducts.map((product) => (
                <ProductCard 
                  key={product.id}
                  product={product}
                  onSelect={onSelectProduct}
                  onAddToCart={(prod, e) => { e.stopPropagation(); onAddToCart(prod, 1); }}
                  onToggleWishlist={(id, e) => { e.stopPropagation(); onToggleWishlist(id); }}
                  isWishlisted={wishlist.includes(product.id)}
                />
              ))}
            </div>
          )}
        </main>

      </div>
    </div>
  );
}
