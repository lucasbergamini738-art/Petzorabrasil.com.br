import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Star, 
  Heart, 
  Share2, 
  ChevronRight, 
  Plus, 
  Minus, 
  Check, 
  Info, 
  HelpCircle, 
  ArrowLeft,
  ThumbsUp,
  MessageCircle,
  Copy,
  CheckCircle,
  Sparkles,
  ShoppingBag
} from 'lucide-react';
import { Product, Review } from '../types';
import { INITIAL_PRODUCTS, MOCK_REVIEWS } from '../data/products';

interface ProductDetailProps {
  product: Product;
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, qty: number) => void;
  onBuyNow: (product: Product, qty: number) => void;
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onShowNotification: (msg: string, type?: 'success' | 'info') => void;
}

export default function ProductDetail({
  product,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onBack,
  onSelectProduct,
  onShowNotification
}: ProductDetailProps) {
  const [activeImage, setActiveImage] = useState(product.images && product.images[0] ? product.images[0] : '');
  const [zoomStyle, setZoomStyle] = useState<React.CSSProperties>({ display: 'none' });
  const [quantity, setQuantity] = useState(1);

  // Sync active image when product changes
  React.useEffect(() => {
    if (product && Array.isArray(product.images) && product.images.length > 0) {
      setActiveImage(product.images[0]);
    } else {
      setActiveImage('https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80');
    }
  }, [product?.id, product?.images]);
  const [activeTab, setActiveTab] = useState<'details' | 'specifications' | 'faq'>('details');
  const [showShareModal, setShowShareModal] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  // Track scroll position to reveal sticky buy bar
  useEffect(() => {
    const handleScroll = () => {
      setShowStickyBar(window.scrollY > 420);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  // Custom Reviews State (stored locally to allow adding new ones)
  const [reviews, setReviews] = useState<Review[]>(MOCK_REVIEWS[product.id] || []);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '', userName: '' });
  const [showAddReviewForm, setShowAddReviewForm] = useState(false);

  const isWishlisted = wishlist.includes(product.id);

  // Filter similar products
  const similarProducts = INITIAL_PRODUCTS.filter(p => p.id !== product.id).slice(0, 3);

  // Handle image zoom mouse tracker
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    const currentImg = activeImage || (product.images && product.images[0]) || 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80';
    setZoomStyle({
      display: 'block',
      backgroundImage: `url(${currentImg})`,
      backgroundPosition: `${x}% ${y}%`,
      backgroundSize: '200%'
    });
  };

  const handleMouseLeave = () => {
    setZoomStyle({ display: 'none' });
  };

  const handleAddQty = () => {
    if (quantity < product.stock) {
      setQuantity(prev => prev + 1);
    } else {
      onShowNotification('Quantidade máxima em estoque atingida.', 'info');
    }
  };

  const handleSubQty = () => {
    if (quantity > 1) {
      setQuantity(prev => prev - 1);
    }
  };

  const handleCopyLink = () => {
    const appUrl = window.location.href;
    navigator.clipboard.writeText(appUrl);
    onShowNotification('Link copiado para a área de transferência!', 'success');
    setShowShareModal(false);
  };

  // Submit custom review
  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReview.userName || !newReview.comment) {
      onShowNotification('Por favor, preencha todos os campos da avaliação.', 'info');
      return;
    }
    const createdReview: Review = {
      id: `rev-${Date.now()}`,
      userName: newReview.userName,
      rating: newReview.rating,
      date: new Date().toLocaleDateString('pt-BR'),
      comment: newReview.comment,
      verified: true,
      likes: 0
    };
    setReviews([createdReview, ...reviews]);
    setNewReview({ rating: 5, comment: '', userName: '' });
    setShowAddReviewForm(false);
    onShowNotification('Avaliação enviada com sucesso! Obrigado pelo feedback.', 'success');
  };

  const incrementReviewLike = (reviewId: string) => {
    setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, likes: r.likes + 1 } : r));
    onShowNotification('Você achou essa avaliação útil.', 'success');
  };

  const discountPercent = product.originalPrice 
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) 
    : 0;

  return (
    <div id={`product-detail-page-${product.id}`} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      
      {/* Back button and breadcrumbs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button 
          onClick={onBack}
          className="inline-flex items-center space-x-2 text-xs font-bold text-slate-600 hover:text-blue-600 transition-colors bg-white px-4 py-2.5 rounded-2xl border border-slate-200 shadow-2xs hover:border-slate-300 cursor-pointer"
        >
          <ArrowLeft size={15} />
          <span>Voltar ao Catálogo</span>
        </button>
        <div className="flex items-center space-x-2 text-xs text-slate-500 font-medium">
          <span className="hover:text-blue-600 cursor-pointer transition-colors" onClick={onBack}>Início</span>
          <ChevronRight size={13} className="text-slate-400" />
          <span className="hover:text-blue-600 cursor-pointer transition-colors" onClick={onBack}>
            {product.category === 'dog' ? 'Cachorros' : 'Gatos'}
          </span>
          <ChevronRight size={13} className="text-slate-400" />
          <span className="text-slate-900 font-bold line-clamp-1 max-w-xs">{product.name}</span>
        </div>
      </div>

      {/* Main product showcase section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 bg-white p-6 sm:p-10 rounded-3xl border border-slate-200/80 shadow-2xs">
        
        {/* Left Column: Gallery of images */}
        <div className="lg:col-span-6 flex flex-col space-y-4">
          
          {/* Main Display Image with Zoom capability */}
          <div 
            className="relative aspect-square rounded-3xl bg-slate-50 overflow-hidden border border-slate-100 cursor-zoom-in group shadow-inner"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <img 
              src={activeImage || (product.images && product.images[0]) || 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'} 
              alt={product.name} 
              className="h-full w-full object-cover object-center transition-transform duration-300"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80';
              }}
            />
            {/* Magnifier Glass overlay container */}
            <div 
              className="absolute inset-0 pointer-events-none border-2 border-blue-200 rounded-3xl" 
              style={zoomStyle} 
            />

            {/* Floating Top Badges */}
            <div className="absolute top-4 left-4 flex flex-col gap-1.5 pointer-events-none">
              {discountPercent > 0 && (
                <span className="px-3 py-1 bg-orange-500 text-white font-black text-xs tracking-wider rounded-xl shadow-md">
                  -{discountPercent}% OFF
                </span>
              )}
              {product.tag && (
                <span className="px-3 py-1 bg-blue-600 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md">
                  {product.tag}
                </span>
              )}
            </div>
          </div>

          {/* Thumbnail Gallery Row */}
          <div className="flex flex-wrap gap-3">
            {product.images.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImage(img)}
                className={`w-18 h-18 rounded-2xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer shadow-2xs ${
                  activeImage === img 
                    ? 'border-blue-600 ring-4 ring-blue-500/20 shadow-md scale-102' 
                    : 'border-slate-200 hover:border-slate-300 opacity-80 hover:opacity-100'
                }`}
              >
                <img 
                  src={img} 
                  alt={`${product.name} thumb ${i + 1}`} 
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </button>
            ))}
          </div>

        </div>

        {/* Right Column: Pricing, actions and essentials */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          
          <div className="space-y-4">
            
            <div className="flex items-center justify-between gap-4">
              <span className="px-3 py-1 bg-blue-50 border border-blue-200/80 text-blue-700 font-bold text-xs uppercase tracking-wider rounded-full shadow-2xs">
                {product.category === 'dog' ? 'Linha para Cães 🐶' : 'Linha para Gatos 🐱'}
              </span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => onToggleWishlist(product.id)}
                  className={`p-2.5 rounded-2xl border shadow-2xs transition-all duration-200 cursor-pointer ${
                    isWishlisted 
                      ? 'bg-rose-50 border-rose-200 text-rose-500 scale-105' 
                      : 'bg-white border-slate-200 text-slate-400 hover:text-rose-500 hover:border-rose-200 hover:scale-105'
                  }`}
                  title={isWishlisted ? 'Remover dos Favoritos' : 'Adicionar aos Favoritos'}
                >
                  <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
                </button>
                <button
                  onClick={() => setShowShareModal(true)}
                  className="p-2.5 rounded-2xl border border-slate-200 bg-white text-slate-500 hover:text-blue-600 hover:border-blue-200 shadow-2xs transition-all duration-200 cursor-pointer"
                  title="Compartilhar produto"
                >
                  <Share2 size={18} />
                </button>
              </div>
            </div>

            {/* Product Title */}
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight font-display tracking-tight">
              {product.name}
            </h1>

            {/* Stars evaluation block */}
            <div className="flex items-center space-x-2.5">
              <div className="flex text-amber-400">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star 
                    key={i} 
                    size={17} 
                    fill={i < Math.floor(product.rating) ? 'currentColor' : 'none'} 
                    className="stroke-amber-400"
                  />
                ))}
              </div>
              <span className="text-sm font-black text-slate-900 font-mono">{product.rating}</span>
              <span className="text-xs text-slate-300">|</span>
              <a href="#avaliacoes-secao" className="text-xs text-slate-500 hover:text-blue-600 transition-colors font-medium underline">
                ({reviews.length} avaliações verificadas)
              </a>
            </div>

            {/* Pricing Card Block */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/90 space-y-3">
              <div className="flex items-baseline space-x-3">
                {product.originalPrice && (
                  <span className="text-base text-slate-400 line-through font-mono">
                    R$ {product.originalPrice.toFixed(2).replace('.', ',')}
                  </span>
                )}
                <span className="text-3xl sm:text-4xl font-black text-slate-900 font-display">
                  R$ {product.price.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                Ou até <span className="text-slate-900 font-bold">3x de R$ {(product.price / 3).toFixed(2).replace('.', ',')}</span> sem juros no cartão de crédito.
              </p>
              <div className="flex items-center space-x-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-3.5 py-2 rounded-xl font-semibold">
                <CheckCircle size={15} className="text-emerald-600 shrink-0" />
                <span>Pronta entrega com Frete Grátis • Envio em até 24h</span>
              </div>
            </div>

            {/* Quick Benefits Checklist */}
            <div className="space-y-2 pt-1">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Destaques do produto:</h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {product.benefits.slice(0, 4).map((b, idx) => (
                  <li key={idx} className="flex items-center space-x-2 text-slate-700 font-medium">
                    <Check size={15} className="text-emerald-600 shrink-0" />
                    <span className="line-clamp-1">{b}</span>
                  </li>
                ))}
              </ul>
            </div>

          </div>

          {/* Quantity Selector & Purchase buttons */}
          <div className="space-y-4 pt-5 border-t border-slate-100">
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              
              {/* Quantity selector */}
              <div className="flex items-center justify-between border border-slate-200 rounded-2xl p-1.5 bg-white shrink-0 sm:w-36 shadow-2xs">
                <button
                  type="button"
                  onClick={handleSubQty}
                  disabled={quantity <= 1}
                  className="p-2 text-slate-500 hover:text-orange-500 hover:bg-slate-50 rounded-xl disabled:opacity-30 transition-colors cursor-pointer"
                >
                  <Minus size={15} />
                </button>
                <span className="text-sm font-black text-slate-900 text-center w-8 font-mono">{quantity}</span>
                <button
                  type="button"
                  onClick={handleAddQty}
                  disabled={quantity >= product.stock}
                  className="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-50 rounded-xl disabled:opacity-30 transition-colors cursor-pointer"
                >
                  <Plus size={15} />
                </button>
              </div>

              {/* Add to Cart button */}
              <button
                onClick={() => onAddToCart(product, quantity)}
                disabled={product.stock <= 0}
                className="flex-1 bg-white border border-blue-600 hover:bg-blue-50 text-blue-600 font-bold text-sm py-4 px-6 rounded-2xl transition-all duration-200 shadow-2xs cursor-pointer active:scale-98"
              >
                Adicionar ao Carrinho
              </button>

            </div>

            {/* Direct Buy Now button */}
            <button
              onClick={() => onBuyNow(product, quantity)}
              disabled={product.stock <= 0}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-sm py-4 px-6 rounded-2xl shadow-lg shadow-blue-600/25 hover:shadow-blue-600/35 transition-all duration-200 transform hover:-translate-y-0.5 cursor-pointer flex items-center justify-center space-x-2 active:scale-98"
            >
              <span>Comprar Agora</span>
              <Sparkles size={16} className="text-amber-300" />
            </button>

            {/* Delivery estimation simulator widget */}
            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-[11px] text-center text-slate-500">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-150">
                <p className="font-bold text-slate-900 text-xs">🚚 Entrega Rastreada</p>
                <p className="mt-0.5">Envio expresso para todo Brasil</p>
                <p className="font-black text-orange-600 uppercase text-[10px] mt-0.5">Frete Grátis</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-150">
                <p className="font-bold text-slate-900 text-xs">🔒 Garantia Petzora</p>
                <p className="mt-0.5">Satisfação ou seu dinheiro de volta</p>
                <p className="text-emerald-600 font-black uppercase text-[10px] mt-0.5">7 Dias de Troca</p>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Tabs section: Description, Specifications, FAQ */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        
        {/* Tab Headers */}
        <div className="flex border-b border-slate-100 bg-slate-50/50 p-2 gap-2">
          <button
            onClick={() => setActiveTab('details')}
            className={`flex-1 sm:flex-none px-6 py-3.5 font-bold text-xs rounded-2xl transition-all cursor-pointer ${
              activeTab === 'details' 
                ? 'bg-white text-blue-600 shadow-2xs' 
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
            }`}
          >
            Descrição do Produto
          </button>
          <button
            onClick={() => setActiveTab('specifications')}
            className={`flex-1 sm:flex-none px-6 py-3.5 font-bold text-xs rounded-2xl transition-all cursor-pointer ${
              activeTab === 'specifications' 
                ? 'bg-white text-blue-600 shadow-2xs' 
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
            }`}
          >
            Especificações Técnicas
          </button>
          <button
            onClick={() => setActiveTab('faq')}
            className={`flex-1 sm:flex-none px-6 py-3.5 font-bold text-xs rounded-2xl transition-all cursor-pointer ${
              activeTab === 'faq' 
                ? 'bg-white text-blue-600 shadow-2xs' 
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
            }`}
          >
            Perguntas Frequentes
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-6 sm:p-8">
          
          {activeTab === 'details' && (
            <div className="space-y-6">
              <div className="prose max-w-none text-sm text-slate-600 leading-relaxed space-y-4 font-normal">
                <p>{product.description}</p>
              </div>
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">Benefícios Principais:</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700">
                  {product.benefits.map((b, idx) => (
                    <div key={idx} className="flex items-start space-x-2.5 bg-slate-50/70 p-3 rounded-2xl border border-slate-100">
                      <div className="p-1 bg-emerald-100 text-emerald-700 rounded-lg shrink-0 mt-0.5">
                        <Check size={13} />
                      </div>
                      <span className="font-medium">{b}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'specifications' && (
            <div className="max-w-2xl">
              <table className="w-full text-xs">
                <tbody>
                  {Object.entries(product.specifications).map(([key, val], idx) => (
                    <tr key={idx} className="border-b border-slate-100 last:border-none">
                      <td className="py-3.5 pr-4 font-extrabold text-slate-800 w-1/3">{key}</td>
                      <td className="py-3.5 text-slate-600 font-medium">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'faq' && (
            <div className="space-y-3 max-w-3xl">
              {product.questions.map((q, idx) => (
                <div key={idx} className="p-4 bg-slate-50/80 rounded-2xl border border-slate-150 space-y-1.5">
                  <div className="flex items-start space-x-2.5">
                    <HelpCircle size={16} className="text-blue-600 shrink-0 mt-0.5" />
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900">{q.question}</h4>
                  </div>
                  <p className="text-xs text-slate-600 pl-6.5 leading-relaxed font-normal">{q.answer}</p>
                </div>
              ))}
            </div>
          )}

        </div>

      </div>

      {/* Customer Reviews Rating dashboard & Custom reviews */}
      <div id="avaliacoes-secao" className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs p-6 sm:p-8 space-y-8">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-black text-slate-900 font-display">Avaliações dos Clientes</h2>
            <p className="text-xs text-slate-500 mt-0.5">Opiniões reais de tutores que já receberam seus produtos.</p>
          </div>
          <button
            onClick={() => setShowAddReviewForm(!showAddReviewForm)}
            className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-3 px-5 rounded-2xl transition-all duration-200 cursor-pointer shadow-sm shrink-0"
          >
            {showAddReviewForm ? 'Cancelar Avaliação' : 'Escrever Avaliação'}
          </button>
        </div>

        {/* Dashboard layout with statistics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Average column */}
          <div className="lg:col-span-4 text-center p-6 bg-blue-50/60 rounded-3xl border border-blue-100">
            <p className="text-5xl font-black text-slate-900 font-display">{product.rating}</p>
            <div className="flex text-amber-400 justify-center my-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star 
                  key={i} 
                  size={20} 
                  fill={i < Math.floor(product.rating) ? 'currentColor' : 'none'} 
                  className="stroke-amber-400"
                />
              ))}
            </div>
            <p className="text-xs text-slate-500 font-medium">Média baseada em {reviews.length} avaliações</p>
          </div>

          {/* Detailed bars column */}
          <div className="lg:col-span-8 space-y-2.5">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = reviews.filter(r => r.rating === stars).length;
              const percentage = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
              return (
                <div key={stars} className="flex items-center space-x-3 text-xs">
                  <span className="w-14 font-bold text-slate-600 text-right">{stars} estrelas</span>
                  <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-400 rounded-full transition-all duration-500" 
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="w-10 text-slate-400 text-right font-mono text-[11px]">{percentage}%</span>
                </div>
              );
            })}
          </div>

        </div>

        {/* Collapsible Write Review Form */}
        {showAddReviewForm && (
          <form onSubmit={handleReviewSubmit} className="p-6 bg-slate-50 rounded-3xl border border-slate-200 space-y-4 max-w-2xl">
            <h3 className="font-bold text-sm text-slate-900">Compartilhe sua experiência</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Seu Nome:</label>
                <input 
                  type="text" 
                  value={newReview.userName}
                  onChange={(e) => setNewReview({ ...newReview, userName: e.target.value })}
                  placeholder="Ex: Lucas Mendes"
                  required
                  className="w-full bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Nota (Estrelas):</label>
                <select 
                  value={newReview.rating}
                  onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })}
                  className="w-full bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-amber-500"
                >
                  <option value="5">⭐⭐⭐⭐⭐ Excelente (5)</option>
                  <option value="4">⭐⭐⭐⭐ Muito Bom (4)</option>
                  <option value="3">⭐⭐⭐ Bom (3)</option>
                  <option value="2">⭐⭐ Regular (2)</option>
                  <option value="1">⭐ Insatisfeito (1)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Comentário:</label>
              <textarea
                value={newReview.comment}
                onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                placeholder="Conte o que achou do material, acabamento e a reação do seu cãozinho..."
                rows={3}
                required
                className="w-full bg-white border border-slate-200 rounded-2xl p-3 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-3 px-6 rounded-2xl transition-colors cursor-pointer shadow-sm"
            >
              Publicar Avaliação
            </button>
          </form>
        )}

        {/* Customer review feed list */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          {reviews.map((rev) => (
            <div key={rev.id} className="p-5 bg-slate-50/50 rounded-2xl border border-slate-150 space-y-2.5 hover:bg-white hover:shadow-sm transition-all">
              
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-xs text-slate-900">{rev.userName}</span>
                    {rev.verified && (
                      <span className="inline-flex items-center text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                        Compra Verificada
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400">Avaliado em {rev.date}</p>
                </div>

                <div className="flex text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star 
                      key={i} 
                      size={13} 
                      fill={i < rev.rating ? 'currentColor' : 'none'} 
                      className="stroke-amber-400"
                    />
                  ))}
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>

              {/* Review customer uploaded image attachment */}
              {rev.images && rev.images.length > 0 && (
                <div className="flex gap-2 pt-1">
                  {rev.images.map((imgUrl, idx) => (
                    <div key={idx} className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                      <img src={imgUrl} alt="Foto do cliente" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  ))}
                </div>
              )}

              {/* Review feedback triggers */}
              <div className="flex items-center space-x-4 pt-1 text-[11px] text-slate-400 font-semibold">
                <button
                  onClick={() => incrementReviewLike(rev.id)}
                  className="flex items-center space-x-1 hover:text-blue-600 transition-colors cursor-pointer"
                >
                  <ThumbsUp size={12} />
                  <span>Útil ({rev.likes})</span>
                </button>
              </div>

            </div>
          ))}
        </div>

      </div>

      {/* Related Products Carousel */}
      <div id="produtos-semelhantes-secao" className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-900 font-display">Mais Escolhidos por Outros Tutores</h2>
            <p className="text-xs text-slate-500 mt-0.5">Complemente o cuidado do seu companheiro com itens recomendados.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {similarProducts.map((p) => {
            return (
              <div 
                key={p.id}
                onClick={() => { onSelectProduct(p); setActiveImage(p.images[0]); setQuantity(1); }}
                className="bg-white rounded-3xl border border-slate-200/80 hover:border-blue-200 p-4 shadow-2xs hover:shadow-xl transition-all cursor-pointer flex flex-col h-full group"
              >
                <div className="aspect-square rounded-2xl overflow-hidden bg-slate-50 relative shrink-0">
                  <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" referrerPolicy="no-referrer" />
                  {p.tag && (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 bg-blue-600 text-white font-black text-[9px] uppercase tracking-wider rounded-lg shadow-xs">
                      {p.tag}
                    </span>
                  )}
                </div>
                <div className="pt-3 flex flex-col justify-between flex-grow space-y-2">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 leading-snug group-hover:text-blue-600 transition-colors">
                    {p.name}
                  </h3>
                  <div className="flex items-baseline space-x-2">
                    <span className="text-base font-black text-slate-900 font-display">R$ {p.price.toFixed(2).replace('.', ',')}</span>
                    {p.originalPrice && <span className="text-[11px] text-slate-400 line-through">R$ {p.originalPrice.toFixed(2).replace('.', ',')}</span>}
                  </div>
                  <span className="text-[10px] text-blue-600 font-bold group-hover:underline">Ver detalhes →</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Share Modal Dialog */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl p-6 w-full max-w-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-gray-900">Compartilhar Produto</h3>
              <button onClick={() => setShowShareModal(false)} className="p-1 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-900 cursor-pointer">
                ✕
              </button>
            </div>
            <p className="text-xs text-gray-500">Ajude seus amigos a descobrirem produtos incríveis para os pets deles!</p>
            
            <div className="flex gap-2.5 justify-center py-2">
              <button 
                onClick={handleCopyLink}
                className="flex flex-col items-center space-y-1.5 p-3 hover:bg-gray-50 rounded-xl transition-colors cursor-pointer w-1/3"
              >
                <div className="p-2.5 bg-blue-50 text-blue-600 rounded-full">
                  <Copy size={18} />
                </div>
                <span className="text-[10px] font-bold text-gray-700">Copiar Link</span>
              </button>
              <a 
                href={`https://api.whatsapp.com/send?text=Olha%20esse%20produto%20da%20Petzora:%20${encodeURIComponent(product.name)}%20no%20link%20${encodeURIComponent(window.location.href)}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex flex-col items-center space-y-1.5 p-3 hover:bg-gray-50 rounded-xl transition-colors text-center w-1/3"
              >
                <div className="p-2.5 bg-green-50 text-green-600 rounded-full">
                  <MessageCircle size={18} />
                </div>
                <span className="text-[10px] font-bold text-gray-700">WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Bar on Scroll */}
      <AnimatePresence>
        {showStickyBar && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-2xl py-3 px-4 sm:px-6"
          >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
              
              {/* Product mini info */}
              <div className="flex items-center space-x-3.5 min-w-0">
                <img 
                  src={activeImage || product.images[0]} 
                  alt={product.name} 
                  className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-2xs shrink-0" 
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0 hidden sm:block">
                  <h4 className="text-xs font-bold text-slate-900 truncate max-w-xs">{product.name}</h4>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-black text-slate-900 font-display">
                      R$ {product.price.toFixed(2).replace('.', ',')}
                    </span>
                    <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md">
                      Frete Grátis
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick actions */}
              <div className="flex items-center space-x-2.5 sm:space-x-3">
                <button
                  onClick={() => onAddToCart(product, quantity)}
                  disabled={product.stock <= 0}
                  className="bg-white border border-blue-600 hover:bg-blue-50 text-blue-600 font-bold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer hidden md:flex items-center space-x-1.5"
                >
                  <ShoppingBag size={14} />
                  <span>Adicionar</span>
                </button>

                <button
                  onClick={() => onBuyNow(product, quantity)}
                  disabled={product.stock <= 0}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs sm:text-sm px-6 py-2.5 sm:py-3 rounded-xl shadow-lg shadow-blue-600/25 transition-all cursor-pointer flex items-center space-x-2"
                >
                  <span>Comprar Agora • R$ {product.price.toFixed(2).replace('.', ',')}</span>
                </button>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
