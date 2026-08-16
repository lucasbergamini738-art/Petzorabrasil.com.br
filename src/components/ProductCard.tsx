import React from 'react';
import { Star, Heart, ShoppingBag } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onSelect: (product: Product) => void;
  onToggleWishlist: (productId: string, e: any) => void;
  onAddToCart: (product: Product, e: any) => void;
}

export default function ProductCard({ 
  product, 
  isWishlisted, 
  onSelect, 
  onToggleWishlist, 
  onAddToCart 
}: ProductCardProps) {
  
  // Calculate discount percentage
  const discountPercent = product.originalPrice 
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) 
    : 0;

  return (
    <div 
      id={`product-card-${product.id}`}
      onClick={() => onSelect(product)}
      className="group bg-white rounded-2xl border border-gray-100 hover:border-gray-200 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col h-full overflow-hidden cursor-pointer"
    >
      
      {/* Top Image Box */}
      <div className="relative bg-gray-50 aspect-square overflow-hidden shrink-0">
        
        {/* Hover image zooming */}
        <img 
          src={product.images[0]} 
          alt={product.name} 
          className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
          referrerPolicy="no-referrer"
        />

        {/* Wishlist Button */}
        <button
          onClick={(e) => onToggleWishlist(product.id, e)}
          className={`absolute top-3 right-3 p-2 rounded-full border shadow-sm backdrop-blur-md transition-all duration-300 ${
            isWishlisted 
              ? 'bg-red-50 border-red-100 text-red-500' 
              : 'bg-white/80 border-white/50 text-gray-500 hover:bg-white hover:text-red-500 hover:scale-110'
          }`}
          title={isWishlisted ? 'Remover dos Favoritos' : 'Adicionar aos Favoritos'}
        >
          <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        {/* Marketing Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.tag && (
            <span className="px-2.5 py-0.5 bg-blue-600 text-white font-bold text-[9px] uppercase tracking-wide rounded shadow-sm">
              {product.tag}
            </span>
          )}
          {discountPercent > 0 && (
            <span className="px-2.5 py-0.5 bg-orange-500 text-white font-bold text-[9px] uppercase tracking-wide rounded shadow-sm">
              -{discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Out of Stock notice overlay */}
        {product.stock <= 0 && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex items-center justify-center">
            <span className="px-4 py-1.5 bg-gray-900 text-white font-bold text-xs uppercase tracking-wider rounded-lg">
              Esgotado
            </span>
          </div>
        )}

      </div>

      {/* Product Information Box */}
      <div className="p-4 flex flex-col justify-between flex-grow space-y-2.5">
        
        <div className="space-y-1">
          {/* Category breadcrumb */}
          <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
            {product.category === 'dog' ? 'Cachorros 🐶' : 'Gatos 🐱'}
          </span>

          {/* Title */}
          <h3 className="text-xs sm:text-sm font-bold text-gray-900 leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
            {product.name}
          </h3>
        </div>

        {/* Rating stars block */}
        <div className="flex items-center space-x-1">
          <div className="flex text-amber-400">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star 
                key={i} 
                size={12} 
                fill={i < Math.floor(product.rating) ? 'currentColor' : 'none'} 
                className="stroke-current"
              />
            ))}
          </div>
          <span className="text-[10px] text-gray-400 font-medium">({product.reviewCount})</span>
        </div>

        {/* Pricing block & Add button */}
        <div className="flex items-center justify-between pt-1 border-t border-gray-50 mt-auto">
          <div className="flex flex-col">
            {product.originalPrice && (
              <span className="text-[11px] text-gray-400 line-through">
                R$ {product.originalPrice.toFixed(2).replace('.', ',')}
              </span>
            )}
            <span className="text-base font-extrabold text-gray-900">
              R$ {product.price.toFixed(2).replace('.', ',')}
            </span>
            <span className="text-[9px] text-gray-500">
              ou 3x de R$ {(product.price / 3).toFixed(2).replace('.', ',')} sem juros
            </span>
          </div>

          <button
            onClick={(e) => onAddToCart(product, e)}
            disabled={product.stock <= 0}
            className={`p-2.5 rounded-xl border transition-all duration-300 shrink-0 cursor-pointer ${
              product.stock <= 0
                ? 'bg-gray-100 border-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-orange-500 border-blue-600 hover:border-orange-500 text-white shadow-sm hover:shadow-md'
            }`}
            title="Adicionar ao Carrinho"
          >
            <ShoppingBag size={16} />
          </button>
        </div>

      </div>

    </div>
  );
}
