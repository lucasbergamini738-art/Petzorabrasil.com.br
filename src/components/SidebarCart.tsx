import React, { useState } from 'react';
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  Ticket, 
  Truck, 
  ArrowRight, 
  ShieldCheck,
  Percent
} from 'lucide-react';
import { CartItem, Coupon } from '../types';

interface SidebarCartProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onNavigateToCheckout: () => void;
  onShowNotification: (msg: string, type?: 'success' | 'info') => void;
}

export default function SidebarCart({
  isOpen,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  onNavigateToCheckout,
  onShowNotification
}: SidebarCartProps) {
  const [cep, setCep] = useState('');
  const [shippingCalculated, setShippingCalculated] = useState(false);
  const [shippingFee, setShippingFee] = useState(0);
  const [shippingDays, setShippingDays] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [activeCoupon, setActiveCoupon] = useState<Coupon | null>(null);

  if (!isOpen) return null;

  // Calculte Subtotal
  const subtotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);

  // Available Coupons list
  const COUPONS: Record<string, Coupon> = {
    'PETZORA10': { code: 'PETZORA10', discountType: 'percentage', value: 10, description: '10% de desconto em toda a loja' },
    'CASA50': { code: 'CASA50', discountType: 'fixed', value: 50, minPurchase: 250, description: 'R$ 50 de desconto para compras acima de R$ 250' },
    'BEMVINDO15': { code: 'BEMVINDO15', discountType: 'percentage', value: 15, description: '15% de desconto de boas-vindas' }
  };

  // Calculate free shipping target
  const freeShippingLimit = 0.0;
  const missingForFreeShipping = 0;
  const isFreeShipping = true;

  // Handle shipping calculation
  const handleCalculateShipping = (e: React.FormEvent) => {
    e.preventDefault();
    if (cep.replace(/\D/g, '').length !== 8) {
      onShowNotification('Por favor, informe um CEP válido com 8 dígitos.', 'info');
      return;
    }

    setShippingCalculated(true);
    setShippingFee(0);
    setShippingDays(2);
    onShowNotification('Parabéns! Sua compra possui Frete Grátis.', 'success');
  };

  // Handle applying promo coupon
  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = couponCode.trim().toUpperCase();
    if (!normalized) return;

    if (COUPONS[normalized]) {
      const coupon = COUPONS[normalized];
      if (coupon.minPurchase && subtotal < coupon.minPurchase) {
        onShowNotification(`Este cupom exige compra mínima de R$ ${coupon.minPurchase.toFixed(2)}`, 'info');
        return;
      }
      setActiveCoupon(coupon);
      onShowNotification(`Cupom ${coupon.code} aplicado com sucesso!`, 'success');
      setCouponCode('');
    } else {
      onShowNotification('Cupom inválido ou expirado. Tente PETZORA10 para ganhar 10% OFF!', 'info');
    }
  };

  const handleRemoveCoupon = () => {
    setActiveCoupon(null);
    onShowNotification('Cupom removido.', 'info');
  };

  // Calculate Discount
  let discountValue = 0;
  if (activeCoupon) {
    if (activeCoupon.discountType === 'percentage') {
      discountValue = subtotal * (activeCoupon.value / 100);
    } else if (activeCoupon.discountType === 'fixed') {
      discountValue = activeCoupon.value;
    }
  }

  // Final shipping cost rule
  const finalShipping = isFreeShipping ? 0 : (shippingCalculated ? shippingFee : 0);
  const total = subtotal - discountValue + finalShipping;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      
      {/* Background shadow overlay */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity" 
      />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        
        {/* Cart side pane content */}
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col h-full border-l border-slate-100">
          
          {/* Header */}
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center space-x-2.5">
              <h2 className="text-lg font-black text-slate-900 font-display">Seu Carrinho</h2>
              <span className="px-2.5 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-black font-mono">
                {cart.length} {cart.length === 1 ? 'item' : 'itens'}
              </span>
            </div>
            <button 
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Cart main list / empty visual state */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            
            {/* Free shipping progress bar */}
            {cart.length > 0 && (
              <div className="p-4 bg-orange-50 border border-orange-200/80 rounded-2xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-orange-900">
                    🎉 Parabéns! Você ganhou Frete Grátis!
                  </span>
                </div>
                <div className="w-full h-2 bg-orange-200/60 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-orange-500 rounded-full transition-all duration-500"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
            )}

            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                <div className="h-20 w-20 rounded-3xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 text-3xl shadow-inner">
                  🛒
                </div>
                <div className="space-y-1">
                  <h3 className="font-black text-slate-900 text-base font-display">Seu carrinho está vazio</h3>
                  <p className="text-xs text-slate-500 max-w-[240px]">
                    Navegue pelo catálogo e escolha os melhores produtos para mimar seu cãozinho!
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs px-6 py-3 rounded-2xl transition-colors cursor-pointer shadow-sm"
                >
                  Explorar Produtos
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <div 
                    key={item.product.id}
                    className="flex items-center space-x-3.5 p-3.5 rounded-2xl border border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-2xs transition-all relative"
                  >
                    {/* Thumbnail */}
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-50 shrink-0 border border-slate-100">
                      <img src={item.product.images[0]} alt={item.product.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>

                    {/* Meta information */}
                    <div className="flex-1 space-y-1 min-w-0 pr-6">
                      <h4 className="text-xs font-bold text-slate-900 leading-tight line-clamp-1">
                        {item.product.name}
                      </h4>
                      <p className="text-xs font-black text-slate-900 font-display">
                        R$ {item.product.price.toFixed(2).replace('.', ',')}
                      </p>

                      {/* Interactive Quantity picker inside item */}
                      <div className="flex items-center space-x-1.5 pt-1">
                        <button
                          onClick={() => onUpdateQty(item.product.id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          className="p-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-30 transition-colors cursor-pointer"
                        >
                          <Minus size={11} />
                        </button>
                        <span className="text-xs font-bold text-slate-800 text-center w-6 font-mono">{item.quantity}</span>
                        <button
                          onClick={() => onUpdateQty(item.product.id, item.quantity + 1)}
                          disabled={item.quantity >= item.product.stock}
                          className="p-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-30 transition-colors cursor-pointer"
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                    </div>

                    {/* Delete Item button */}
                    <button
                      onClick={() => onRemoveItem(item.product.id)}
                      className="absolute top-3 right-3 text-slate-400 hover:text-rose-500 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Excluir produto"
                    >
                      <Trash2 size={15} />
                    </button>

                  </div>
                ))}
              </div>
            )}

            {cart.length > 0 && (
              <div className="space-y-4 pt-3 border-t border-slate-100">
                
                {/* Simulated CEP Freight Calculator widget */}
                <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                    <span className="flex items-center space-x-1.5">
                      <Truck size={14} className="text-blue-600" />
                      <span>Calcular Frete</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">Envio Expresso</span>
                  </div>
                  
                  <form onSubmit={handleCalculateShipping} className="flex gap-2">
                    <input 
                      type="text"
                      placeholder="Ex: 01311-200"
                      value={cep}
                      onChange={(e) => setCep(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs w-full focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono"
                    />
                    <button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors cursor-pointer shrink-0"
                    >
                      Calcular
                    </button>
                  </form>

                  {shippingCalculated && (
                    <div className="bg-white p-3 rounded-xl border border-slate-200 text-xs flex justify-between items-center">
                      <span className="text-slate-600 font-medium">Prazo estimado: {shippingDays} a 4 dias úteis</span>
                      <span className="font-black text-emerald-600 uppercase text-[11px]">
                        Frete Grátis
                      </span>
                    </div>
                  )}
                </div>

                {/* Promo Coupon Form */}
                <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-2.5">
                  <span className="flex items-center space-x-1.5 text-xs font-bold text-slate-900">
                    <Ticket size={14} className="text-blue-600" />
                    <span>Cupom Promocional</span>
                  </span>
                  
                  {activeCoupon ? (
                    <div className="bg-blue-50 border border-blue-200 p-3 rounded-xl flex items-center justify-between text-xs">
                      <span className="font-bold text-blue-900 flex items-center space-x-1.5">
                        <Percent size={13} className="text-blue-600" />
                        <span>Cupom {activeCoupon.code} aplicado</span>
                      </span>
                      <button 
                        onClick={handleRemoveCoupon} 
                        className="text-rose-500 hover:text-rose-600 font-bold text-xs cursor-pointer"
                        title="Remover cupom"
                      >
                        Remover
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <input 
                        type="text"
                        placeholder="Ex: PETZORA10"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs w-full focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 uppercase font-mono"
                      />
                      <button
                        type="submit"
                        className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors cursor-pointer shrink-0"
                      >
                        Aplicar
                      </button>
                    </form>
                  )}
                </div>

              </div>
            )}

          </div>

          {/* Pricing summary & Checkout Trigger */}
          {cart.length > 0 && (
            <div className="p-6 border-t border-slate-100 bg-slate-50/70 space-y-4">
              
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-bold text-slate-900 font-mono">R$ {subtotal.toFixed(2).replace('.', ',')}</span>
                </div>
                {discountValue > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Desconto ({activeCoupon?.code})</span>
                    <span className="font-bold font-mono">- R$ {discountValue.toFixed(2).replace('.', ',')}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Frete</span>
                  <span className="font-black text-emerald-600 uppercase text-[11px]">
                    Grátis
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-2.5 border-t border-slate-200 text-slate-900">
                  <span className="font-extrabold">Total</span>
                  <span className="font-black text-lg text-blue-600 font-display">
                    R$ {total.toFixed(2).replace('.', ',')}
                  </span>
                </div>
                <div className="text-right text-[10px] text-slate-400 font-medium">
                  ou até 3x de R$ {(total / 3).toFixed(2).replace('.', ',')} sem juros
                </div>
              </div>

              {/* Checkout CTA trigger buttons */}
              <div className="space-y-2 pt-1">
                <button
                  onClick={onNavigateToCheckout}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-sm py-4 px-6 rounded-2xl shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30 transition-all duration-200 flex items-center justify-center space-x-2 cursor-pointer active:scale-98"
                >
                  <span>Avançar para o Checkout</span>
                  <ArrowRight size={15} />
                </button>
                <button
                  onClick={onClose}
                  className="w-full bg-transparent hover:bg-slate-100 text-slate-500 font-bold text-xs py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  Continuar Comprando
                </button>
              </div>

              <div className="flex items-center justify-center space-x-1.5 text-[11px] text-slate-400 font-medium">
                <ShieldCheck size={13} className="text-emerald-500" />
                <span>Ambiente Criptografado & Compra Protegida</span>
              </div>

            </div>
          )}

        </div>
      </div>

    </div>
  );
}
