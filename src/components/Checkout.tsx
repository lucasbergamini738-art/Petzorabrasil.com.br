import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  CreditCard, 
  MapPin, 
  User, 
  Truck, 
  CheckCircle, 
  ChevronRight, 
  AlertCircle,
  Copy,
  Barcode,
  Loader2,
  ShieldCheck
} from 'lucide-react';
import { CartItem, Address, Order } from '../types';
import { validateCPF, validateEmail } from '../utils/security';

interface CheckoutProps {
  cart: CartItem[];
  onCompleteOrder: (order: Order) => void;
  onBackToCart: () => void;
  onBackToShop?: () => void;
  onShowNotification: (msg: string, type?: 'success' | 'info') => void;
  activeUser: any;
}

type Step = 'personal' | 'address' | 'delivery' | 'payment' | 'confirmation';

export default function Checkout({
  cart,
  onCompleteOrder,
  onBackToCart,
  onBackToShop,
  onShowNotification,
  activeUser
}: CheckoutProps) {
  const [currentStep, setCurrentStep] = useState<Step>('personal');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPixSuccessModal, setShowPixSuccessModal] = useState(false);

  // Form Fields State
  const [personalData, setPersonalData] = useState({
    firstName: activeUser?.firstName || '',
    lastName: (activeUser?.lastName && activeUser.lastName !== 'Petzora') ? activeUser.lastName : '',
    email: activeUser?.email || '',
    phone: (activeUser?.phone && activeUser.phone !== '(11) 98888-2222') ? activeUser.phone : '',
    cpf: activeUser?.cpf || ''
  });

  const [addressData, setAddressData] = useState({
    zipCode: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: ''
  });

  const zipCodeValue = addressData.zipCode;
  useEffect(() => {
    const cleaned = zipCodeValue.replace(/\D/g, '');
    if (cleaned.length === 8) {
      const fetchAddress = async () => {
        try {
          const res = await fetch(`https://viacep.com.br/ws/${cleaned}/json/`);
          if (res.ok) {
            const data = await res.json();
            if (!data.erro) {
              setAddressData(prev => ({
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

  const [deliveryMethod, setDeliveryMethod] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'credit_card' | 'debit_card' | 'boleto'>('pix');
  
  // Credit card specifics
  const [cardData, setCardData] = useState({
    number: '',
    holder: '',
    expiry: '',
    cvv: '',
    installments: '1'
  });

  // Final Order details storage
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  // Mercado Pago browser SDK: the card is tokenized here so that the card
  // number and the CVV never touch the Petzora servers (PCI-DSS scope).
  const [mercadoPago, setMercadoPago] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;

    const loadSdk = async () => {
      try {
        const configRes = await fetch('/api/mercadopago/config');
        if (!configRes.ok) return;
        const { publicKey } = await configRes.json();
        if (!publicKey || cancelled) return;

        if (!(window as any).MercadoPago) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://sdk.mercadopago.com/js/v2';
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Falha ao carregar o SDK do Mercado Pago.'));
            document.head.appendChild(script);
          });
        }
        if (cancelled) return;

        setMercadoPago(new (window as any).MercadoPago(publicKey, { locale: 'pt-BR' }));
      } catch (err) {
        console.warn('SDK do Mercado Pago indisponível:', err);
      }
    };

    loadSdk();
    return () => { cancelled = true; };
  }, []);

  // Turns the typed card into a single-use token plus its payment method id.
  const tokenizeCard = async () => {
    if (!mercadoPago) {
      throw new Error('Pagamento com cartão indisponível no momento. Utilize PIX ou boleto, ou tente novamente em instantes.');
    }

    const cleanNumber = cardData.number.replace(/\D/g, '');
    const [rawMonth = '', rawYear = ''] = cardData.expiry.split('/').map((part) => part.trim());
    const expirationYear = rawYear.length === 2 ? `20${rawYear}` : rawYear;

    const methods = await mercadoPago.getPaymentMethods({ bin: cleanNumber.slice(0, 8) });
    const method = methods?.results?.[0];
    if (!method) {
      throw new Error('Não reconhecemos a bandeira deste cartão. Confira o número digitado.');
    }

    const token = await mercadoPago.createCardToken({
      cardNumber: cleanNumber,
      cardholderName: cardData.holder,
      cardExpirationMonth: rawMonth,
      cardExpirationYear: expirationYear,
      securityCode: cardData.cvv,
      identificationType: 'CPF',
      identificationNumber: personalData.cpf.replace(/\D/g, '')
    });

    if (!token?.id) {
      throw new Error('Não foi possível validar os dados do cartão. Confira as informações e tente novamente.');
    }

    return {
      token: token.id,
      payment_method_id: method.id,
      issuer_id: method.issuer?.id,
      installments: Number(cardData.installments) || 1,
      payment_type: paymentMethod === 'debit_card' ? 'debit_card' : 'credit_card'
    };
  };

  // Polling for PIX payment approval inside Checkout to provide real-time confirmation
  useEffect(() => {
    const paymentId = placedOrder?.paymentDetails?.paymentId;
    const orderStatus = placedOrder?.status;
    if (!placedOrder || orderStatus !== 'pending' || !paymentId) return;

    let isMounted = true;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/mercadopago/payment-status/${paymentId}`);
        const contentType = res.headers.get("content-type");
        if (!res.ok || !contentType || !contentType.includes("application/json")) return;
        const data = await res.json();
        if (data.status === 'approved' && isMounted) {
          const updatedOrder = { ...placedOrder, status: 'processing' as const };
          
          setPlacedOrder(updatedOrder);
          onCompleteOrder(updatedOrder);
          onShowNotification('Pagamento PIX confirmado com sucesso! Seu pedido foi liberado.', 'success');
          
          clearInterval(interval);
        }
      } catch (error) {
        console.warn('Erro ao verificar status de pagamento no Checkout:', error);
      }
    }, 3000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [placedOrder?.id, placedOrder?.status, placedOrder?.paymentDetails?.paymentId, onCompleteOrder, onShowNotification]);

  // Summary Math
  const subtotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
  const discount = subtotal >= 99 ? (subtotal * 0.1) : 0; // automatic promo discount for checkout
  const shippingFee = 0;
  const total = subtotal - discount + shippingFee;

  // Handlers
  const handleNextStep = (current: Step) => {
    if (current === 'personal') {
      if (!personalData.firstName.trim() || !personalData.lastName.trim() || !personalData.email.trim() || !personalData.phone.trim() || !personalData.cpf.trim()) {
        onShowNotification('Por favor, preencha todos os campos obrigatórios dos dados pessoais (incluindo o Número de Telefone / WhatsApp e CPF).', 'info');
        return;
      }
      if (!validateEmail(personalData.email)) {
        onShowNotification('Por favor, insira um e-mail válido para receber as atualizações do seu pedido.', 'info');
        return;
      }
      const cleanPhone = personalData.phone.replace(/\D/g, '');
      if (cleanPhone.length < 10) {
        onShowNotification('Por favor, insira um número de Telefone / WhatsApp válido com DDD (mínimo 10 dígitos).', 'info');
        return;
      }
      const cpfCheck = validateCPF(personalData.cpf);
      if (!cpfCheck.isValid) {
        onShowNotification(cpfCheck.message || 'Por favor, insira um CPF válido.', 'info');
        return;
      }
      setCurrentStep('address');
    } else if (current === 'address') {
      if (!addressData.zipCode || !addressData.street || !addressData.number || !addressData.neighborhood || !addressData.city || !addressData.state) {
        onShowNotification('Por favor, preencha todos os campos obrigatórios do endereço.', 'info');
        return;
      }
      setCurrentStep('delivery');
    } else if (current === 'delivery') {
      setCurrentStep('payment');
    }
  };

  const handleCopyPix = () => {
    navigator.clipboard.writeText('00020126580014BR.GOV.BCB.PIX0136petzora-pix-key-random-hash520400005303986540539.905802BR5915PetzoraEcomm6009SaoPaulo62070503***6304ABCD');
    onShowNotification('Código PIX Copiado! Cole no seu aplicativo bancário para pagar.', 'success');
  };

  const formatMercadoPagoError = (errData: any, defaultMsg: string): string => {
    let errorMsg = errData.details || errData.error || '';
    
    if (typeof errorMsg === 'string' && errorMsg.trim()) {
      try {
        const parsed = JSON.parse(errorMsg);
        if (parsed.message) {
          errorMsg = parsed.message;
        }
        if (parsed.cause && Array.isArray(parsed.cause) && parsed.cause.length > 0) {
          const causes = parsed.cause.map((c: any) => c.description || c.code).filter(Boolean).join(', ');
          if (causes) {
            errorMsg += ' (' + causes + ')';
          }
        }
      } catch (e) {
        // keep as is
      }
    }

    const lowercaseMsg = String(errorMsg).toLowerCase();
    
    if (lowercaseMsg.includes('unauthorized') || lowercaseMsg.includes('invalid access token') || lowercaseMsg.includes('invalid_token') || lowercaseMsg.includes('credential')) {
      return '⚠️ Credenciais Inválidas ou Não Configuradas: O "MERCADOPAGO_ACCESS_TOKEN" fornecido é inválido, expirou ou não foi configurado. Por favor, adicione seu Access Token de Produção do Mercado Pago no painel de configurações (Secrets/Settings) do seu ambiente no AI Studio ou no arquivo .env.';
    }

    if (lowercaseMsg.includes('payer.identification.number') || lowercaseMsg.includes('cpf')) {
      return '❌ CPF Inválido: O número de CPF fornecido não é aceito pelo Mercado Pago. Por favor, verifique os seus dados pessoais e tente novamente.';
    }

    if (lowercaseMsg.includes('phone') || lowercaseMsg.includes('area_code')) {
      return '❌ Telefone Inválido: O formato do telefone/WhatsApp fornecido é inválido ou incompatível com o Mercado Pago. Insira um número com DDD correto.';
    }

    return errorMsg || defaultMsg;
  };

  // Process Payment and place order via Mercado Pago API
  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Payment method validation and initiation
    setIsProcessing(true);

    const generatedAddress: Address = {
      id: `addr-${Date.now()}`,
      name: 'Endereço Principal',
      street: addressData.street,
      number: addressData.number,
      complement: addressData.complement,
      neighborhood: addressData.neighborhood,
      city: addressData.city,
      state: addressData.state,
      zipCode: addressData.zipCode,
      isDefault: true
    };

    // Only identifiers and quantities are sent: the server prices the order
    // from its own catalog, so the amount cannot be tampered with here.
    const cartItemsPayload = cart.map(item => ({
      productId: item.product.id,
      quantity: item.quantity
    }));

    const shippingAddressPayload = {
      street: addressData.street,
      number: addressData.number,
      complement: addressData.complement,
      neighborhood: addressData.neighborhood,
      city: addressData.city,
      state: addressData.state,
      zipCode: addressData.zipCode
    };

    let pixCode = '';
    let pixQrCodeBase64 = '';
    let cardResponseData: any = null;
    let boletoBarcode = '';
    let boletoUrl = '';
    let mercadoPagoPaymentId = '';
    let cardApproved = false;

    try {
      if (paymentMethod === 'pix') {
        const response = await fetch('/api/mercadopago/pix', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            payer: {
              email: personalData.email || 'contato@petzora.com.br',
              first_name: personalData.firstName || 'Cliente',
              last_name: personalData.lastName || 'Petzora',
              phone: personalData.phone || 'Não informado',
              identification: {
                type: 'CPF',
                number: personalData.cpf.replace(/\D/g, '')
              }
            },
            items: cartItemsPayload,
            shippingAddress: shippingAddressPayload
          })
        });

        if (response.ok) {
          const data = await response.json();
          mercadoPagoPaymentId = data.id ? String(data.id) : '';
          if (data.point_of_interaction?.transaction_data) {
            pixCode = data.point_of_interaction.transaction_data.qr_code;
            pixQrCodeBase64 = data.point_of_interaction.transaction_data.qr_code_base64;
            onShowNotification('PIX gerado em tempo real com o Mercado Pago!', 'success');
          } else {
            throw new Error('O retorno do PIX do Mercado Pago não contém dados válidos do QR Code.');
          }
        } else {
          const errData = await response.json().catch(() => ({}));
          throw new Error(formatMercadoPagoError(errData, 'Falha ao processar pagamento via PIX no Mercado Pago.'));
        }
      } else if (paymentMethod === 'credit_card' || paymentMethod === 'debit_card') {
        // The raw card data is exchanged for a single-use token in the browser.
        const cardToken = await tokenizeCard();

        const response = await fetch('/api/mercadopago/card', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            payer: {
              email: personalData.email || 'contato@petzora.com.br',
              first_name: personalData.firstName || 'Cliente',
              last_name: personalData.lastName || 'Petzora',
              phone: personalData.phone || 'Não informado',
              identification: {
                type: 'CPF',
                number: personalData.cpf.replace(/\D/g, '')
              }
            },
            card: cardToken,
            items: cartItemsPayload,
            shippingAddress: shippingAddressPayload
          })
        });

        if (response.ok) {
          const data = await response.json();
          cardResponseData = data;
          mercadoPagoPaymentId = data.id ? String(data.id) : '';

          if (data.status === 'approved') {
            cardApproved = true;
            onShowNotification(`Pagamento via Cartão de ${paymentMethod === 'credit_card' ? 'Crédito' : 'Débito'} aprovado com sucesso!`, 'success');
          } else if (data.status === 'in_process' || data.status === 'pending') {
            onShowNotification('Pagamento em análise pelo emissor do cartão. Avisaremos assim que for aprovado.', 'info');
          } else {
            throw new Error(
              data.status_detail === 'cc_rejected_insufficient_amount'
                ? 'Pagamento recusado: saldo ou limite insuficiente.'
                : 'Pagamento recusado pelo emissor do cartão. Tente outro cartão ou outra forma de pagamento.'
            );
          }
        } else {
          const errData = await response.json().catch(() => ({}));
          throw new Error(formatMercadoPagoError(errData, 'Falha ao processar pagamento via cartão no Mercado Pago.'));
        }
      } else if (paymentMethod === 'boleto') {
        const response = await fetch('/api/mercadopago/boleto', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            payer: {
              email: personalData.email || 'contato@petzora.com.br',
              first_name: personalData.firstName || 'Cliente',
              last_name: personalData.lastName || 'Petzora',
              phone: personalData.phone || 'Não informado',
              identification: {
                type: 'CPF',
                number: personalData.cpf.replace(/\D/g, '')
              }
            },
            address: {
              zipCode: addressData.zipCode,
              street: addressData.street,
              number: addressData.number,
              neighborhood: addressData.neighborhood,
              city: addressData.city,
              state: addressData.state
            },
            items: cartItemsPayload
          })
        });

        if (response.ok) {
          const data = await response.json();
          mercadoPagoPaymentId = data.id ? String(data.id) : '';
          boletoBarcode = data.transaction_details?.barcode?.content || data.barcode || '';
          boletoUrl = data.transaction_details?.external_resource_url || data.ticket_url || '';
          onShowNotification('Boleto Bancário gerado com sucesso pelo Mercado Pago!', 'success');
        } else {
          const errData = await response.json().catch(() => ({}));
          throw new Error(formatMercadoPagoError(errData, 'Falha ao processar pagamento via Boleto Bancário no Mercado Pago.'));
        }
      }
    } catch (err: any) {
      console.error("Payment API error:", err);
      onShowNotification(err.message || "Erro na integração com Mercado Pago. Verifique se as credenciais de produção estão corretas.", 'info');
      setIsProcessing(false);
      return;
    }

    setIsProcessing(false);

    const finalOrder: Order = {
      id: `PTZ-${Math.floor(100000 + Math.random() * 900000)}`,
      userEmail: activeUser?.email || personalData.email || undefined,
      buyerName: `${personalData.firstName} ${personalData.lastName}`.trim(),
      buyerPhone: personalData.phone,
      buyerCpf: personalData.cpf,
      date: new Date().toLocaleDateString('pt-BR'),
      items: cart.map(item => ({
        productId: item.product.id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        image: item.product.images[0]
      })),
      subtotal,
      shipping: shippingFee,
      discount,
      total,
      paymentMethod,
      // The definitive status comes from the server, which only marks an order
      // as paid after Mercado Pago confirms the payment.
      status: cardApproved ? 'processing' : 'pending',
      address: generatedAddress,
      paymentDetails: {
        pixCode: paymentMethod === 'pix' ? pixCode : undefined,
        pixQrCodeBase64: paymentMethod === 'pix' ? pixQrCodeBase64 : undefined,
        cardHolder: (paymentMethod === 'credit_card' || paymentMethod === 'debit_card') ? cardData.holder : undefined,
        cardLastFour: (paymentMethod === 'credit_card' || paymentMethod === 'debit_card') ? cardResponseData?.card?.last_four_digits : undefined,
        installments: paymentMethod === 'credit_card' ? Number(cardData.installments) : undefined,
        boletoBarcode: paymentMethod === 'boleto' ? boletoBarcode : undefined,
        boletoUrl: paymentMethod === 'boleto' ? boletoUrl : undefined,
        paymentId: mercadoPagoPaymentId || undefined
      }
    };

    setPlacedOrder(finalOrder);
    setCurrentStep('confirmation');
    onCompleteOrder(finalOrder);
    if (paymentMethod === 'pix') {
      onShowNotification('Pedido reservado! Aguardando o pagamento do PIX para liberação.', 'info');
      setShowPixSuccessModal(true);
    } else {
      onShowNotification('Pedido efetuado com sucesso!', 'success');
    }
  };

  // Step names translation
  const steps = [
    { id: 'personal', name: 'Dados' },
    { id: 'address', name: 'Endereço' },
    { id: 'delivery', name: 'Entrega' },
    { id: 'payment', name: 'Pagamento' },
    { id: 'confirmation', name: 'Confirmação' }
  ];

  return (
    <div id="checkout-process-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Top security notice */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-black text-gray-900 tracking-tight">Finalizar Compra</h1>
        <div className="flex items-center space-x-1.5 text-xs text-green-600 font-bold bg-green-50 px-3 py-1.5 rounded-lg border border-green-100">
          <Lock size={14} />
          <span>Ambiente 100% Criptografado e Seguro</span>
        </div>
      </div>

      {/* Stepper Progress bar */}
      <div className="flex items-center justify-between max-w-3xl mx-auto py-2">
        {steps.map((s, idx) => {
          const isActive = s.id === currentStep;
          const isCompleted = steps.findIndex(st => st.id === currentStep) > idx;
          return (
            <React.Fragment key={s.id}>
              <div className="flex flex-col items-center space-y-1 relative">
                <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                  isActive 
                    ? 'bg-blue-600 text-white ring-4 ring-blue-100' 
                    : isCompleted 
                      ? 'bg-green-500 text-white' 
                      : 'bg-gray-200 text-gray-500'
                }`}>
                  {isCompleted ? '✓' : idx + 1}
                </div>
                <span className={`text-[11px] font-bold ${isActive ? 'text-blue-600' : 'text-gray-400'}`}>{s.name}</span>
              </div>
              {idx < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 transition-all duration-300 ${
                  isCompleted ? 'bg-green-500' : 'bg-gray-200'
                }`} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Checkout layout splits */}
      {currentStep !== 'confirmation' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column - Forms */}
          <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6">
            
            {/* 1. Personal Data form */}
            {currentStep === 'personal' && (
              <div className="space-y-4">
                <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                  <User className="text-blue-600" size={18} />
                  <h2 className="text-base font-bold text-gray-900">Identificação pessoal</h2>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Nome *</label>
                    <input 
                      type="text" 
                      required
                      value={personalData.firstName}
                      onChange={(e) => setPersonalData({ ...personalData, firstName: e.target.value })}
                      placeholder="Ex: Carlos"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Sobrenome *</label>
                    <input 
                      type="text" 
                      required
                      value={personalData.lastName}
                      onChange={(e) => setPersonalData({ ...personalData, lastName: e.target.value })}
                      placeholder="Ex: Eduardo"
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
                      value={personalData.email}
                      onChange={(e) => setPersonalData({ ...personalData, email: e.target.value })}
                      placeholder="seuemail@exemplo.com"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Celular / Telefone *</label>
                    <input 
                      type="tel" 
                      required
                      value={personalData.phone}
                      onChange={(e) => setPersonalData({ ...personalData, phone: e.target.value })}
                      placeholder="(11) 99999-8888"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="max-w-xs space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">CPF do Comprador *</label>
                  <input 
                    type="text" 
                    required
                    value={personalData.cpf}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 11);
                      let formatted = digits;
                      if (digits.length > 3 && digits.length <= 6) {
                        formatted = `${digits.slice(0, 3)}.${digits.slice(3)}`;
                      } else if (digits.length > 6 && digits.length <= 9) {
                        formatted = `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
                      } else if (digits.length > 9) {
                        formatted = `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
                      }
                      setPersonalData({ ...personalData, cpf: formatted });
                    }}
                    placeholder="000.000.000-00"
                    className="w-full bg-gray-50 border border-blue-200/60 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none font-medium"
                  />
                  <p className="text-[9px] text-gray-400">Obrigatório para emissão e validação do pagamento no Mercado Pago.</p>
                </div>

                <div className="pt-4 flex justify-between gap-4">
                  <button 
                    onClick={onBackToCart}
                    className="bg-transparent hover:bg-gray-100 text-gray-500 font-bold text-xs py-2.5 px-6 rounded-xl transition-colors cursor-pointer"
                  >
                    Voltar ao Carrinho
                  </button>
                  <button 
                    onClick={() => handleNextStep('personal')}
                    className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2.5 px-8 rounded-xl transition-colors cursor-pointer"
                  >
                    Prosseguir para Endereço
                  </button>
                </div>
              </div>
            )}

            {/* 2. Address form */}
            {currentStep === 'address' && (
              <div className="space-y-4">
                <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                  <MapPin className="text-blue-600" size={18} />
                  <h2 className="text-base font-bold text-gray-900">Endereço de entrega</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">CEP *</label>
                    <input 
                      type="text" 
                      required
                      value={addressData.zipCode}
                      onChange={(e) => setAddressData({ ...addressData, zipCode: e.target.value })}
                      placeholder="01311-200"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Logradouro / Rua *</label>
                    <input 
                      type="text" 
                      required
                      value={addressData.street}
                      onChange={(e) => setAddressData({ ...addressData, street: e.target.value })}
                      placeholder="Avenida Paulista"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Número *</label>
                    <input 
                      type="text" 
                      required
                      value={addressData.number}
                      onChange={(e) => setAddressData({ ...addressData, number: e.target.value })}
                      placeholder="1000"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Complemento (Opcional)</label>
                    <input 
                      type="text" 
                      value={addressData.complement}
                      onChange={(e) => setAddressData({ ...addressData, complement: e.target.value })}
                      placeholder="Apto 42, Bloco B"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Bairro *</label>
                    <input 
                      type="text" 
                      required
                      value={addressData.neighborhood}
                      onChange={(e) => setAddressData({ ...addressData, neighborhood: e.target.value })}
                      placeholder="Bela Vista"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Cidade *</label>
                    <input 
                      type="text" 
                      required
                      value={addressData.city}
                      onChange={(e) => setAddressData({ ...addressData, city: e.target.value })}
                      placeholder="São Paulo"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Estado *</label>
                    <input 
                      type="text" 
                      required
                      value={addressData.state}
                      onChange={(e) => setAddressData({ ...addressData, state: e.target.value })}
                      placeholder="SP"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-between gap-4">
                  <button 
                    onClick={() => setCurrentStep('personal')}
                    className="bg-transparent hover:bg-gray-100 text-gray-500 font-bold text-xs py-2.5 px-6 rounded-xl transition-colors cursor-pointer"
                  >
                    Voltar aos Dados
                  </button>
                  <button 
                    onClick={() => handleNextStep('address')}
                    className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2.5 px-8 rounded-xl transition-colors cursor-pointer"
                  >
                    Prosseguir para Entrega
                  </button>
                </div>
              </div>
            )}

            {/* 3. Delivery Method selection */}
            {currentStep === 'delivery' && (
              <div className="space-y-4">
                <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                  <Truck className="text-blue-600" size={18} />
                  <h2 className="text-base font-bold text-gray-900">Método de entrega</h2>
                </div>

                <div className="space-y-3">
                  
                  {/* Single Free Shipping Option */}
                  <div className="flex items-center justify-between p-5 rounded-2xl border border-blue-600 bg-blue-50/40 ring-1 ring-blue-500 shadow-sm">
                    <div className="flex items-center space-x-3.5">
                      <div className="h-4 w-4 rounded-full border-4 border-blue-600 bg-white" />
                      <span className="text-sm font-black text-blue-900 uppercase tracking-wide">
                        frete gratis
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <span className="text-[10px] uppercase font-black tracking-wider bg-green-100 text-green-800 px-3 py-1 rounded-full">
                        selecionar
                      </span>
                      <span className="text-sm font-black text-green-600">
                        R$:00,00
                      </span>
                    </div>
                  </div>

                </div>

                <div className="pt-4 flex justify-between gap-4">
                  <button 
                    onClick={() => setCurrentStep('address')}
                    className="bg-transparent hover:bg-gray-100 text-gray-500 font-bold text-xs py-2.5 px-6 rounded-xl transition-colors cursor-pointer"
                  >
                    Voltar ao Endereço
                  </button>
                  <button 
                    onClick={() => handleNextStep('delivery')}
                    className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-2.5 px-8 rounded-xl transition-colors cursor-pointer"
                  >
                    Prosseguir para Pagamento
                  </button>
                </div>
              </div>
            )}

            {/* 4. Payment Gateway Forms */}
            {currentStep === 'payment' && (
              <form onSubmit={handlePaymentSubmit} className="space-y-6">
                
                <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                  <CreditCard className="text-blue-600" size={18} />
                  <h2 className="text-base font-bold text-gray-900">Informações de Pagamento</h2>
                </div>

                {/* Main Choice Tab triggers - Exclusively PIX */}
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl border-2 border-blue-600 bg-blue-50/40 text-blue-600 font-extrabold shadow-sm ring-1 ring-blue-500 flex flex-col items-center justify-center text-center">
                    <span className="text-3xl mb-1.5">⚡</span>
                    <span className="text-sm font-extrabold">Pagar via PIX (10% de Desconto Ativo)</span>
                    <span className="text-[11px] text-blue-700 mt-1">Sua compra é processada em tempo real com total segurança via Mercado Pago.</span>
                  </div>

                  <div className="p-5 bg-blue-50/50 border border-blue-100 rounded-2xl space-y-2">
                    <p className="text-xs font-bold text-blue-800 flex items-center gap-1.5 justify-center">
                      <span>⚡</span> Desconto PIX de 10% Ativo!
                    </p>
                    <p className="text-center text-[11px] text-gray-600 leading-relaxed">
                      Ao selecionar PIX, você ganha 10% de desconto adicional no subtotal de seus produtos. Após clicar em "Confirmar e Pagar", geramos uma chave copia e cola e o QR Code oficial diretamente com o Mercado Pago para aprovação automática e imediata.
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex justify-between gap-4">
                  <button 
                    type="button"
                    onClick={() => setCurrentStep('delivery')}
                    className="bg-transparent hover:bg-gray-100 text-gray-500 font-bold text-xs py-2.5 px-6 rounded-xl transition-colors cursor-pointer"
                  >
                    Voltar à Entrega
                  </button>
                  <button 
                    type="submit"
                    disabled={isProcessing}
                    className="bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-sm py-3 px-8 rounded-xl transition-all duration-300 shadow-md cursor-pointer disabled:opacity-50 flex items-center space-x-2"
                  >
                    {isProcessing ? (
                      <>
                        <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                        <span>Processando transação...</span>
                      </>
                    ) : (
                      <span>Confirmar e Pagar</span>
                    )}
                  </button>
                </div>

              </form>
            )}

          </div>

          {/* Right Column - Purchase Summary */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Summary details */}
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">Resumo do pedido</h3>
              
              {/* Items in summary list */}
              <div className="space-y-3.5 max-h-60 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex items-center space-x-2.5 text-xs">
                    <div className="w-10 h-10 rounded overflow-hidden shrink-0 bg-gray-50">
                      <img src={item.product.images[0]} alt={item.product.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-gray-800 line-clamp-1">{item.product.name}</h4>
                      <p className="text-gray-400 text-[10px]">Qtd: {item.quantity}</p>
                    </div>
                    <span className="font-bold text-gray-900">R$ {(item.product.price * item.quantity).toFixed(2).replace('.', ',')}</span>
                  </div>
                ))}
              </div>

              {/* Financial calculations */}
              <div className="border-t border-gray-100 pt-3 space-y-2 text-xs">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span className="font-bold text-gray-900">R$ {subtotal.toFixed(2).replace('.', ',')}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600 font-bold">
                    <span>Desconto Aplicado</span>
                    <span>- R$ {discount.toFixed(2).replace('.', ',')}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-500">
                  <span>Entrega</span>
                  <span className="font-bold text-green-600">
                    Grátis
                  </span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-gray-900 border-t border-gray-100 pt-3">
                  <span>Total Geral</span>
                  <span className="text-blue-600 text-base font-black">R$ {total.toFixed(2).replace('.', ',')}</span>
                </div>
              </div>

            </div>

            {/* Micro assurance credentials card */}
            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-2">
              <span className="flex items-center space-x-1 text-xs font-bold text-gray-800">
                <Lock size={12} className="text-green-500" />
                <span>Garantia Petzora</span>
              </span>
              <p className="text-[10px] text-gray-500 leading-relaxed">
                Nossos servidores são integrados aos maiores provedores de logística e gateways de pagamento do país (Stripe, Mercado Pago e PagSeguro), garantindo agilidade no envio e total privacidade financeira.
              </p>
            </div>

          </div>

        </div>
      ) : (
        
        /* Step 5: Purchase Confirmed Screen output */
        <div className="max-w-xl mx-auto bg-white p-8 rounded-3xl border border-gray-100 shadow-lg text-center space-y-6">
          {placedOrder?.status === 'pending' ? (
            <>
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center animate-pulse">
                  <span className="text-3xl">⚡</span>
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-xl font-black text-gray-900">
                  Aguardando Pagamento do PIX...
                </h2>
                <p className="text-xs text-gray-500">Seu pedido <span className="font-bold text-gray-900">#{placedOrder?.id}</span> foi reservado e está aguardando a transferência.</p>
                <p className="text-[11px] text-blue-600 font-bold bg-blue-50 py-1.5 px-3 rounded-full inline-block">Seu pedido será liberado de forma 100% automática após o pagamento.</p>
              </div>
            </>
          ) : (
            <>
              <div className="flex justify-center">
                <CheckCircle className="text-green-500 animate-bounce" size={64} />
              </div>

              <div className="space-y-2">
                <h2 className="text-xl font-black text-green-600">
                  Pagamento Confirmado!
                </h2>
                <p className="text-xs text-gray-500">Agradecemos a preferência! O número do seu pedido é <span className="font-bold text-gray-900">#{placedOrder?.id}</span></p>
                <p className="text-[11px] text-green-700 font-bold bg-green-50 py-1.5 px-3 rounded-full inline-block">Sua compra foi aprovada e já estamos preparando seus produtos para envio.</p>
              </div>
            </>
          )}

          {/* Payment specific help (PIX Code) */}
          {placedOrder?.paymentMethod === 'pix' && (
            <div className="p-5 bg-blue-50 border border-blue-100 rounded-2xl space-y-4 text-left">
              <div className="flex items-center space-x-2 text-blue-800 font-bold text-xs">
                <Barcode size={16} />
                <span>Pague com o PIX Copia e Cola</span>
              </div>
              <p className="text-[11px] text-gray-600">
                Copie o código PIX abaixo e faça o pagamento no aplicativo do seu banco para garantir o envio imediato do seu produto.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-2">
                <input 
                  type="text" 
                  readOnly 
                  value={placedOrder.paymentDetails?.pixCode || ""}
                  className="bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-500 w-full focus:outline-none font-mono text-ellipsis overflow-hidden"
                />
                <button 
                  onClick={() => {
                    if (placedOrder.paymentDetails?.pixCode) {
                      navigator.clipboard.writeText(placedOrder.paymentDetails.pixCode);
                      onShowNotification('Código PIX Copiado! Cole no seu aplicativo bancário para pagar.', 'success');
                    } else {
                      onShowNotification('Nenhum código PIX para copiar.', 'info');
                    }
                  }}
                  className="bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-colors shrink-0 flex items-center justify-center space-x-1"
                >
                  <Copy size={12} />
                  <span>Copiar Código</span>
                </button>
              </div>

              <div className="bg-blue-100/50 p-3 rounded-xl border border-blue-200 flex justify-between items-center text-xs">
                <span className="font-bold text-blue-900">Valor exato a ser pago:</span>
                <span className="font-black text-blue-700 text-sm">R$ {placedOrder?.total ? placedOrder.total.toFixed(2).replace('.', ',') : "39,90"}</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-gray-100 flex flex-col items-center justify-center transition-all duration-300 animate-in fade-in duration-500 shadow-xs">
                <div className="flex flex-col items-center space-y-3">
                  <div className="relative flex items-center justify-center p-2 bg-slate-50 rounded-xl border border-slate-100">
                    {placedOrder.paymentDetails?.pixCode ? (
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(placedOrder.paymentDetails.pixCode)}`}
                        alt="QR Code Pix" 
                        className="h-44 w-44 object-contain shadow-xs bg-white p-2 rounded-lg border border-gray-100 transition-opacity duration-300"
                        referrerPolicy="no-referrer"
                      />
                    ) : placedOrder.paymentDetails?.pixQrCodeBase64 ? (
                      <img 
                        src={placedOrder.paymentDetails.pixQrCodeBase64.startsWith('data:') 
                          ? placedOrder.paymentDetails.pixQrCodeBase64 
                          : `data:image/png;base64,${placedOrder.paymentDetails.pixQrCodeBase64}`
                        } 
                        alt="QR Code Pix" 
                        className="h-44 w-44 object-contain shadow-xs bg-white p-2 rounded-lg border border-gray-100 transition-opacity duration-300"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="h-32 w-32 bg-gray-900 rounded flex items-center justify-center text-white text-[10px] text-center p-2 font-mono">
                        [ QR CODE PIX SIMULADO ]
                      </div>
                    )}
                  </div>
                  
                  {placedOrder.status === 'pending' ? (
                    <div className="flex flex-col items-center space-y-1.5 animate-in fade-in duration-300">
                      <div className="flex items-center space-x-2 text-blue-700 bg-blue-50 px-3.5 py-1.5 rounded-full border border-blue-200/70 shadow-xs">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />
                        <span className="text-[11px] font-bold">Aguardando confirmação do Webhook...</span>
                      </div>
                      <span className="text-[9px] text-gray-400 font-semibold">Válido por 1 hora • Atualização em tempo real</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-1.5 text-green-700 bg-green-50 px-3 py-1 rounded-full border border-green-200 text-xs font-bold animate-in fade-in duration-300">
                      <CheckCircle size={14} className="text-green-600" />
                      <span>Pago com sucesso ✓</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Payment specific help (Credit/Debit Card) */}
          {(placedOrder?.paymentMethod === 'credit_card' || placedOrder?.paymentMethod === 'debit_card') && (
            <div className="p-5 bg-green-50 border border-green-100 rounded-2xl space-y-4 text-left">
              <div className="flex items-center space-x-2 text-green-800 font-bold text-xs">
                <CheckCircle size={16} className="text-green-600" />
                <span>Pagamento Aprovado via Cartão de {placedOrder.paymentMethod === 'credit_card' ? 'Crédito' : 'Débito'}</span>
              </div>
              <p className="text-[11px] text-gray-600">
                Seu pagamento foi processado e aprovado em tempo real com segurança através do Checkout Transparente do Mercado Pago.
              </p>
              
              <div className="bg-white p-3.5 rounded-xl border border-gray-100 space-y-1.5 text-gray-600">
                <div className="flex justify-between text-[11px]">
                  <span className="font-medium text-gray-400">Titular do Cartão:</span>
                  <span className="font-bold text-gray-700">{placedOrder.paymentDetails?.cardHolder || 'TITULAR DO CARTÃO'}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="font-medium text-gray-400">Número do Cartão:</span>
                  <span className="font-bold text-gray-700">•••• •••• •••• {placedOrder.paymentDetails?.cardLastFour || '4321'}</span>
                </div>
                {placedOrder.paymentMethod === 'credit_card' && (
                  <div className="flex justify-between text-[11px]">
                    <span className="font-medium text-gray-400">Parcelamento:</span>
                    <span className="font-bold text-gray-700">{placedOrder.paymentDetails?.installments || '1'}x de R$ {(placedOrder.total / Number(placedOrder.paymentDetails?.installments || '1')).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[11px]">
                  <span className="font-medium text-gray-400">Status da Transação:</span>
                  <span className="font-black text-green-600 uppercase">Aprovado</span>
                </div>
              </div>
            </div>
          )}

          {/* Payment specific help (Boleto Code) */}
          {placedOrder?.paymentMethod === 'boleto' && (
            <div className="p-5 bg-orange-50 border border-orange-100 rounded-2xl space-y-4 text-left">
              <div className="flex items-center space-x-2 text-orange-800 font-bold text-xs">
                <Barcode size={16} />
                <span>Boleto Bancário Gerado</span>
              </div>
              <p className="text-[11px] text-gray-600">
                Copie a linha digitável abaixo para pagar no aplicativo do seu banco, ou faça o download do documento em PDF.
              </p>
              
              {placedOrder.paymentDetails?.boletoBarcode ? (
                <div className="flex items-stretch">
                  <input 
                    type="text" 
                    readOnly 
                    value={placedOrder.paymentDetails.boletoBarcode}
                    className="bg-white border border-gray-200 rounded-l-xl px-3 py-2 text-[10px] text-gray-500 w-full focus:outline-none font-mono"
                  />
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(placedOrder.paymentDetails?.boletoBarcode || '');
                      onShowNotification('Linha digitável do Boleto copiada com sucesso!', 'success');
                    }}
                    className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs px-4 rounded-r-xl cursor-pointer transition-colors shrink-0 flex items-center"
                  >
                    <Copy size={12} />
                  </button>
                </div>
              ) : (
                <p className="text-xs text-amber-700 font-bold">Código de barra pendente de processamento pelo banco emissor.</p>
              )}

              {placedOrder.paymentDetails?.boletoUrl ? (
                <div className="flex justify-center">
                  <a
                    href={placedOrder.paymentDetails.boletoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 font-bold text-xs py-2 px-4 rounded-xl cursor-pointer transition-colors flex items-center space-x-1.5"
                  >
                    <span>📥</span>
                    <span>Visualizar PDF do Boleto</span>
                  </a>
                </div>
              ) : (
                <p className="text-xs text-amber-700 text-center font-bold">Documento PDF indisponível no momento.</p>
              )}
            </div>
          )}

          {/* Delivery estimate address block */}
          <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 text-xs text-left space-y-1.5">
            <p className="font-bold text-gray-900">Previsão e Endereço de Entrega:</p>
            <p className="text-gray-600">
              {placedOrder?.address.street}, {placedOrder?.address.number} - {placedOrder?.address.complement ? `${placedOrder?.address.complement} - ` : ''} {placedOrder?.address.neighborhood}, {placedOrder?.address.city} - {placedOrder?.address.state}
            </p>
            <p className="text-[11px] text-blue-600 font-semibold">
              Estimated delivery: {deliveryMethod === 'express' ? '1 a 3 dias úteis (Entrega Expressa)' : '4 a 8 dias úteis (PAC Padrão)'}
            </p>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => onBackToShop ? onBackToShop() : window.location.reload()}
              className="flex-1 bg-blue-600 hover:bg-orange-500 text-white font-bold text-xs py-3 rounded-xl transition-colors cursor-pointer"
            >
              Voltar ao Início
            </button>
          </div>

        </div>

      )}

      {showPixSuccessModal && placedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-blue-50 text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
            {/* Close button */}
            <button 
              onClick={() => setShowPixSuccessModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer p-1.5 rounded-full hover:bg-gray-100 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {placedOrder.status === 'pending' ? (
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mb-2">
                  <span className="text-xl">⚡</span>
                </div>
                <h3 className="text-lg font-black text-gray-900">Aguardando Pagamento do PIX</h3>
                <p className="text-xs text-gray-500 mt-1">Efetue a transferência agora no aplicativo do seu banco para que possamos liberar seu pedido imediatamente.</p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mb-2">
                  <span className="text-xl text-green-600">✓</span>
                </div>
                <h3 className="text-lg font-black text-green-600">Pagamento Confirmado!</h3>
                <p className="text-xs text-gray-500 mt-1">Agradecemos a preferência! Seu pedido foi aprovado e já está sendo preparado.</p>
              </div>
            )}

            <div className="bg-blue-100/50 p-3 rounded-xl border border-blue-200 flex justify-between items-center text-xs text-left">
              <span className="font-bold text-blue-900">Valor exato a ser pago:</span>
              <span className="font-black text-blue-700 text-sm">R$ {placedOrder?.total ? placedOrder.total.toFixed(2).replace('.', ',') : "39,90"}</span>
            </div>

            {/* QR Code */}
            <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 flex flex-col items-center justify-center transition-all duration-300 animate-in fade-in duration-500">
              <div className="relative flex items-center justify-center p-2 bg-white rounded-2xl border border-gray-100 shadow-xs">
                {placedOrder.paymentDetails?.pixCode ? (
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(placedOrder.paymentDetails.pixCode)}`}
                    alt="QR Code Pix" 
                    className="h-44 w-44 object-contain rounded-xl transition-opacity duration-300"
                    referrerPolicy="no-referrer"
                  />
                ) : placedOrder.paymentDetails?.pixQrCodeBase64 ? (
                  <img 
                    src={placedOrder.paymentDetails.pixQrCodeBase64.startsWith('data:') 
                      ? placedOrder.paymentDetails.pixQrCodeBase64 
                      : `data:image/png;base64,${placedOrder.paymentDetails.pixQrCodeBase64}`
                    } 
                    alt="QR Code Pix" 
                    className="h-44 w-44 object-contain rounded-xl transition-opacity duration-300"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="h-36 w-36 bg-gray-900 rounded-xl flex items-center justify-center text-white text-[10px] text-center p-2 font-mono">
                    [ QR CODE PIX SIMULADO ]
                  </div>
                )}
              </div>
              {placedOrder.status === 'pending' ? (
                <div className="mt-3 flex flex-col items-center space-y-1 animate-in fade-in duration-300">
                  <div className="flex items-center space-x-2 text-blue-700 bg-blue-50/90 px-3.5 py-1.5 rounded-full border border-blue-200/70 shadow-xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />
                    <span className="text-[11px] font-bold">Aguardando confirmação do Webhook...</span>
                  </div>
                  <span className="text-[10px] text-gray-400 font-medium">Aprovação automática e instantânea assim que pago</span>
                </div>
              ) : (
                <div className="mt-3 flex items-center space-x-1.5 text-green-700 bg-green-50 px-3.5 py-1.5 rounded-full border border-green-200 text-xs font-bold animate-in fade-in duration-300">
                  <CheckCircle size={14} className="text-green-600" />
                  <span>Pago com sucesso ✓</span>
                </div>
              )}
            </div>

            {/* Copia e Cola Input and Button */}
            <div className="space-y-2 text-left">
              <label className="text-xs font-extrabold text-gray-700 block">PIX Copia e Cola</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input 
                  type="text" 
                  readOnly 
                  value={placedOrder.paymentDetails?.pixCode || ""}
                  className="bg-gray-50 px-3 py-2.5 text-[10px] text-gray-600 w-full focus:outline-none font-mono text-ellipsis overflow-hidden rounded-xl border border-gray-200"
                />
                <button 
                  onClick={() => {
                    if (placedOrder.paymentDetails?.pixCode) {
                      navigator.clipboard.writeText(placedOrder.paymentDetails.pixCode);
                      onShowNotification('Código PIX Copiado com sucesso!', 'success');
                    }
                  }}
                  className="bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-colors shrink-0 flex items-center justify-center"
                >
                  Copiar Código
                </button>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => setShowPixSuccessModal(false)}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-extrabold text-xs py-3 rounded-xl transition-colors cursor-pointer"
              >
                Fechar janela
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
