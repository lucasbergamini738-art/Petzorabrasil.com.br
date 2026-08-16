import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  MapPin, 
  Heart, 
  Ticket, 
  User as UserIcon, 
  Key, 
  LogOut, 
  Trash2, 
  Plus, 
  Check, 
  ArrowRight,
  ShieldAlert,
  Truck,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Clock,
  Copy
} from 'lucide-react';
import { User, Address, Order, Product } from '../types';
import { INITIAL_PRODUCTS } from '../data/products';

interface AccountPanelProps {
  user: User;
  onUpdateProfile: (updated: User) => void;
  onLogout: () => void;
  onAddToCart: (product: Product, qty: number) => void;
  onShowNotification: (msg: string, type?: 'success' | 'info') => void;
  onSelectProduct: (product: Product) => void;
}

type Tab = 'orders' | 'addresses' | 'wishlist' | 'coupons' | 'profile' | 'password';

export default function AccountPanel({
  user,
  onUpdateProfile,
  onLogout,
  onAddToCart,
  onShowNotification,
  onSelectProduct
}: AccountPanelProps) {
  const [activeTab, setActiveTab] = useState<Tab>('orders');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>('PED-10294');
  
  // Local sub states
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    name: 'Casa Principal',
    zipCode: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: ''
  });

  const zipCodeValue = newAddress.zipCode;
  useEffect(() => {
    const cleaned = zipCodeValue.replace(/\D/g, '');
    if (cleaned.length === 8) {
      const fetchAddress = async () => {
        try {
          const res = await fetch(`https://viacep.com.br/ws/${cleaned}/json/`);
          if (res.ok) {
            const data = await res.json();
            if (!data.erro) {
              setNewAddress(prev => ({
                ...prev,
                street: data.logradouro || '',
                neighborhood: data.bairro || '',
                city: data.localidade || '',
                state: data.uf || ''
              }));
              onShowNotification('CEP encontrado! Endereço preenchido automaticamente.', 'success');
            } else {
              onShowNotification('CEP não encontrado.', 'info');
            }
          }
        } catch (error) {
          console.error('Erro ao buscar CEP:', error);
        }
      };
      fetchAddress();
    }
  }, [zipCodeValue]);

  const [profileData, setProfileData] = useState({
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    email: user.email,
    cpf: user.cpf || ''
  });

  const [passwordForm, setPasswordForm] = useState({
    current: '',
    newPass: '',
    confirm: ''
  });

  // Calculate items in wishlist
  const wishlistProducts = INITIAL_PRODUCTS.filter(p => user.wishlist.includes(p.id));

  // Registered mock coupons list
  const activeCouponsList = [
    { code: 'PETZORA10', discount: '10% OFF', desc: 'Desconto em todo o catálogo inicial' },
    { code: 'BEMVINDO15', discount: '15% OFF', desc: 'Desconto de boas-vindas especial' },
    { code: 'FRETE99', discount: 'Frete Grátis', desc: 'Em compras acima de R$ 99' }
  ];

  // Address creation submit
  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddress.zipCode || !newAddress.street || !newAddress.number || !newAddress.city || !newAddress.state) {
      onShowNotification('Preencha os campos obrigatórios do endereço.', 'info');
      return;
    }

    const created: Address = {
      id: `addr-${Date.now()}`,
      name: newAddress.name,
      street: newAddress.street,
      number: newAddress.number,
      complement: newAddress.complement,
      neighborhood: newAddress.neighborhood,
      city: newAddress.city,
      state: newAddress.state,
      zipCode: newAddress.zipCode,
      isDefault: user.addresses.length === 0
    };

    const updatedUser: User = {
      ...user,
      addresses: [...user.addresses, created]
    };

    onUpdateProfile(updatedUser);
    setShowAddressForm(false);
    setNewAddress({ name: 'Casa Principal', zipCode: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: '' });
    onShowNotification('Endereço cadastrado com sucesso!', 'success');
  };

  // Remove registered Address
  const handleRemoveAddress = (addressId: string) => {
    const filtered = user.addresses.filter(addr => addr.id !== addressId);
    onUpdateProfile({
      ...user,
      addresses: filtered
    });
    onShowNotification('Endereço excluído.', 'info');
  };

  // Move wishlist product directly to Cart
  const handleMoveToCart = (product: Product) => {
    onAddToCart(product, 1);
    
    // Remove from wishlist automatically
    const updatedWish = user.wishlist.filter(id => id !== product.id);
    onUpdateProfile({
      ...user,
      wishlist: updatedWish
    });
    onShowNotification(`${product.name.slice(0, 25)}... movido para o carrinho!`, 'success');
  };

  // Submit profile edit
  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileData.firstName || !profileData.lastName || !profileData.phone || !profileData.email) {
      onShowNotification('Por favor, preencha todos os campos obrigatórios.', 'info');
      return;
    }
    onUpdateProfile({
      ...user,
      firstName: profileData.firstName,
      lastName: profileData.lastName,
      phone: profileData.phone,
      email: profileData.email,
      cpf: profileData.cpf
    });
    onShowNotification('Dados pessoais salvos com sucesso!', 'success');
  };

  // Submit Password update
  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.current || !passwordForm.newPass || !passwordForm.confirm) {
      onShowNotification('Preencha os campos de senha.', 'info');
      return;
    }
    if (passwordForm.newPass !== passwordForm.confirm) {
      onShowNotification('As novas senhas não coincidem.', 'info');
      return;
    }
    setPasswordForm({ current: '', newPass: '', confirm: '' });
    onShowNotification('Senha alterada com sucesso!', 'success');
  };

  // Order status helper colors
  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return <span className="px-2 py-1 bg-amber-100 text-amber-800 rounded-lg font-bold text-[10px] uppercase tracking-wider">Esperando Pagamento</span>;
      case 'processing':
        return <span className="px-2 py-1 bg-green-100 text-green-800 rounded-lg font-bold text-[10px] uppercase tracking-wider">Pago/Efetuado</span>;
      case 'shipped':
        return <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-lg font-bold text-[10px] uppercase tracking-wider">Despachado</span>;
      case 'delivered':
        return <span className="px-2 py-1 bg-green-100 text-green-800 rounded-lg font-bold text-[10px] uppercase tracking-wider">Entregue</span>;
      default:
        return <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-lg font-bold text-[10px] uppercase tracking-wider">Cancelado</span>;
    }
  };

  return (
    <div id="account-panel-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column Sidebar Tabs Navigation */}
        <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-4">
          
          {/* User quick avatar display */}
          <div className="flex items-center space-x-3 pb-4 border-b border-gray-100">
            <div className="h-12 w-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-black text-lg">
              {user.firstName[0]}
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900 leading-snug">{user.firstName} {user.lastName}</p>
              <p className="text-[10px] text-gray-400 font-medium">{user.role === 'admin' ? 'Administrador 🛡️' : 'Membro Petzora'}</p>
            </div>
          </div>

          <nav className="flex flex-col space-y-1 text-xs">
            <button
              onClick={() => setActiveTab('orders')}
              className={`flex items-center space-x-2.5 p-3 rounded-xl font-bold transition-all text-left cursor-pointer ${
                activeTab === 'orders' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <ShoppingBag size={14} />
              <span>Meus Pedidos</span>
            </button>
            <button
              onClick={() => setActiveTab('addresses')}
              className={`flex items-center space-x-2.5 p-3 rounded-xl font-bold transition-all text-left cursor-pointer ${
                activeTab === 'addresses' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <MapPin size={14} />
              <span>Meus Endereços</span>
            </button>
            <button
              onClick={() => setActiveTab('wishlist')}
              className={`flex items-center space-x-2.5 p-3 rounded-xl font-bold transition-all text-left cursor-pointer ${
                activeTab === 'wishlist' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Heart size={14} />
              <span>Favoritos</span>
            </button>
            <button
              onClick={() => setActiveTab('coupons')}
              className={`flex items-center space-x-2.5 p-3 rounded-xl font-bold transition-all text-left cursor-pointer ${
                activeTab === 'coupons' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Ticket size={14} />
              <span>Meus Cupons</span>
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`flex items-center space-x-2.5 p-3 rounded-xl font-bold transition-all text-left cursor-pointer ${
                activeTab === 'profile' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <UserIcon size={14} />
              <span>Dados Pessoais</span>
            </button>
            <button
              onClick={() => setActiveTab('password')}
              className={`flex items-center space-x-2.5 p-3 rounded-xl font-bold transition-all text-left cursor-pointer ${
                activeTab === 'password' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Key size={14} />
              <span>Alterar Senha</span>
            </button>
            
            <div className="h-px bg-gray-100 my-2" />

            <button
              onClick={onLogout}
              className="flex items-center space-x-2.5 p-3 rounded-xl font-bold text-red-500 hover:bg-red-50 transition-all text-left cursor-pointer"
            >
              <LogOut size={14} />
              <span>Sair da Conta</span>
            </button>
          </nav>

        </div>

        {/* Right Column Content Panel */}
        <div className="lg:col-span-9 bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm min-h-[480px]">
          
          {/* TAB 1: Pedidos List */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-gray-900 font-display">Histórico de Pedidos</h2>
                <p className="text-xs text-gray-500">Acompanhe as entregas e detalhes dos seus pedidos anteriores.</p>
              </div>

              {user.orders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
                  <div className="h-16 w-16 bg-gray-50 rounded-full flex items-center justify-center text-3xl">📦</div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Nenhum pedido realizado ainda</h3>
                    <p className="text-xs text-gray-500 max-w-xs mt-1">Quando você finalizar suas compras, seus pedidos aparecerão catalogados aqui.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {user.orders.map((ord) => (
                    <div 
                      key={ord.id}
                      className="border border-gray-100 rounded-2xl overflow-hidden shadow-2xs hover:shadow-xs transition-all"
                    >
                      {/* Top Bar order header */}
                      <div className="p-4 bg-gray-50/70 border-b border-gray-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                        <div>
                          <p className="text-gray-400 font-semibold uppercase text-[9px]">Código</p>
                          <p className="font-bold text-gray-900">{ord.id}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 font-semibold uppercase text-[9px]">Data</p>
                          <p className="font-bold text-gray-900">{ord.date}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 font-semibold uppercase text-[9px]">Total</p>
                          <p className="font-bold text-blue-600">R$ {ord.total.toFixed(2).replace('.', ',')}</p>
                        </div>
                        <div className="flex items-center justify-end sm:justify-start">
                          {getStatusBadge(ord.status)}
                        </div>
                      </div>

                      {/* Items Row inside order */}
                      <div className="p-4 space-y-3">
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs gap-4">
                            <div className="flex items-center space-x-2.5">
                              <img src={it.image} alt={it.name} className="w-10 h-10 object-cover rounded" referrerPolicy="no-referrer" />
                              <div>
                                <p className="font-bold text-gray-900 line-clamp-1">{it.name}</p>
                                <p className="text-[10px] text-gray-400">Quantidade: {it.quantity}</p>
                              </div>
                            </div>
                            <span className="font-bold text-gray-900 shrink-0">R$ {(it.price * it.quantity).toFixed(2).replace('.', ',')}</span>
                          </div>
                        ))}
                      </div>

                      {/* Expanded Real-time Tracking Panel */}
                      <div className="border-t border-gray-100 bg-gray-50/50 p-4">
                        {ord.status === 'pending' ? (
                          <div className="space-y-4 bg-amber-50/10 p-4 rounded-2xl border border-amber-100/40 text-left">
                            <div className="flex items-center justify-between text-xs font-semibold text-gray-500 py-1">
                              <span className="flex items-center space-x-2 text-amber-800 font-extrabold">
                                <span className="inline-block w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                                <span>Aguardando Confirmação do Pagamento</span>
                              </span>
                            </div>
                            {ord.paymentMethod === 'pix' && ord.paymentDetails?.pixCode && (
                              <div className="bg-white p-4 rounded-xl border border-gray-100 space-y-3 shadow-xs">
                                <p className="text-[11px] font-bold text-gray-700">Realize o pagamento para processar seu pedido imediatamente:</p>
                                <div className="flex flex-col sm:flex-row items-center gap-4">
                                  {/* QR Code */}
                                  <div className="shrink-0 flex flex-col items-center">
                                    <img 
                                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(ord.paymentDetails.pixCode)}`}
                                      alt="QR Code Pix" 
                                      className="h-32 w-32 object-contain shadow-xs bg-white p-1 rounded-lg border border-gray-100"
                                      referrerPolicy="no-referrer"
                                    />
                                    <span className="text-[9px] text-gray-400 font-semibold mt-1">Escaneie o QR Code</span>
                                  </div>
                                  
                                  {/* Copia e Cola */}
                                  <div className="w-full space-y-2">
                                    <label className="text-[10px] font-extrabold text-gray-500 uppercase block">Código Copia e Cola</label>
                                    <div className="flex gap-1.5">
                                      <input 
                                        type="text" 
                                        readOnly 
                                        value={ord.paymentDetails.pixCode}
                                        className="bg-gray-50 px-2.5 py-1.5 text-[9px] text-gray-600 w-full focus:outline-none font-mono text-ellipsis overflow-hidden rounded-lg border border-gray-200"
                                      />
                                      <button 
                                        onClick={() => {
                                          navigator.clipboard.writeText(ord.paymentDetails?.pixCode || '');
                                          onShowNotification('Código PIX Copiado com sucesso!', 'success');
                                        }}
                                        className="bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-[10px] px-3 py-1.5 rounded-lg cursor-pointer transition-colors shrink-0 flex items-center justify-center space-x-1"
                                      >
                                        <Copy size={10} />
                                        <span>Copiar</span>
                                      </button>
                                    </div>
                                    <p className="text-[10px] text-gray-400">A aprovação do pagamento via PIX é instantânea.</p>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <>
                            <button
                              onClick={() => setExpandedOrderId(expandedOrderId === ord.id ? null : ord.id)}
                              className="flex items-center justify-between w-full text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
                            >
                              <span className="flex items-center space-x-1.5">
                                <Truck size={14} />
                                <span>Acompanhar Entrega e Detalhes</span>
                              </span>
                              {expandedOrderId === ord.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </button>

                            {expandedOrderId === ord.id && (
                              <div className="mt-4 space-y-4 pt-4 border-t border-gray-100 animate-fadeIn">
                                
                                {!ord.trackingCode ? (
                                  <div className="bg-amber-50/50 p-6 rounded-2xl border border-amber-100/60 flex flex-col items-center justify-center text-center space-y-3 py-8">
                                    <div className="h-11 w-11 bg-amber-50 rounded-full flex items-center justify-center text-amber-500 ring-4 ring-amber-100">
                                      <Clock size={18} className="animate-pulse" />
                                    </div>
                                    <div>
                                      <p className="text-xs font-bold text-amber-800">Preparando envio / Aguardando postagem</p>
                                      <p className="text-[10px] text-amber-600/90 max-w-sm mt-1 leading-relaxed">
                                        Seu pedido já foi recebido e está na fila para embalagem e coleta rápida. Assim que for despachado nos Correios, seu código de rastreamento real e o mapa de trânsito em tempo real aparecerão aqui.
                                      </p>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    {/* Expected delivery / Tracking Code header */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-3.5 rounded-2xl border border-gray-100 text-xs">
                                      <div className="space-y-0.5">
                                        <p className="text-gray-400 font-semibold text-[10px] uppercase">Previsão de Entrega</p>
                                        <p className="font-bold text-gray-900 flex items-center space-x-1">
                                          <Clock size={12} className="text-blue-500" />
                                          <span>{ord.status === 'delivered' ? 'Entregue com sucesso!' : '5 a 15 dias úteis (Sedex Grátis)'}</span>
                                        </p>
                                      </div>
                                      <div className="space-y-0.5">
                                        <p className="text-gray-400 font-semibold text-[10px] uppercase">Código de Rastreamento Correios</p>
                                        <p className="font-bold text-blue-600 font-mono tracking-wider text-xs flex items-center space-x-1">
                                          <span>{ord.trackingCode}</span>
                                          <span className="text-[8px] bg-blue-100 text-blue-800 px-1 py-0.2 rounded uppercase font-sans font-bold">Ativo</span>
                                        </p>
                                      </div>
                                    </div>

                                    {/* Simulated Interactive Tracking Map */}
                                    <div className="space-y-1.5">
                                      <span className="text-[10px] font-bold text-gray-400 uppercase">Mapa de Rota em Tempo Real</span>
                                      <div className="relative w-full h-36 bg-slate-100 rounded-2xl border border-slate-200/60 overflow-hidden flex items-center justify-center">
                                        {/* Map grid background */}
                                        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#3b82f6_1.5px,transparent_1.5px)] [background-size:16px_16px]"></div>
                                        <div className="absolute inset-0 opacity-20 bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] [background-size:20px_20px]"></div>

                                        {/* Path SVG */}
                                        <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
                                          <path d="M 40,100 Q 150,30 240,80 T 440,50" fill="none" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round" />
                                          <path d="M 40,100 Q 150,30 240,80 T 440,50" fill="none" stroke="#3b82f6" stroke-width="3" stroke-dasharray="8, 4" stroke-linecap="round" className="animate-pulse" />
                                        </svg>

                                        {/* Origin marker */}
                                        <div className="absolute left-6 bottom-4 flex flex-col items-center">
                                          <div className="h-2.5 w-2.5 rounded-full ring-4 bg-blue-600 ring-blue-100"></div>
                                          <span className="text-[8px] font-bold text-slate-500 mt-1 bg-white px-1 py-0.5 rounded shadow-3xs">Petzora Hub</span>
                                        </div>

                                        {/* Active truck position based on status */}
                                        <div 
                                          className="absolute flex flex-col items-center transition-all duration-1000"
                                          style={{
                                            left: ord.status === 'delivered' ? '80%' : ord.status === 'shipped' ? '45%' : '20%',
                                            top: ord.status === 'delivered' ? '30%' : ord.status === 'shipped' ? '25%' : '45%'
                                          }}
                                        >
                                          <div className={`h-7 w-7 rounded-full flex items-center justify-center text-white shadow-md ring-4 ${ord.status === 'delivered' ? 'bg-green-600 ring-green-100' : 'bg-blue-600 ring-blue-100 animate-bounce'}`}>
                                            <Truck size={12} />
                                          </div>
                                          <span className={`text-[8px] font-extrabold mt-1 border px-1.5 py-0.5 rounded-full shadow-3xs ${ord.status === 'delivered' ? 'bg-green-50 border-green-100 text-green-700' : 'bg-blue-50 border-blue-100 text-blue-700'}`}>
                                            {ord.status === 'delivered' ? 'Entregue' : ord.status === 'shipped' ? 'A Caminho' : 'Em Preparo'}
                                          </span>
                                        </div>

                                        {/* Destination */}
                                        <div className="absolute right-[12%] top-[30%] flex flex-col items-center">
                                          {ord.status === 'delivered' ? (
                                            <div className="h-2.5 w-2.5 bg-green-500 rounded-full ring-4 ring-green-100"></div>
                                          ) : (
                                            <>
                                              <div className="h-2.5 w-2.5 bg-blue-400 rounded-full ring-4 ring-blue-100 animate-ping absolute"></div>
                                              <div className="h-2.5 w-2.5 bg-blue-400 rounded-full ring-4 ring-blue-100"></div>
                                            </>
                                          )}
                                          <span className="text-[8px] font-extrabold text-slate-700 mt-1 bg-white border border-slate-100 px-1 py-0.5 rounded shadow-3xs flex items-center space-x-0.5">
                                            <MapPin size={8} className={ord.status === 'delivered' ? 'text-green-500' : 'text-blue-500'} />
                                            <span>Seu Lar</span>
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Tracking Milestones Stepper */}
                                    <div className="space-y-3">
                                      <span className="text-[10px] font-bold text-gray-400 uppercase block">Linha do Tempo da Entrega (Rastreio Real)</span>
                                      
                                      <div className="space-y-4 pl-4 relative border-l-2 border-gray-100">
                                        {/* Generate Dynamic Milestones based on ord.status */}
                                        {(() => {
                                          if (Array.isArray(ord.trackingHistory) && ord.trackingHistory.length > 0) {
                                            return ord.trackingHistory.map((ms, msIdx) => (
                                              <div key={msIdx} className={`relative ${msIdx > 0 ? 'opacity-65' : ''}`}>
                                                <div className={`absolute -left-[21px] top-0.5 h-2 w-2 rounded-full ring-4 ${msIdx === 0 ? 'bg-blue-600 ring-blue-100' : 'bg-slate-400 ring-slate-100'}`}></div>
                                                <div className="text-xs">
                                                  <p className="font-extrabold text-gray-900 flex items-center space-x-1.5">
                                                    <span>{ms.status}</span>
                                                    {msIdx === 0 && (
                                                      <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 text-[8px] font-black rounded-full uppercase tracking-wider animate-pulse">Atual</span>
                                                    )}
                                                  </p>
                                                  <p className="text-[9px] text-gray-400 font-medium">{ms.date} {ms.time ? `às ${ms.time}` : ''} • {ms.location}</p>
                                                  {ms.description && (
                                                    <p className="text-[10px] text-gray-500 mt-0.5 leading-relaxed">{ms.description}</p>
                                                  )}
                                                </div>
                                              </div>
                                            ));
                                          }
                                          const milestones = [];
                                          const dateStr = ord.date;

                                          // 1. Pedido Recebido (Always)
                                          milestones.push({
                                            title: 'Pedido Recebido com Sucesso',
                                            date: `${dateStr} às 10:15 • Loja Online`,
                                            desc: 'Sua compra foi aprovada e integrada em nosso centro de processamento.'
                                          });

                                          // 2. Pagamento Confirmado (Always)
                                          milestones.push({
                                            title: 'Pagamento Aprovado e Confirmado',
                                            date: `${dateStr} às 10:17 • Checkout Seguro`,
                                            desc: 'A transação foi validada pela instituição bancária.'
                                          });

                                          // 3. Objeto Postado (If processing, shipped, or delivered)
                                          if (ord.status === 'processing' || ord.status === 'shipped' || ord.status === 'delivered') {
                                            milestones.push({
                                              title: 'Objeto postado e etiquetado',
                                              date: `${dateStr} às 16:30 • Agência de Postagem de São Paulo / SP`,
                                              desc: `Sua encomenda foi postada na transportadora oficial de cargas com o código: ${ord.trackingCode}.`
                                            });
                                          }

                                          // 4. Em Transito (If shipped or delivered)
                                          if (ord.status === 'shipped' || ord.status === 'delivered') {
                                            milestones.push({
                                              title: 'Objeto em trânsito',
                                              date: `${dateStr} às 20:45 • De Unidade de Tratamento em Cajamar/SP para Unidade de Distribuição Local`,
                                              desc: `Carga expressa aérea em trânsito rápido para o centro de distribuição em ${ord.address.city}/${ord.address.state}.`
                                            });
                                          }

                                          // 5. Entregue (If delivered)
                                          if (ord.status === 'delivered') {
                                            milestones.push({
                                              title: 'Objeto entregue ao destinatário ✓',
                                              date: `${dateStr} às 14:15 • ${ord.address.city} / ${ord.address.state}`,
                                              desc: 'A entrega foi concluída com sucesso no endereço cadastrado. Obrigado por sua confiança na Petzora!'
                                            });
                                          }

                                          // Reverse so the newest event is at the top
                                          return milestones.reverse().map((ms, msIdx) => (
                                            <div key={msIdx} className={`relative ${msIdx > 0 ? 'opacity-65' : ''}`}>
                                              <div className={`absolute -left-[21px] top-0.5 h-2 w-2 rounded-full ring-4 ${msIdx === 0 ? 'bg-blue-600 ring-blue-100' : 'bg-slate-400 ring-slate-100'}`}></div>
                                              <div className="text-xs">
                                                <p className="font-extrabold text-gray-900 flex items-center space-x-1.5">
                                                  <span>{ms.title}</span>
                                                  {msIdx === 0 && (
                                                    <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 text-[8px] font-black rounded-full uppercase tracking-wider animate-pulse">Atual</span>
                                                  )}
                                                </p>
                                                <p className="text-[9px] text-gray-400 font-medium">{ms.date}</p>
                                                <p className="text-[10px] text-gray-500 mt-0.5 leading-relaxed">{ms.desc}</p>
                                              </div>
                                            </div>
                                          ));
                                        })()}
                                      </div>
                                    </div>
                                  </>
                                )}

                              </div>
                            )}
                          </>
                        )}
                      </div>

                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Addresses dashboard */}
          {activeTab === 'addresses' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-gray-900 font-display">Endereços Cadastrados</h2>
                  <p className="text-xs text-gray-500">Adicione e gerencie seus locais para entregas rápidas.</p>
                </div>
                {!showAddressForm && (
                  <button
                    onClick={() => setShowAddressForm(true)}
                    className="inline-flex items-center space-x-1 bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2 px-4 rounded-xl transition-colors cursor-pointer shadow-sm"
                  >
                    <Plus size={14} />
                    <span>Novo Endereço</span>
                  </button>
                )}
              </div>

              {/* Form trigger toggle */}
              {showAddressForm && (
                <form onSubmit={handleAddAddress} className="p-5 bg-gray-50 rounded-2xl border border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
                  <div className="sm:col-span-3 pb-2 border-b border-gray-100 flex items-center justify-between">
                    <span className="font-bold text-xs text-gray-900">Novo Endereço</span>
                    <button type="button" onClick={() => setShowAddressForm(false)} className="text-xs text-gray-400 hover:text-gray-900 font-bold">✕ Cancelar</button>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-600">Identificação (Ex: Casa, Trabalho)</label>
                    <input 
                      type="text" 
                      value={newAddress.name}
                      onChange={(e) => setNewAddress({ ...newAddress, name: e.target.value })}
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-600">CEP *</label>
                    <input 
                      type="text" 
                      required
                      value={newAddress.zipCode}
                      onChange={(e) => setNewAddress({ ...newAddress, zipCode: e.target.value })}
                      placeholder="01311-200"
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-bold text-gray-600">Rua / Logradouro *</label>
                    <input 
                      type="text" 
                      required
                      value={newAddress.street}
                      onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                      placeholder="Avenida Paulista"
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-600">Número *</label>
                    <input 
                      type="text" 
                      required
                      value={newAddress.number}
                      onChange={(e) => setNewAddress({ ...newAddress, number: e.target.value })}
                      placeholder="1000"
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-bold text-gray-600">Complemento (Opcional)</label>
                    <input 
                      type="text" 
                      value={newAddress.complement}
                      onChange={(e) => setNewAddress({ ...newAddress, complement: e.target.value })}
                      placeholder="Bloco 3, Apto 10"
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-600">Bairro *</label>
                    <input 
                      type="text" 
                      required
                      value={newAddress.neighborhood}
                      onChange={(e) => setNewAddress({ ...newAddress, neighborhood: e.target.value })}
                      placeholder="Bela Vista"
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-600">Cidade *</label>
                    <input 
                      type="text" 
                      required
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                      placeholder="São Paulo"
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-600">Estado *</label>
                    <input 
                      type="text" 
                      required
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                      placeholder="SP"
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3 pt-2">
                    <button
                      type="submit"
                      className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2 px-6 rounded-xl transition-colors cursor-pointer"
                    >
                      Salvar Endereço
                    </button>
                  </div>
                </form>
              )}

              {user.addresses.length === 0 ? (
                <div className="p-6 border border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center text-center space-y-2">
                  <span className="text-2xl">📍</span>
                  <p className="text-xs font-bold text-gray-700">Nenhum endereço cadastrado</p>
                  <p className="text-[11px] text-gray-400">Cadastre um local para poder agilizar suas compras.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {user.addresses.map((addr) => (
                    <div 
                      key={addr.id}
                      className="p-4 rounded-2xl border border-gray-100 bg-gray-50 flex justify-between items-start"
                    >
                      <div className="space-y-1.5 text-xs text-gray-600">
                        <div className="flex items-center space-x-1.5">
                          <span className="font-bold text-gray-900">{addr.name}</span>
                          {addr.isDefault && (
                            <span className="text-[8px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded uppercase">
                              Padrão
                            </span>
                          )}
                        </div>
                        <p className="leading-relaxed">
                          {addr.street}, {addr.number}<br />
                          {addr.complement && `${addr.complement} - `} {addr.neighborhood}<br />
                          {addr.city} - {addr.state} | {addr.zipCode}
                        </p>
                      </div>

                      <button
                        onClick={() => handleRemoveAddress(addr.id)}
                        className="text-gray-400 hover:text-red-500 p-1.5 hover:bg-white rounded-lg border border-transparent hover:border-gray-100 transition-colors cursor-pointer"
                        title="Deletar endereço"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Favoritos List */}
          {activeTab === 'wishlist' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-gray-900 font-display">Lista de Desejos</h2>
                <p className="text-xs text-gray-500">Seus produtos favoritos salvos. Mova para o carrinho quando quiser.</p>
              </div>

              {wishlistProducts.length === 0 ? (
                <div className="p-12 border border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center text-center space-y-3">
                  <span className="text-2xl">❤️</span>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-gray-700">Sua lista de desejos está vazia</p>
                    <p className="text-[11px] text-gray-400 max-w-xs leading-relaxed">Favorite produtos clicando no ícone de coração nas imagens dos produtos para salvá-los aqui.</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {wishlistProducts.map((p) => (
                    <div 
                      key={p.id}
                      className="flex items-center space-x-3.5 p-3.5 rounded-2xl border border-gray-100 bg-gray-50/50 hover:bg-white transition-all shadow-2xs hover:shadow-xs relative"
                    >
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
                        <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                      
                      <div className="flex-1 min-w-0 space-y-1.5 text-xs">
                        <h4 
                          onClick={() => onSelectProduct(p)}
                          className="font-bold text-gray-900 line-clamp-1 hover:text-blue-600 transition-colors cursor-pointer"
                        >
                          {p.name}
                        </h4>
                        <div className="flex items-baseline space-x-1.5">
                          <span className="font-extrabold text-gray-900">R$ {p.price.toFixed(2).replace('.', ',')}</span>
                        </div>
                        <button
                          onClick={() => handleMoveToCart(p)}
                          className="inline-flex items-center space-x-1 text-[10px] font-bold text-blue-600 hover:text-orange-500 transition-colors"
                        >
                          <span>Mover para o carrinho</span>
                          <ArrowRight size={10} />
                        </button>
                      </div>

                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Saved Coupons list */}
          {activeTab === 'coupons' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-gray-900 font-display">Seus Cupons de Desconto</h2>
                <p className="text-xs text-gray-500">Seus cupons ativos para usar nas suas compras.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {activeCouponsList.map((cup, idx) => (
                  <div 
                    key={idx}
                    className="p-4 bg-orange-50/60 border border-dashed border-orange-200 rounded-2xl flex items-center justify-between"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center space-x-1.5">
                        <span className="px-2.5 py-1 bg-orange-500 text-white font-extrabold text-[10px] tracking-wide rounded uppercase">
                          {cup.code}
                        </span>
                        <span className="font-bold text-orange-900">{cup.discount}</span>
                      </div>
                      <p className="text-gray-500 text-[11px] font-medium leading-tight pt-1">{cup.desc}</p>
                    </div>

                    <button
                      onClick={() => { navigator.clipboard.writeText(cup.code); onShowNotification(`Cupom ${cup.code} copiado!`, 'success'); }}
                      className="text-[10px] font-black text-orange-600 hover:text-orange-800 transition-colors cursor-pointer shrink-0"
                    >
                      Copiar Código
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: Profile editable Info */}
          {activeTab === 'profile' && (
            <form onSubmit={handleProfileSubmit} className="space-y-6 max-w-2xl">
              <div>
                <h2 className="text-base font-bold text-gray-900 font-display">Dados Pessoais</h2>
                <p className="text-xs text-gray-500">Mantenha suas informações de cadastro atualizadas.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">Nome *</label>
                  <input 
                    type="text" 
                    required
                    value={profileData.firstName}
                    onChange={(e) => setProfileData({ ...profileData, firstName: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">Sobrenome *</label>
                  <input 
                    type="text" 
                    required
                    value={profileData.lastName}
                    onChange={(e) => setProfileData({ ...profileData, lastName: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">E-mail *</label>
                  <input 
                    type="email" 
                    required
                    value={profileData.email}
                    onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">Telefone / Celular *</label>
                  <input 
                    type="tel" 
                    required
                    value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="max-w-xs space-y-1.5">
                <label className="text-xs font-bold text-gray-700">CPF (Opcional)</label>
                <input 
                  type="text" 
                  value={profileData.cpf}
                  onChange={(e) => setProfileData({ ...profileData, cpf: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2.5 px-6 rounded-xl transition-colors cursor-pointer"
              >
                Salvar Alterações
              </button>
            </form>
          )}

          {/* TAB 6: Alterar senha */}
          {activeTab === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="space-y-6 max-w-sm">
              <div>
                <h2 className="text-base font-bold text-gray-900 font-display">Alterar Senha de Acesso</h2>
                <p className="text-xs text-gray-500">Mantenha sua conta protegida alterando sua senha periodicamente.</p>
              </div>

              <div className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-700">Senha Atual</label>
                  <input 
                    type="password" 
                    required
                    value={passwordForm.current}
                    onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                    placeholder="••••••••"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-700">Nova Senha</label>
                  <input 
                    type="password" 
                    required
                    value={passwordForm.newPass}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPass: e.target.value })}
                    placeholder="••••••••"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-700">Confirmar Nova Senha</label>
                  <input 
                    type="password" 
                    required
                    value={passwordForm.confirm}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                    placeholder="••••••••"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2.5 px-6 rounded-xl transition-colors cursor-pointer"
              >
                Atualizar Senha
              </button>
            </form>
          )}

        </div>

      </div>
    </div>
  );
}
