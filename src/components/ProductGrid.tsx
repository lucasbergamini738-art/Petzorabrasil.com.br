import React, { useState, useMemo } from 'react';
import { motion, Variants, AnimatePresence } from 'motion/react';
import { SlidersHorizontal, ArrowUpDown, RefreshCw, X, ShieldCheck, Sparkles } from 'lucide-react';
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

// Framer Motion Variants for Staggered Fade-in on Scroll
export const containerVariants: Variants = {
  hidden: { 
    opacity: 0 
  },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

export const itemVariants: Variants = {
  hidden: { 
    opacity: 0, 
    y: 32, 
    scale: 0.95 
  },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { 
      duration: 0.55, 
      ease: [0.22, 1, 0.36, 1] 
    } 
  },
};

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
        result.sort((a, b) => b.reviewCount - a.reviewCount);
        break;
      default:
        break;
    }

    return result;
  }, [products, activeCategory, maxPrice, selectedTag, sortBy]);

  return (
    <div id="product-grid-root" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* Top filter bar header summary */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.45 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-8"
      >
        <div>
          <div className="flex items-center space-x-2">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600 animate-pulse" />
            <h2 className="text-2xl font-black text-slate-900 tracking-tight font-display">
              {activeCategory === 'all' && 'Catálogo Completo'}
              {activeCategory === 'dog' && 'Coleção Especial para Cães 🐶'}
              {activeCategory === 'cat' && 'Linha para Gatos 🐱 (Em Breve)'}
              {activeCategory === 'promo' && 'Ofertas Especiais & Descontos 🏷️'}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-normal">Exibindo {processedProducts.length} itens com envio imediato e nota fiscal.</p>
        </div>

        {/* Sorting controls and mobile filter togglers */}
        <div className="flex items-center gap-2.5 self-start md:self-auto text-xs">
          
          <button
            onClick={() => setShowMobileFilters(!showMobileFilters)}
            className="md:hidden flex items-center space-x-2 bg-white border border-slate-200 px-4 py-2.5 rounded-2xl text-slate-700 font-bold hover:bg-slate-50 cursor-pointer shadow-2xs"
          >
            <SlidersHorizontal size={14} className="text-blue-600" />
            <span>Filtros ({processedProducts.length})</span>
          </button>

          <div className="flex items-center space-x-2 bg-white border border-slate-200 px-3.5 py-2 rounded-2xl text-slate-700 font-bold shadow-2xs hover:border-slate-300 transition-colors">
            <ArrowUpDown size={14} className="text-slate-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-transparent focus:outline-none cursor-pointer text-xs font-semibold text-slate-800 pr-1"
            >
              <option value="relevance">Mais Relevantes</option>
              <option value="price-asc">Menor Preço</option>
              <option value="price-desc">Maior Preço</option>
              <option value="rating">Melhor Avaliados</option>
              <option value="sales">Mais Vendidos</option>
            </select>
          </div>

        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        
        {/* Desktop Sidebar filter menu */}
        <motion.aside 
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="hidden md:block md:col-span-3 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6"
        >
          
          {/* Header clear */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="font-extrabold text-xs text-slate-900 flex items-center space-x-2">
              <SlidersHorizontal size={14} className="text-blue-600" />
              <span>Filtros do Catálogo</span>
            </span>
            <button
              onClick={handleResetFilters}
              className="text-[11px] font-bold text-blue-600 hover:text-orange-500 flex items-center space-x-1 transition-colors cursor-pointer"
            >
              <RefreshCw size={11} />
              <span>Limpar</span>
            </button>
          </div>

          {/* Subcategory selection triggers */}
          <div className="space-y-2 text-xs">
            <p className="font-extrabold text-slate-400 uppercase text-[10px] tracking-wider">Espécies & Ofertas</p>
            <div className="flex flex-col space-y-1 font-semibold text-slate-600">
              <button
                onClick={() => setActiveCategory('all')}
                className={`text-left px-3 py-2.5 rounded-xl cursor-pointer transition-all ${activeCategory === 'all' ? 'bg-blue-50 text-blue-700 font-bold shadow-2xs' : 'hover:bg-slate-50'}`}
              >
                Todos os Produtos 🐾
              </button>
              <button
                onClick={() => setActiveCategory('dog')}
                className={`text-left px-3 py-2.5 rounded-xl cursor-pointer transition-all ${activeCategory === 'dog' ? 'bg-blue-50 text-blue-700 font-bold shadow-2xs' : 'hover:bg-slate-50'}`}
              >
                Cachorros 🐶
              </button>
              <button
                onClick={() => setActiveCategory('cat')}
                className={`text-left px-3 py-2.5 rounded-xl cursor-pointer transition-all ${activeCategory === 'cat' ? 'bg-blue-50 text-blue-700 font-bold shadow-2xs' : 'hover:bg-slate-50'}`}
              >
                Gatos 🐱 (Em Breve)
              </button>
              <button
                onClick={() => setActiveCategory('promo')}
                className={`text-left px-3 py-2.5 rounded-xl cursor-pointer transition-all ${activeCategory === 'promo' ? 'bg-orange-50 text-orange-700 font-bold shadow-2xs' : 'hover:bg-slate-50'}`}
              >
                Promoções % 🏷️
              </button>
            </div>
          </div>

          {/* Max Pricing limit slider */}
          <div className="space-y-3 text-xs border-t border-slate-100 pt-4">
            <div className="flex justify-between items-center font-bold">
              <span className="font-extrabold text-slate-400 uppercase text-[10px] tracking-wider">Faixa de Preço</span>
              <span className="text-blue-600 font-black font-mono">Até R$ {maxPrice}</span>
            </div>
            <input 
              type="range" 
              min={15}
              max={300}
              step={5}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full cursor-pointer accent-blue-600 h-1.5 bg-slate-100 rounded-lg"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-semibold font-mono">
              <span>R$ 15</span>
              <span>R$ 300</span>
            </div>
          </div>

          {/* Tag filters selector */}
          <div className="space-y-2 text-xs border-t border-slate-100 pt-4">
            <p className="font-extrabold text-slate-400 uppercase text-[10px] tracking-wider">Destaques</p>
            <div className="flex flex-wrap gap-1.5">
              {availableTags.map((t) => (
                <button
                  key={t}
                  onClick={() => setSelectedTag(t)}
                  className={`px-3 py-1.5 rounded-full font-bold text-[10px] transition-all cursor-pointer ${
                    selectedTag === t 
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-2xs' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t === 'all' ? 'Ver Todos' : t}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center space-x-2 text-[11px] text-slate-400 font-medium leading-tight">
            <ShieldCheck className="text-emerald-500 shrink-0" size={16} />
            <span>Garantia de Troca Fácil em até 7 dias após o recebimento.</span>
          </div>

        </motion.aside>

        {/* Mobile slide-out filters drawer overlay */}
        {showMobileFilters && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div onClick={() => setShowMobileFilters(false)} className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" />
            
            <div className="relative flex flex-col w-full max-w-xs bg-white h-full shadow-2xl p-6 overflow-y-auto space-y-6 text-xs animate-in slide-in-from-left duration-300">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="font-bold text-sm text-slate-900">Filtros</span>
                <button onClick={() => setShowMobileFilters(false)} className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3">
                <p className="font-black text-slate-400 uppercase text-[10px]">Categoria</p>
                <div className="flex flex-col space-y-1 font-bold text-slate-600">
                  {['all', 'dog', 'cat', 'promo'].map((c) => (
                    <button
                      key={c}
                      onClick={() => { setActiveCategory(c as any); setShowMobileFilters(false); }}
                      className={`text-left p-2.5 rounded-xl ${activeCategory === c ? 'bg-blue-50 text-blue-700 font-black' : ''}`}
                    >
                      {c === 'all' && 'Todos os Pets 🐾'}
                      {c === 'dog' && 'Cachorros 🐶'}
                      {c === 'cat' && 'Gatos 🐱 (Em Breve)'}
                      {c === 'promo' && 'Promoções % 🏷️'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div className="flex justify-between items-center font-bold">
                  <span className="text-slate-400 text-[10px] uppercase">Preço Máximo</span>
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
                className="w-full bg-slate-100 text-slate-700 font-bold py-3 rounded-xl transition-colors text-center cursor-pointer hover:bg-slate-200"
              >
                Limpar Todos os Filtros
              </button>
            </div>
          </div>
        )}

        {/* Right side catalog main columns */}
        <main className="md:col-span-9">
          {processedProducts.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-16 text-center border-2 border-dashed border-slate-200 rounded-3xl space-y-4 bg-slate-50/50"
            >
              <span className="text-4xl">🔍</span>
              <div>
                <h3 className="font-bold text-sm text-slate-900">Nenhum produto encontrado com os filtros atuais</h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1 leading-relaxed">
                  Tente aumentar a faixa de preço ou selecionar outra categoria.
                </p>
              </div>
              <button
                onClick={handleResetFilters}
                className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2.5 px-6 rounded-xl transition-colors cursor-pointer shadow-sm"
              >
                Restaurar Filtros
              </button>
            </motion.div>
          ) : (
            <motion.div 
              key={`grid-${activeCategory}-${sortBy}-${selectedTag}-${maxPrice}`}
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-40px' }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {processedProducts.map((product, idx) => (
                <ProductCard 
                  key={product.id}
                  product={product}
                  index={idx}
                  variants={itemVariants}
                  onSelect={onSelectProduct}
                  onAddToCart={(prod, e) => { e.stopPropagation(); onAddToCart(prod, 1); }}
                  onToggleWishlist={(id, e) => { e.stopPropagation(); onToggleWishlist(id); }}
                  isWishlisted={wishlist.includes(product.id)}
                />
              ))}
            </motion.div>
          )}
        </main>

      </div>
    </div>
  );
}
