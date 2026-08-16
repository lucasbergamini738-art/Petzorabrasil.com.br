import React, { useState } from 'react';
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
  Sparkles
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
          className="inline-flex items-center space-x-2 text-sm font-semibold text-gray-600 hover:text-blue-600 transition-colors bg-white px-3 py-1.5 rounded-xl border border-gray-100 shadow-sm cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Voltar para a loja</span>
        </button>
        <div className="flex items-center space-x-1.5 text-xs text-gray-500">
          <span className="hover:text-blue-600 cursor-pointer" onClick={onBack}>Início</span>
          <ChevronRight size={12} />
          <span className="hover:text-blue-600 cursor-pointer" onClick={onBack}>Cachorros</span>
          <ChevronRight size={12} />
          <span className="text-gray-900 font-semibold line-clamp-1">{product.name}</span>
        </div>
      </div>

      {/* Main product showcase section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm">
        
        {/* Left Column: Gallery of images */}
        <div className="lg:col-span-6 flex flex-col space-y-4">
          
          {/* Main Display Image with Zoom capability */}
          <div 
            className="relative aspect-square rounded-2xl bg-gray-50 overflow-hidden border border-gray-100 cursor-zoom-in"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <img 
              src={activeImage || (product.images && product.images[0]) || 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'} 
              alt={product.name} 
              className="h-full w-full object-cover object-center"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80';
              }}
            />
            {/* Magnifier Glass overlay container */}
            <div 
              className="absolute inset-0 pointer-events-none border-2 border-blue-100 rounded-2xl" 
              style={zoomStyle} 
            />

            {/* Discount Badge */}
            {discountPercent > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1 bg-orange-500 text-white font-extrabold text-xs tracking-wider rounded-lg shadow-md">
                {discountPercent}% OFF
              </span>
            )}
          </div>

          {/* Thumbnail Gallery Row */}
          <div className="flex flex-wrap gap-2.5">
            {product.images.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImage(img)}
                className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                  activeImage === img 
                    ? 'border-blue-600 ring-2 ring-blue-500/20 shadow-md' 
                    : 'border-gray-200 hover:border-blue-300'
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
              <span className="px-3 py-1 bg-blue-50 border border-blue-100 text-blue-700 font-bold text-[10px] uppercase tracking-wider rounded-full">
                {product.category === 'dog' ? 'Espaço Cão 🐶' : 'Espaço Gato 🐱'}
              </span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => onToggleWishlist(product.id)}
                  className={`p-2.5 rounded-full border shadow-sm transition-all duration-300 cursor-pointer ${
                    isWishlisted 
                      ? 'bg-red-50 border-red-100 text-red-500' 
                      : 'bg-gray-50 border-gray-100 text-gray-500 hover:bg-white hover:text-red-500 hover:scale-110'
                  }`}
                  title={isWishlisted ? 'Remover dos Favoritos' : 'Adicionar aos Favoritos'}
                >
                  <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
                </button>
                <button
                  onClick={() => setShowShareModal(true)}
                  className="p-2.5 rounded-full border border-gray-100 bg-gray-50 text-gray-500 hover:bg-white hover:text-blue-600 shadow-sm transition-all duration-300 cursor-pointer"
                  title="Compartilhar produto"
                >
                  <Share2 size={18} />
                </button>
              </div>
            </div>

            {/* Product Title */}
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-snug">
              {product.name}
            </h1>

            {/* Stars evaluation block */}
            <div className="flex items-center space-x-2.5">
              <div className="flex text-amber-400">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star 
                    key={i} 
                    size={16} 
                    fill={i < Math.floor(product.rating) ? 'currentColor' : 'none'} 
                    className="stroke-current"
                  />
                ))}
              </div>
              <span className="text-sm font-bold text-gray-900">{product.rating}</span>
              <span className="text-xs text-gray-400">|</span>
              <span className="text-xs text-gray-500 hover:underline cursor-pointer font-medium">({reviews.length} avaliações de clientes)</span>
            </div>

            {/* Pricing Card Block */}
            <div className="p-5 rounded-2xl bg-gray-50 border border-gray-100 space-y-2">
              <div className="flex items-baseline space-x-2">
                {product.originalPrice && (
                  <span className="text-sm text-gray-400 line-through">
                    R$ {product.originalPrice.toFixed(2).replace('.', ',')}
                  </span>
                )}
                <span className="text-3xl font-black text-gray-900">
                  R$ {product.price.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <p className="text-sm text-gray-600 font-medium">
                Ou em até <span className="text-gray-900 font-bold">3x de R$ {(product.price / 3).toFixed(2).replace('.', ',')}</span> sem juros no cartão de crédito.
              </p>
              <div className="flex items-center space-x-1.5 text-xs text-green-600 font-semibold pt-1">
                <CheckCircle size={14} />
                <span>Disponível para entrega imediata (Estoque: {product.stock} unidades)</span>
              </div>
            </div>

            {/* Quick Benefits Checklist */}
            <div className="space-y-2 pt-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Destaques do produto:</h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {product.benefits.slice(0, 4).map((b, idx) => (
                  <li key={idx} className="flex items-center space-x-2 text-gray-700">
                    <Check size={14} className="text-green-500 shrink-0" />
                    <span className="line-clamp-1">{b}</span>
                  </li>
                ))}
              </ul>
            </div>

          </div>

          {/* Quantity Selector & Purchase buttons */}
          <div className="space-y-4 pt-4 border-t border-gray-100">
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              
              {/* Quantity selector */}
              <div className="flex items-center justify-between border border-gray-200 rounded-xl p-1 bg-white shrink-0 sm:w-36">
                <button
                  type="button"
                  onClick={handleSubQty}
                  disabled={quantity <= 1}
                  className="p-2 text-gray-500 hover:text-orange-500 hover:bg-gray-50 rounded-lg disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Minus size={14} />
                </button>
                <span className="text-sm font-bold text-gray-900 text-center w-8">{quantity}</span>
                <button
                  type="button"
                  onClick={handleAddQty}
                  disabled={quantity >= product.stock}
                  className="p-2 text-gray-500 hover:text-blue-600 hover:bg-gray-50 rounded-lg disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                </button>
              </div>

              {/* Add to Cart button */}
              <button
                onClick={() => onAddToCart(product, quantity)}
                disabled={product.stock <= 0}
                className="flex-1 bg-white border border-blue-600 hover:bg-blue-50 text-blue-600 font-bold text-sm py-3.5 px-6 rounded-xl transition-all duration-300 shadow-sm cursor-pointer"
              >
                Adicionar ao Carrinho
              </button>

            </div>

            {/* Direct Buy Now button */}
            <button
              onClick={() => onBuyNow(product, quantity)}
              disabled={product.stock <= 0}
              className="w-full bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-sm py-4 px-6 rounded-xl shadow-lg shadow-blue-600/15 hover:shadow-orange-500/15 transition-all duration-300 transform hover:-translate-y-0.5 cursor-pointer"
            >
              Comprar Agora
            </button>

            {/* Delivery estimation simulator widget */}
            <div className="pt-3 border-t border-gray-100 grid grid-cols-2 gap-3 text-[11px] text-center text-gray-500">
              <div className="p-2 bg-gray-50 rounded-xl border border-gray-100">
                <p className="font-bold text-gray-800 text-xs">🚚 Sedex</p>
                <p className="mt-0.5">5 a 15 dias úteis</p>
                <p className="font-bold text-orange-500">Grátis</p>
              </div>
              <div className="p-2 bg-gray-50 rounded-xl border border-gray-100">
                <p className="font-bold text-gray-800 text-xs">🔒 Seguro</p>
                <p className="mt-0.5">Extravio e danos</p>
                <p className="text-green-600 font-bold">Incluso</p>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Tabs section: Description, Specifications, FAQ */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        
        {/* Tab Headers */}
        <div className="flex border-b border-gray-100 bg-gray-50/50">
          <button
            onClick={() => setActiveTab('details')}
            className={`flex-1 sm:flex-none px-6 py-4 font-bold text-sm border-b-2 transition-all cursor-pointer ${
              activeTab === 'details' 
                ? 'border-blue-600 text-blue-600 bg-white' 
                : 'border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50'
            }`}
          >
            Descrição do Produto
          </button>
          <button
            onClick={() => setActiveTab('specifications')}
            className={`flex-1 sm:flex-none px-6 py-4 font-bold text-sm border-b-2 transition-all cursor-pointer ${
              activeTab === 'specifications' 
                ? 'border-blue-600 text-blue-600 bg-white' 
                : 'border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50'
            }`}
          >
            Especificações Técnicas
          </button>
          <button
            onClick={() => setActiveTab('faq')}
            className={`flex-1 sm:flex-none px-6 py-4 font-bold text-sm border-b-2 transition-all cursor-pointer ${
              activeTab === 'faq' 
                ? 'border-blue-600 text-blue-600 bg-white' 
                : 'border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50'
            }`}
          >
            Perguntas Frequentes
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-6 sm:p-8">
          
          {activeTab === 'details' && (
            <div className="space-y-6">
              <div className="prose max-w-none text-sm text-gray-600 leading-relaxed space-y-4">
                <p>{product.description}</p>
              </div>
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Benefícios Principais:</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-600">
                  {product.benefits.map((b, idx) => (
                    <div key={idx} className="flex items-start space-x-2.5">
                      <div className="p-1 bg-green-50 text-green-600 rounded-full shrink-0">
                        <Check size={14} />
                      </div>
                      <span>{b}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'specifications' && (
            <div className="max-w-2xl">
              <table className="w-full text-sm">
                <tbody>
                  {Object.entries(product.specifications).map(([key, val], idx) => (
                    <tr key={idx} className="border-b border-gray-100 last:border-none">
                      <td className="py-3.5 pr-4 font-bold text-gray-700 w-1/3">{key}</td>
                      <td className="py-3.5 text-gray-600">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'faq' && (
            <div className="space-y-4 max-w-3xl">
              {product.questions.map((q, idx) => (
                <div key={idx} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-1.5">
                  <div className="flex items-start space-x-2.5">
                    <HelpCircle size={16} className="text-blue-600 shrink-0 mt-0.5" />
                    <h4 className="font-bold text-sm text-gray-900">{q.question}</h4>
                  </div>
                  <p className="text-xs text-gray-600 pl-6.5 leading-relaxed">{q.answer}</p>
                </div>
              ))}
            </div>
          )}

        </div>

      </div>

      {/* Customer Reviews Rating dashboard & Custom reviews */}
      <div id="avaliacoes-secao" className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-8">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Avaliações dos Clientes</h2>
            <p className="text-xs text-gray-500">Veja a opinião de quem já comprou este produto.</p>
          </div>
          <button
            onClick={() => setShowAddReviewForm(!showAddReviewForm)}
            className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2.5 px-5 rounded-xl transition-all duration-300 cursor-pointer shadow-sm shrink-0"
          >
            {showAddReviewForm ? 'Cancelar Avaliação' : 'Escrever uma Avaliação'}
          </button>
        </div>

        {/* Dashboard layout with statistics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Average column */}
          <div className="lg:col-span-4 text-center p-6 bg-blue-50/50 rounded-2xl border border-blue-50/20">
            <p className="text-5xl font-black text-gray-900">{product.rating}</p>
            <div className="flex text-amber-400 justify-center my-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star 
                  key={i} 
                  size={20} 
                  fill={i < Math.floor(product.rating) ? 'currentColor' : 'none'} 
                  className="stroke-current"
                />
              ))}
            </div>
            <p className="text-xs text-gray-500 font-medium">Média baseada em {reviews.length} opiniões</p>
          </div>

          {/* Detailed bars column */}
          <div className="lg:col-span-8 space-y-2">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = reviews.filter(r => r.rating === stars).length;
              const percentage = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
              return (
                <div key={stars} className="flex items-center space-x-3 text-xs">
                  <span className="w-12 font-bold text-gray-600 text-right">{stars} estrelas</span>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-400 rounded-full transition-all duration-500" 
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="w-8 text-gray-400 text-right">{percentage}%</span>
                </div>
              );
            })}
          </div>

        </div>

        {/* Collapsible Write Review Form */}
        {showAddReviewForm && (
          <form onSubmit={handleReviewSubmit} className="p-6 bg-gray-50 rounded-2xl border border-gray-100 space-y-4 max-w-2xl">
            <h3 className="font-bold text-sm text-gray-900">Escreva sua avaliação</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Seu Nome:</label>
                <input 
                  type="text" 
                  value={newReview.userName}
                  onChange={(e) => setNewReview({ ...newReview, userName: e.target.value })}
                  placeholder="Ex: Lucas Mendes"
                  required
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Classificação (Estrelas):</label>
                <select 
                  value={newReview.rating}
                  onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })}
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold text-amber-500"
                >
                  <option value="5">⭐⭐⭐⭐⭐ Excelente (5)</option>
                  <option value="4">⭐⭐⭐⭐ Muito Bom (4)</option>
                  <option value="3">⭐⭐⭐ Razoável (3)</option>
                  <option value="2">⭐⭐ Ruim (2)</option>
                  <option value="1">⭐ Péssimo (1)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Sua Opinião:</label>
              <textarea
                value={newReview.comment}
                onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                placeholder="Conte-nos o que achou da durabilidade, acabamento e reação do seu pet..."
                rows={3}
                required
                className="w-full bg-white border border-gray-200 rounded-xl p-3 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2.5 px-6 rounded-xl transition-colors cursor-pointer"
            >
              Enviar Avaliação
            </button>
          </form>
        )}

        {/* Customer review feed list */}
        <div className="space-y-6 pt-4 border-t border-gray-100">
          {reviews.map((rev) => (
            <div key={rev.id} className="p-5 bg-white rounded-2xl border border-gray-100 space-y-3 shadow-2xs hover:shadow-sm transition-all">
              
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-1.5">
                    <span className="font-bold text-xs text-gray-900">{rev.userName}</span>
                    {rev.verified && (
                      <span className="inline-flex items-center text-[9px] font-bold text-green-700 bg-green-50 px-1.5 py-0.5 rounded border border-green-100">
                        Comprador Verificado
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400">Avaliado em {rev.date}</p>
                </div>

                <div className="flex text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star 
                      key={i} 
                      size={12} 
                      fill={i < rev.rating ? 'currentColor' : 'none'} 
                      className="stroke-current"
                    />
                  ))}
                </div>
              </div>

              <p className="text-xs text-gray-600 leading-relaxed">{rev.comment}</p>

              {/* Review customer uploaded image attachment */}
              {rev.images && rev.images.length > 0 && (
                <div className="flex gap-2 pt-1">
                  {rev.images.map((imgUrl, idx) => (
                    <div key={idx} className="w-14 h-14 rounded-lg overflow-hidden border border-gray-100 bg-gray-50 cursor-zoom-in">
                      <img src={imgUrl} alt="Foto do cliente" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  ))}
                </div>
              )}

              {/* Review feedback triggers */}
              <div className="flex items-center space-x-4 pt-1.5 text-[11px] text-gray-400 font-semibold">
                <button
                  onClick={() => incrementReviewLike(rev.id)}
                  className="flex items-center space-x-1 hover:text-blue-600 transition-colors cursor-pointer"
                >
                  <ThumbsUp size={12} />
                  <span>Útil ({rev.likes})</span>
                </button>
                <span className="text-gray-200">|</span>
                <span className="text-gray-400 font-normal">Denunciar abuso</span>
              </div>

            </div>
          ))}
        </div>

      </div>

      {/* Related Products Carousel */}
      <div id="produtos-semelhantes-secao" className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Produtos Semelhantes Recomendados</h2>
            <p className="text-xs text-gray-500">Excelente companhia para o produto escolhido acima.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {similarProducts.map((p) => {
            const isSimWishlisted = wishlist.includes(p.id);
            return (
              <div 
                key={p.id}
                onClick={() => { onSelectProduct(p); setActiveImage(p.images[0]); setQuantity(1); }}
                className="bg-white rounded-2xl border border-gray-100 hover:border-gray-200 p-4 shadow-sm hover:shadow-lg transition-all cursor-pointer flex flex-col h-full group"
              >
                <div className="aspect-square rounded-xl overflow-hidden bg-gray-50 relative shrink-0">
                  <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300" referrerPolicy="no-referrer" />
                  {p.tag && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 bg-blue-600 text-white font-bold text-[8px] uppercase tracking-wide rounded">
                      {p.tag}
                    </span>
                  )}
                </div>
                <div className="pt-3 flex flex-col justify-between flex-grow space-y-2">
                  <h3 className="text-xs font-bold text-gray-900 line-clamp-2 leading-snug group-hover:text-blue-600 transition-colors">
                    {p.name}
                  </h3>
                  <div className="flex items-baseline space-x-1.5">
                    <span className="text-sm font-extrabold text-gray-900">R$ {p.price.toFixed(2).replace('.', ',')}</span>
                    {p.originalPrice && <span className="text-[10px] text-gray-400 line-through">R$ {p.originalPrice.toFixed(2).replace('.', ',')}</span>}
                  </div>
                  <span className="text-[9px] text-gray-500 font-medium">Clique para ver detalhes</span>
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

    </div>
  );
}
