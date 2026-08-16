import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Package, 
  ShoppingBag, 
  Users, 
  Ticket, 
  Trash2, 
  Edit2, 
  Plus, 
  Check, 
  TrendingUp, 
  AlertTriangle,
  Upload,
  ArrowUpRight
} from 'lucide-react';
import { Product, Order, User, Coupon } from '../types';

interface AdminPanelProps {
  products: Product[];
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: Order['status']) => void;
  onUpdateOrderTracking?: (orderId: string, trackingCode: string) => void;
  customers: User[];
  onShowNotification: (msg: string, type?: 'success' | 'info') => void;
}

type AdminTab = 'dashboard' | 'products' | 'orders' | 'customers' | 'coupons';

export default function AdminPanel({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  orders,
  onUpdateOrderStatus,
  onUpdateOrderTracking,
  customers,
  onShowNotification
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  
  // Product Form Sub states
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: '',
    price: 0,
    originalPrice: 0,
    category: 'dog',
    tag: '',
    images: ['https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'],
    description: '',
    benefits: [],
    specifications: {},
    stock: 20
  });

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Benefits & Specs temporary builders
  const [benefitInput, setBenefitInput] = useState('');
  const [specKey, setSpecKey] = useState('');
  const [specVal, setSpecVal] = useState('');

  // Coupon lists
  const [coupons, setCoupons] = useState<Coupon[]>([
    { code: 'PETZORA10', discountType: 'percentage', value: 10, description: '10% de desconto geral' },
    { code: 'CASA50', discountType: 'fixed', value: 50, minPurchase: 250, description: 'R$ 50 OFF acima de R$ 250' }
  ]);
  const [newCoupon, setNewCoupon] = useState({ code: '', discountType: 'percentage' as Coupon['discountType'], value: 0, minPurchase: 0, description: '' });

  // Calculation of sales and revenue KPI
  const totalRevenue = orders.reduce((acc, o) => o.status !== 'cancelled' ? acc + o.total : acc, 0);
  const pendingOrdersCount = orders.filter(o => o.status === 'pending').length;
  const lowStockProductsCount = products.filter(p => p.stock <= 20).length;

  // Tracking inputs management
  const [trackingInputs, setTrackingInputs] = useState<{[key: string]: string}>({});

  useEffect(() => {
    const inputs: {[key: string]: string} = {};
    orders.forEach(o => {
      inputs[o.id] = o.trackingCode || '';
    });
    setTrackingInputs(inputs);
  }, [orders]);

  // Handle Add Product Submit
  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price || newProduct.price <= 0) {
      onShowNotification('Por favor, defina o nome e um preço válido para o produto.', 'info');
      return;
    }

    const created: Product = {
      id: `prod-${Date.now()}`,
      name: newProduct.name,
      price: Number(newProduct.price),
      originalPrice: newProduct.originalPrice ? Number(newProduct.originalPrice) : undefined,
      rating: 5.0,
      reviewCount: 0,
      images: newProduct.images || ['https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'],
      category: newProduct.category || 'dog',
      tag: newProduct.tag || undefined,
      description: newProduct.description || 'Produto premium inovador e exclusivo da Petzora.',
      benefits: newProduct.benefits && newProduct.benefits.length > 0 ? newProduct.benefits : ['Material resistente e durável', 'Seguro para cães', 'Fácil de higienizar'],
      specifications: Object.keys(newProduct.specifications || {}).length > 0 ? newProduct.specifications! : { 'Material': 'Polímero atóxico premium', 'Indicado para': 'Cães de todos os portes' },
      stock: Number(newProduct.stock || 10),
      questions: []
    };

    onAddProduct(created);
    setShowAddForm(false);
    // Reset Partial State
    setNewProduct({ name: '', price: 0, originalPrice: 0, category: 'dog', tag: '', images: ['https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'], description: '', benefits: [], specifications: {}, stock: 20 });
    onShowNotification('Produto cadastrado e catalogado com sucesso!', 'success');
  };

  // Handle Save Edit Product
  const handleSaveEditProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    onUpdateProduct(editingProduct);
    setEditingProduct(null);
    onShowNotification('Alterações salvas com sucesso!', 'success');
  };

  // Add temporary Benefit to creator lists
  const handleAddBenefit = () => {
    if (!benefitInput.trim()) return;
    if (editingProduct) {
      setEditingProduct({
        ...editingProduct,
        benefits: [...editingProduct.benefits, benefitInput.trim()]
      });
    } else {
      setNewProduct({
        ...newProduct,
        benefits: [...(newProduct.benefits || []), benefitInput.trim()]
      });
    }
    setBenefitInput('');
  };

  // Add temporary Specification to creator lists
  const handleAddSpec = () => {
    if (!specKey.trim() || !specVal.trim()) return;
    if (editingProduct) {
      setEditingProduct({
        ...editingProduct,
        specifications: {
          ...editingProduct.specifications,
          [specKey.trim()]: specVal.trim()
        }
      });
    } else {
      setNewProduct({
        ...newProduct,
        specifications: {
          ...(newProduct.specifications || {}),
          [specKey.trim()]: specVal.trim()
        }
      });
    }
    setSpecKey('');
    setSpecVal('');
  };

  // Create coupon
  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code || !newCoupon.value || newCoupon.value <= 0) {
      onShowNotification('Insira um código e valor válidos para o cupom.', 'info');
      return;
    }
    const created: Coupon = {
      code: newCoupon.code.toUpperCase().trim(),
      discountType: newCoupon.discountType,
      value: Number(newCoupon.value),
      minPurchase: newCoupon.minPurchase ? Number(newCoupon.minPurchase) : undefined,
      description: newCoupon.description || `${newCoupon.discountType === 'percentage' ? `${newCoupon.value}%` : `R$ ${newCoupon.value}`} de desconto`
    };
    setCoupons([...coupons, created]);
    setNewCoupon({ code: '', discountType: 'percentage', value: 0, minPurchase: 0, description: '' });
    onShowNotification('Novo cupom cadastrado!', 'success');
  };

  const handleRemoveCoupon = (code: string) => {
    setCoupons(coupons.filter(c => c.code !== code));
    onShowNotification('Cupom excluído.', 'info');
  };

  return (
    <div id="admin-panel-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Top Title Bar */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-gray-100 pb-4">
        <div>
          <span className="text-[10px] font-black text-blue-600 bg-blue-100 px-2 py-0.5 rounded uppercase">Área do Administrador</span>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight font-display">Petzora Admin Dashboard</h1>
        </div>
        
        {/* Navigation tabs */}
        <div className="flex flex-wrap gap-1.5 bg-gray-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'dashboard' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <BarChart3 size={13} />
            <span>Dashboard</span>
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'products' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Package size={13} />
            <span>Produtos</span>
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'orders' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <ShoppingBag size={13} />
            <span>Pedidos ({orders.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('customers')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'customers' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Users size={13} />
            <span>Clientes</span>
          </button>
          <button
            onClick={() => setActiveTab('coupons')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'coupons' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Ticket size={13} />
            <span>Cupons</span>
          </button>
        </div>
      </div>

      {/* Tab Panel contents */}

      {/* TAB 1: Dashboard with charts */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          
          {/* 4 Cards metrics indicators */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-gray-400">Faturamento Total</span>
                <p className="text-xl font-black text-gray-900">R$ {totalRevenue.toFixed(2).replace('.', ',')}</p>
                <span className="text-[10px] text-green-600 font-bold flex items-center space-x-0.5">
                  <TrendingUp size={10} />
                  <span>+12.4% este mês</span>
                </span>
              </div>
              <div className="p-3 bg-green-50 text-green-600 rounded-xl">
                <ArrowUpRight size={18} />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-gray-400">Total de Pedidos</span>
                <p className="text-xl font-black text-gray-900">{orders.length}</p>
                <p className="text-[10px] text-gray-500">{pendingOrdersCount} pendentes de envio</p>
              </div>
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <ShoppingBag size={18} />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-gray-400">Clientes Cadastrados</span>
                <p className="text-xl font-black text-gray-900">{customers.length}</p>
                <p className="text-[10px] text-green-600 font-bold">100% ativos e validados</p>
              </div>
              <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                <Users size={18} />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-gray-400">Alertas de Estoque</span>
                <p className="text-xl font-black text-gray-900">{lowStockProductsCount}</p>
                <p className="text-[10px] text-orange-600 font-bold flex items-center space-x-1">
                  <AlertTriangle size={10} />
                  <span>Estoque abaixo de 20 un.</span>
                </p>
              </div>
              <div className="p-3 bg-orange-50 text-orange-500 rounded-xl">
                <Package size={18} />
              </div>
            </div>

          </div>

          {/* Graphical Diagrams Column */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Sales Chart (using fully styled SVG) */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400">Faturamento Diário Simulado (R$)</h3>
                <p className="text-sm font-extrabold text-gray-800">Gráfico de Vendas Recentes</p>
              </div>

              <div className="h-48 flex items-end justify-between pt-6 px-2 border-b border-l border-gray-100 relative">
                
                {/* Simulated vertical grid line helpers */}
                <div className="absolute left-0 bottom-1/3 w-full h-px bg-gray-50 border-dashed" />
                <div className="absolute left-0 bottom-2/3 w-full h-px bg-gray-50 border-dashed" />

                {/* SVG styled Bars */}
                <div className="flex flex-col items-center space-y-1 flex-1">
                  <div className="w-8 bg-blue-600 rounded-t-md hover:bg-orange-500 transition-colors" style={{ height: '70px' }} />
                  <span className="text-[10px] text-gray-400 font-semibold">29/06</span>
                </div>
                <div className="flex flex-col items-center space-y-1 flex-1">
                  <div className="w-8 bg-blue-600 rounded-t-md hover:bg-orange-500 transition-colors" style={{ height: '110px' }} />
                  <span className="text-[10px] text-gray-400 font-semibold">30/06</span>
                </div>
                <div className="flex flex-col items-center space-y-1 flex-1">
                  <div className="w-8 bg-blue-600 rounded-t-md hover:bg-orange-500 transition-colors" style={{ height: '40px' }} />
                  <span className="text-[10px] text-gray-400 font-semibold">01/07</span>
                </div>
                <div className="flex flex-col items-center space-y-1 flex-1">
                  <div className="w-8 bg-blue-600 rounded-t-md hover:bg-orange-500 transition-colors" style={{ height: '130px' }} />
                  <span className="text-[10px] text-gray-400 font-semibold">02/07</span>
                </div>
                <div className="flex flex-col items-center space-y-1 flex-1">
                  <div className="w-8 bg-orange-500 rounded-t-md hover:bg-blue-600 transition-colors" style={{ height: `${Math.max(30, Math.min(160, totalRevenue / 3)) || 60}px` }} />
                  <span className="text-[10px] text-orange-600 font-bold">Hoje</span>
                </div>

              </div>
            </div>

            {/* Inventory circular gauge or low items */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400">Controle de Estoque</h3>
                <p className="text-sm font-extrabold text-gray-800">Itens Críticos para Reposição</p>
              </div>

              <div className="space-y-3.5 pt-2 max-h-48 overflow-y-auto pr-1">
                {products.slice(0, 4).map((p) => {
                  const stockPercent = Math.min((p.stock / 50) * 100, 100);
                  const isLow = p.stock <= 20;
                  return (
                    <div key={p.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-gray-700 line-clamp-1">{p.name}</span>
                        <span className={`font-bold ${isLow ? 'text-orange-600' : 'text-gray-500'}`}>{p.stock} un.</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${isLow ? 'bg-orange-500' : 'bg-blue-600'}`} 
                          style={{ width: `${stockPercent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* TAB 2: Products CRUD manager */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 font-display">Gerenciamento de Produtos</h2>
              <p className="text-xs text-gray-500">Adicione, edite preços ou exclua produtos do catálogo.</p>
            </div>
            {!showAddForm && !editingProduct && (
              <button
                onClick={() => setShowAddForm(true)}
                className="inline-flex items-center space-x-1 bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2.5 px-5 rounded-xl transition-colors cursor-pointer shadow-sm"
              >
                <Plus size={14} />
                <span>Cadastrar Produto</span>
              </button>
            )}
          </div>

          {/* Form 2A: Add Product Form */}
          {showAddForm && (
            <form onSubmit={handleCreateProduct} className="p-6 bg-gray-50 rounded-2xl border border-gray-100 space-y-4 max-w-4xl">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <h3 className="font-bold text-sm text-gray-900">Cadastrar Novo Produto</h3>
                <button type="button" onClick={() => setShowAddForm(false)} className="text-xs text-gray-400 hover:text-gray-900 font-bold">✕ Fechar</button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold text-gray-700">Título / Nome do Produto *</label>
                  <input 
                    type="text" 
                    required
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    placeholder="Ex: Escova Elétrica a Vapor para Cães e Gatos"
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Categoria *</label>
                  <select
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value as any })}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold text-gray-600"
                  >
                    <option value="dog">Cachorros 🐶</option>
                    <option value="cat">Gatos (Em Breve) 🐱</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Preço Promocional (R$) *</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    value={newProduct.price || ''}
                    onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                    placeholder="39.90"
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Preço Original Riscado (R$)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    value={newProduct.originalPrice || ''}
                    onChange={(e) => setNewProduct({ ...newProduct, originalPrice: Number(e.target.value) })}
                    placeholder="79.90"
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Estoque Inicial (Unidades) *</label>
                  <input 
                    type="number" 
                    required
                    value={newProduct.stock || ''}
                    onChange={(e) => setNewProduct({ ...newProduct, stock: Number(e.target.value) })}
                    placeholder="20"
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Tag Promocional</label>
                  <input 
                    type="text" 
                    value={newProduct.tag}
                    onChange={(e) => setNewProduct({ ...newProduct, tag: e.target.value })}
                    placeholder="Ex: Mais Vendido, Novidade"
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <label className="font-bold text-gray-700">Descrição Detalhada do Produto</label>
                <textarea
                  rows={3}
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  placeholder="Escreva a descrição comercial do produto..."
                  className="w-full bg-white border border-gray-200 rounded-xl p-3 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Dynamic Benefits & specs lists builders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1 border-t border-gray-100">
                <div className="space-y-2">
                  <label className="font-bold text-gray-700">Destaques / Benefícios do Produto</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="Ex: 100% de silicone de grau médico"
                      value={benefitInput}
                      onChange={(e) => setBenefitInput(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 focus:outline-none"
                    />
                    <button 
                      type="button" 
                      onClick={handleAddBenefit}
                      className="bg-blue-600 text-white font-bold px-3 py-1.5 rounded-xl hover:bg-orange-500 transition-colors"
                    >
                      +
                    </button>
                  </div>
                  <ul className="space-y-1 max-h-24 overflow-y-auto">
                    {newProduct.benefits?.map((b, idx) => (
                      <li key={idx} className="p-1.5 bg-white border border-gray-100 rounded-lg text-[10px] text-gray-500 flex justify-between">
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <label className="font-bold text-gray-700">Especificações Técnicas</label>
                  <div className="flex gap-1.5">
                    <input 
                      type="text" 
                      placeholder="Chave (Ex: Material)"
                      value={specKey}
                      onChange={(e) => setSpecKey(e.target.value)}
                      className="w-1/2 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 focus:outline-none"
                    />
                    <input 
                      type="text" 
                      placeholder="Valor (Ex: Plástico ABS)"
                      value={specVal}
                      onChange={(e) => setSpecVal(e.target.value)}
                      className="w-1/2 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 focus:outline-none"
                    />
                    <button 
                      type="button" 
                      onClick={handleAddSpec}
                      className="bg-blue-600 text-white font-bold px-3 py-1.5 rounded-xl hover:bg-orange-500 transition-colors"
                    >
                      +
                    </button>
                  </div>
                  <div className="space-y-1 max-h-24 overflow-y-auto">
                    {Object.entries(newProduct.specifications || {}).map(([key, val], idx) => (
                      <div key={idx} className="p-1.5 bg-white border border-gray-100 rounded-lg text-[10px] text-gray-500 flex justify-between">
                        <span className="font-bold">{key}: {val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2.5 px-6 rounded-xl transition-colors cursor-pointer"
              >
                Cadastrar e Adicionar ao Catálogo
              </button>

            </form>
          )}

          {/* Form 2B: Edit Product Form Modal */}
          {editingProduct && (
            <form onSubmit={handleSaveEditProduct} className="p-6 bg-orange-50/50 border border-orange-200 rounded-2xl space-y-4 max-w-2xl">
              <div className="flex items-center justify-between pb-2 border-b border-orange-200">
                <span className="font-bold text-xs text-orange-900">Editando Produto: {editingProduct.name.slice(0, 30)}...</span>
                <button type="button" onClick={() => setEditingProduct(null)} className="text-xs text-orange-400 hover:text-orange-900 font-bold">✕ Fechar</button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold text-gray-700">Nome do Produto</label>
                  <input 
                    type="text" 
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Preço Promocional (R$)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Estoque Disponível</label>
                  <input 
                    type="number" 
                    required
                    value={editingProduct.stock}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Tag Promocional</label>
                  <input 
                    type="text" 
                    value={editingProduct.tag || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, tag: e.target.value })}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2 px-5 rounded-xl transition-colors cursor-pointer"
              >
                Salvar Alterações
              </button>
            </form>
          )}

          {/* List display of products */}
          <div className="overflow-x-auto border border-gray-100 rounded-2xl">
            <table className="w-full text-left text-xs text-gray-500 border-collapse">
              <thead className="bg-gray-50 font-bold uppercase text-[10px] tracking-wide text-gray-400 border-b border-gray-100">
                <tr>
                  <th className="px-5 py-4">Produto</th>
                  <th className="px-5 py-4">Preço (R$)</th>
                  <th className="px-5 py-4">Estoque</th>
                  <th className="px-5 py-4 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.map((p) => {
                  const isLow = p.stock <= 20;
                  return (
                    <tr key={p.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-4 flex items-center space-x-3 max-w-sm">
                        <img src={p.images[0]} alt={p.name} className="w-10 h-10 object-cover rounded shrink-0 border border-gray-100" referrerPolicy="no-referrer" />
                        <span className="font-bold text-gray-900 line-clamp-1">{p.name}</span>
                      </td>
                      <td className="px-5 py-4 font-bold text-gray-900">R$ {p.price.toFixed(2).replace('.', ',')}</td>
                      <td className="px-5 py-4">
                        <span className={`font-bold ${isLow ? 'text-orange-600' : 'text-gray-700'}`}>
                          {p.stock} un.
                        </span>
                        {isLow && <span className="block text-[9px] text-orange-500 font-bold uppercase tracking-wider">Estoque Crítico</span>}
                      </td>
                      <td className="px-5 py-4 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => { setEditingProduct(p); setShowAddForm(false); }}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Editar produto"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => { if (confirm('Tem certeza de que deseja remover este produto?')) onDeleteProduct(p.id); }}
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Remover produto"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* TAB 3: Orders List with status modification selector */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-base font-bold text-gray-900 font-display">Gerenciar Pedidos de Clientes</h2>
            <p className="text-xs text-gray-500">Monitore o faturamento, atualize status de postagem e controle despachos.</p>
          </div>

          {orders.length === 0 ? (
            <div className="p-12 border border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center text-center space-y-2">
              <span className="text-2xl">📦</span>
              <p className="text-xs font-bold text-gray-700">Nenhum pedido efetuado ainda</p>
              <p className="text-[11px] text-gray-400">Quando clientes finalizarem checkouts, os pedidos surgirão catalogados aqui.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <div 
                  key={ord.id}
                  className="border border-gray-100 rounded-2xl overflow-hidden bg-white shadow-xs hover:shadow-md transition-all p-5 space-y-4"
                >
                  {/* Header info */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-3 text-xs">
                    <div>
                      <p className="text-gray-400 text-[10px] uppercase font-bold">Código do Bloco de Venda</p>
                      <p className="font-extrabold text-blue-600 font-mono">VENDA #{ord.id}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-[10px] uppercase font-bold">Data do Pedido</p>
                      <p className="font-bold text-gray-700">{ord.date}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-[10px] uppercase font-bold">Faturamento Total</p>
                      <p className="font-bold text-slate-900">R$ {ord.total.toFixed(2).replace('.', ',')}</p>
                    </div>
                    
                    {/* Status updater - now read-only and automatic */}
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-bold text-gray-400 uppercase">Status do Pedido:</span>
                      <span className={`font-extrabold text-[11px] px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                        ord.status === 'pending' ? 'bg-amber-50 border-amber-200 text-amber-700' :
                        ord.status === 'processing' ? 'bg-green-50 border-green-200 text-green-700' :
                        ord.status === 'shipped' ? 'bg-purple-50 border-purple-200 text-purple-700' :
                        ord.status === 'delivered' ? 'bg-green-100 border-green-200 text-green-800' :
                        'bg-rose-50 border-rose-200 text-rose-700'
                      }`}>
                        <span>
                          {ord.status === 'pending' && "Aguardando Pagamento ⏳"}
                          {ord.status === 'processing' && "Pago / Efetuado ✓"}
                          {ord.status === 'shipped' && "Despachado 🚚"}
                          {ord.status === 'delivered' && "Entregue ✓"}
                          {ord.status === 'cancelled' && "Cancelado ✕"}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Venda Block Detailed Info */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-gray-600">
                    
                    {/* 1. Nome do produto adquirido */}
                    <div className="space-y-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Produtos Adquiridos</p>
                      <div className="space-y-2 max-h-24 overflow-y-auto">
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex items-start justify-between gap-2 border-b border-gray-100 pb-1 last:border-0 last:pb-0">
                            <div>
                              <p className="font-bold text-gray-800 leading-tight">{it.name}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">Quantidade: {it.quantity}x</p>
                            </div>
                            <span className="font-bold text-gray-900 shrink-0">R$ {it.price.toFixed(2).replace('.', ',')}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 2. Nome completo do comprador */}
                    <div className="space-y-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Comprador</p>
                      <div className="space-y-1.5">
                        <p className="font-bold text-gray-800 text-sm flex items-center space-x-1.5">
                          <span className="h-1.5 w-1.5 bg-blue-500 rounded-full"></span>
                          <span>{ord.buyerName || ord.address.name || 'Cliente Petzora'}</span>
                        </p>
                        {ord.userEmail && (
                          <p className="text-[11px] text-gray-600 font-mono">
                            📧 {ord.userEmail}
                          </p>
                        )}
                        {ord.buyerPhone && (
                          <p className="text-[11px] text-gray-600 font-mono">
                            📞 {ord.buyerPhone}
                          </p>
                        )}
                        {ord.buyerCpf && (
                          <p className="text-[11px] text-gray-600 font-mono">
                            🪪 CPF: {ord.buyerCpf}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* 3. Endereço completo de entrega */}
                    <div className="space-y-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Endereço de Entrega</p>
                      <div className="space-y-0.5 text-gray-700 leading-relaxed">
                        <p className="font-bold text-gray-800">{ord.address.street}, {ord.address.number}</p>
                        {ord.address.complement && <p className="text-gray-500">Comp: {ord.address.complement}</p>}
                        <p>{ord.address.neighborhood}</p>
                        <p className="font-medium text-blue-700">{ord.address.city} - {ord.address.state}</p>
                        <p className="text-[10px] font-mono font-bold text-gray-400">CEP: {ord.address.zipCode}</p>
                      </div>
                    </div>
                  </div>

                  {/* Tracking Code input form */}
                  <div className="border-t border-gray-100 pt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-1.5 flex-1 max-w-md">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block">Código de Rastreio (Sedex Correios)</label>
                      <div className="relative rounded-xl shadow-2xs">
                        <input
                          type="text"
                          placeholder="Ex: PM123456789BR"
                          value={trackingInputs[ord.id] || ''}
                          onChange={(e) => setTrackingInputs(prev => ({ ...prev, [ord.id]: e.target.value }))}
                          className="block w-full bg-gray-50/50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold font-mono tracking-wider text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (onUpdateOrderTracking) {
                          onUpdateOrderTracking(ord.id, trackingInputs[ord.id] || '');
                        }
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-xs transition-all flex items-center justify-center space-x-1.5 cursor-pointer active:scale-98"
                    >
                      <span>✓ Salvar Código</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      )}

      {/* TAB 4: Customers list */}
      {activeTab === 'customers' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-base font-bold text-gray-900 font-display">Gerenciamento de Clientes</h2>
            <p className="text-xs text-gray-500">Consulte informações e contatos de todos os membros registrados.</p>
          </div>

          <div className="overflow-x-auto border border-gray-100 rounded-2xl">
            <table className="w-full text-left text-xs text-gray-500 border-collapse">
              <thead className="bg-gray-50 font-bold uppercase text-[10px] tracking-wide text-gray-400 border-b border-gray-100">
                <tr>
                  <th className="px-5 py-4">Nome Completo</th>
                  <th className="px-5 py-4">E-mail</th>
                  <th className="px-5 py-4">Telefone</th>
                  <th className="px-5 py-4">Cargo / Função</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-4 font-bold text-gray-900">{c.firstName} {c.lastName}</td>
                    <td className="px-5 py-4">{c.email}</td>
                    <td className="px-5 py-4">{c.phone}</td>
                    <td className="px-5 py-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${c.role === 'admin' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                        {c.role === 'admin' ? 'Admin 🛡️' : 'Cliente 🐾'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Promo Coupon Creator */}
      {activeTab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Coupon Form Creator */}
          <form onSubmit={handleCreateCoupon} className="lg:col-span-4 bg-gray-50 p-5 rounded-2xl border border-gray-100 space-y-4 text-xs">
            <h3 className="font-bold text-sm text-gray-900 border-b border-gray-100 pb-2">Cadastrar Cupom</h3>
            
            <div className="space-y-1">
              <label className="font-bold text-gray-700">Código do Cupom *</label>
              <input 
                type="text" 
                required
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                placeholder="Ex: PETZORA20"
                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 uppercase"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-bold text-gray-700">Tipo de Desconto *</label>
                <select
                  value={newCoupon.discountType}
                  onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value as any })}
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2"
                >
                  <option value="percentage">Porcentagem (%)</option>
                  <option value="fixed">Fixo (R$)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-gray-700">Valor do Desconto *</label>
                <input 
                  type="number" 
                  required
                  value={newCoupon.value || ''}
                  onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                  placeholder="10"
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div className="space-y-1">
                <label className="font-bold text-gray-700">Compra Mínima (R$ - Opcional)</label>
                <input 
                  type="number" 
                  value={newCoupon.minPurchase || ''}
                  onChange={(e) => setNewCoupon({ ...newCoupon, minPurchase: Number(e.target.value) })}
                  placeholder="50"
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-gray-700">Descrição Comercial</label>
              <input 
                type="text" 
                value={newCoupon.description}
                onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                placeholder="Ex: 10% de desconto em todo o site"
                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              Criar Cupom de Desconto
            </button>

          </form>

          {/* Existing Coupons list Table */}
          <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-gray-100 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-gray-900">Cupons de Desconto Ativos</h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-gray-500 border-collapse">
                <thead className="bg-gray-50 font-bold uppercase text-[9px] tracking-wide text-gray-400">
                  <tr>
                    <th className="px-4 py-3">Cupom</th>
                    <th className="px-4 py-3">Desconto</th>
                    <th className="px-4 py-3">Compra Mínima</th>
                    <th className="px-4 py-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {coupons.map((c) => (
                    <tr key={c.code} className="hover:bg-gray-50/50">
                      <td className="px-4 py-3 font-bold text-blue-700 uppercase">{c.code}</td>
                      <td className="px-4 py-3 font-semibold">
                        {c.discountType === 'percentage' ? `${c.value}% OFF` : `R$ ${c.value.toFixed(2).replace('.', ',')} OFF`}
                      </td>
                      <td className="px-4 py-3">{c.minPurchase ? `R$ ${c.minPurchase.toFixed(2).replace('.', ',')}` : 'Sem mínimo'}</td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleRemoveCoupon(c.code)}
                          className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-gray-50 cursor-pointer"
                          title="Excluir cupom"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
