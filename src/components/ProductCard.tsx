import React from 'react';
import { motion, Variants } from 'motion/react';
import { Star, Heart, ShoppingBag } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onSelect: (product: Product) => void;
  onToggleWishlist: (productId: string, e: any) => void;
  onAddToCart: (product: Product, e: any) => void;
  index?: number;
  variants?: Variants;
}

export default function ProductCard({ 
  product, 
  isWishlisted, 
  onSelect, 
  onToggleWishlist, 
  onAddToCart,
  index = 0,
  variants
}: ProductCardProps) {
  
  // Calculate discount percentage
  const discountPercent = product.originalPrice 
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) 
    : 0;

  return (
    <motion.div 
      id={`product-card-${product.id}`}
      variants={variants}
      initial={variants ? undefined : { opacity: 0, y: 28, scale: 0.97 }}
      whileInView={variants ? undefined : { opacity: 1, y: 0, scale: 1 }}
      viewport={variants ? undefined : { once: true, margin: '-40px' }}
      transition={variants ? undefined : { 
        duration: 0.5, 
        delay: Math.min((index % 6) * 0.08, 0.35), 
        ease: [0.22, 1, 0.36, 1] 
      }}
      whileHover={{ y: -6, transition: { duration: 0.25 } }}
      onClick={() => onSelect(product)}
      className="group bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300 shadow-2xs hover:shadow-xl hover:shadow-slate-200/70 transition-all duration-300 flex flex-col h-full overflow-hidden cursor-pointer"
    >
      
      {/* Top Image Box */}
      <div className="relative bg-slate-50 aspect-square overflow-hidden shrink-0">
        
        {/* Hover image zooming */}
        <img 
          src={product.images[0]} 
          alt={product.name} 
          className="h-full w-full object-cover object-center group-hover:scale-108 transition-transform duration-600 ease-out"
          loading="lazy"
          referrerPolicy="no-referrer"
        />

        {/* Wishlist Button */}
        <button
          onClick={(e) => onToggleWishlist(product.id, e)}
          className={`absolute top-3 right-3 p-2.5 rounded-full border shadow-sm backdrop-blur-md transition-all duration-200 cursor-pointer ${
            isWishlisted 
              ? 'bg-red-50 border-red-200 text-red-500 scale-105 shadow-red-200/50' 
              : 'bg-white/90 border-white/60 text-slate-400 hover:bg-white hover:text-red-500 hover:scale-110'
          }`}
          title={isWishlisted ? 'Remover dos Favoritos' : 'Adicionar aos Favoritos'}
        >
          <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        {/* Marketing Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {product.tag && (
            <span className="px-2.5 py-0.5 bg-blue-600 text-white font-black text-[9px] uppercase tracking-wider rounded-lg shadow-xs">
              {product.tag}
            </span>
          )}
          {discountPercent > 0 && (
            <span className="px-2.5 py-0.5 bg-orange-500 text-white font-black text-[9px] uppercase tracking-wider rounded-lg shadow-xs">
              -{discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Out of Stock notice overlay */}
        {product.stock <= 0 && (
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center">
            <span className="px-4 py-1.5 bg-white text-slate-900 font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg">
              Esgotado
            </span>
          </div>
        )}

      </div>

      {/* Product Information Box */}
      <div className="p-4 sm:p-5 flex flex-col justify-between flex-grow space-y-3">
        
        <div className="space-y-1.5">
          {/* Category indicator */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider bg-blue-50/80 px-2 py-0.5 rounded-md">
              {product.category === 'dog' ? 'Cão 🐶' : 'Gato 🐱'}
            </span>
            <div className="flex items-center space-x-1">
              <Star size={12} fill="currentColor" className="text-amber-400 stroke-amber-400" />
              <span className="text-[11px] font-bold text-slate-700">{product.rating}</span>
              <span className="text-[10px] text-slate-400">({product.reviewCount})</span>
            </div>
          </div>

          {/* Title */}
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
            {product.name}
          </h3>
        </div>

        {/* Pricing block & Add button */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 mt-auto">
          <div className="flex flex-col">
            {product.originalPrice && (
              <span className="text-[11px] text-slate-400 line-through">
                R$ {product.originalPrice.toFixed(2).replace('.', ',')}
              </span>
            )}
            <span className="text-base sm:text-lg font-black text-slate-900 font-display">
              R$ {product.price.toFixed(2).replace('.', ',')}
            </span>
            <span className="text-[9px] text-slate-500 font-medium">
              3x de R$ {(product.price / 3).toFixed(2).replace('.', ',')} s/ juros
            </span>
          </div>

          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={(e) => onAddToCart(product, e)}
            disabled={product.stock <= 0}
            className={`p-3 rounded-2xl border transition-all duration-300 shrink-0 cursor-pointer shadow-2xs ${
              product.stock <= 0
                ? 'bg-slate-100 border-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-orange-500 border-blue-600 hover:border-orange-500 text-white shadow-blue-600/20 hover:shadow-orange-500/20 hover:scale-105'
            }`}
            title="Adicionar ao Carrinho"
          >
            <ShoppingBag size={16} />
          </motion.button>
        </div>

      </div>

    </motion.div>
  );
}
