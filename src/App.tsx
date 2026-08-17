import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  MessageSquare, 
  Send, 
  Clock, 
  CheckCircle, 
  Phone, 
  Mail, 
  MapPin, 
  ThumbsUp,
  SlidersHorizontal 
} from 'lucide-react';

import Header from './components/Header';
import Hero from './components/Hero';
import Benefits from './components/Benefits';
import ProductGrid from './components/ProductGrid';
import ProductDetail from './components/ProductDetail';
import SidebarCart from './components/SidebarCart';
import Checkout from './components/Checkout';
import AccountPanel from './components/AccountPanel';
import AdminPanel from './components/AdminPanel';
import PolicyPages from './components/PolicyPages';
import AuthModal from './components/AuthModal';
import Footer from './components/Footer';
import ScrollProgressBar from './components/ScrollProgressBar';
import ScrollToTopButton from './components/ScrollToTopButton';
import ScrollMarquee from './components/ScrollMarquee';
import TrustStats from './components/TrustStats';
import TestimonialsScroll from './components/TestimonialsScroll';
import CategoryParallaxBanners from './components/CategoryParallaxBanners';
import InteractiveHowItWorks from './components/InteractiveHowItWorks';
import FaqAccordionSection from './components/FaqAccordionSection';
import { motion, Variants } from 'motion/react';

import { Product, CartItem, Order, User } from './types';
import { INITIAL_PRODUCTS } from './data/products';

const appWrapperVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
      staggerChildren: 0.1,
      delayChildren: 0.05,
    },
  },
};

const headerVariants: Variants = {
  hidden: { opacity: 0, y: -16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const mainContentVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const footerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export default function App() {
  
  // 1. Dynamic Catalog and Orders State.
  // The cached copy only avoids an empty first paint: the catalog (and above all
  // the prices) is owned by the server and refreshed from /api/products below.
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('petzora_products');
    if (saved) {
      try {
        return JSON.parse(saved) as Product[];
      } catch (e) {
        return INITIAL_PRODUCTS;
      }
    }
    return INITIAL_PRODUCTS;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('petzora_orders');
    return saved ? JSON.parse(saved) : [];
  });

  const [adminOrders, setAdminOrders] = useState<Order[]>([]);

  // 2. User & Wishlist States - Load from localStorage to keep user logged in on reload
  const [activeUser, setActiveUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('petzora_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // The cached copy is never trusted for privileges: it starts as a plain
        // customer and /api/me replaces it with the server side record.
        if (parsed && parsed.email) {
          parsed.role = 'customer';
        }
        return parsed;
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    const saved = localStorage.getItem('petzora_wishlist');
    return saved ? JSON.parse(saved) : [];
  });

  // Manage login vs. registration modes
  const [isRegistering, setIsRegistering] = useState(false);
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  // 3. Cart & Shipping state
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('petzora_cart');
    return saved ? JSON.parse(saved) : [];
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  // 4. Client View Management
  const [activeView, setActiveView] = useState<string>('home'); // home, shop, cachorros, promocoes, contato, checkout, conta, conta-favoritos, admin, policy pages
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [activePolicy, setActivePolicy] = useState<string>('sobre');

  // 5. Auth Modal trigger
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // 6. Contact Form States
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: 'Dúvida Geral', msg: '' });

  // 7. Toast Alerts Notifications
  const [notifications, setNotifications] = useState<Array<{ id: string, msg: string, type: 'success' | 'info' }>>([]);

  // 8. Theme state (light / dark) with localStorage persistence
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('petzora_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  // Sync theme with document class and localStorage
  useEffect(() => {
    localStorage.setItem('petzora_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    triggerNotification(theme === 'light' ? '🌙 Modo escuro ativado' : '☀️ Modo claro ativado', 'info');
  };

  const handleSetTheme = (newTheme: 'light' | 'dark') => {
    setTheme(newTheme);
    triggerNotification(newTheme === 'dark' ? '🌙 Modo escuro ativado' : '☀️ Modo claro ativado', 'info');
  };

  // Sync state with localStorage
  useEffect(() => {
    localStorage.setItem('petzora_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('petzora_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('petzora_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('petzora_wishlist', JSON.stringify(wishlist));
    if (activeUser) {
      const updatedUser = { ...activeUser, wishlist };
      localStorage.setItem('petzora_user', JSON.stringify(updatedUser));
    }
  }, [wishlist]);

  useEffect(() => {
    if (activeUser) {
      // Cached for a faster first paint only. Authorization is carried by the
      // httpOnly session cookie issued by the server and is re-checked in /api/me.
      localStorage.setItem('petzora_user', JSON.stringify(activeUser));
    } else {
      localStorage.removeItem('petzora_user');
    }
  }, [activeUser]);

  // Load the authoritative catalog from the server.
  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        if (!res.ok || cancelled) return;
        const serverProducts = await res.json();
        if (Array.isArray(serverProducts) && serverProducts.length > 0) {
          setProducts(serverProducts);
        }
      } catch (err) {
        console.warn('Não foi possível carregar o catálogo do servidor, usando cache local:', err);
      }
    };

    fetchProducts();
    return () => { cancelled = true; };
  }, []);

  // Validate the cached user against the server session on startup. If the
  // session cookie is gone or expired the local copy is discarded.
  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      try {
        const res = await fetch('/api/me');
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          if (data?.user) {
            setActiveUser(prev => ({ ...(prev || {}), ...data.user }));
            setWishlist(data.user.wishlist || []);
          }
        } else if (res.status === 401) {
          setActiveUser(null);
        }
      } catch (err) {
        console.warn('Não foi possível validar a sessão com o servidor:', err);
      }
    };

    restoreSession();
    return () => { cancelled = true; };
  }, []);

  // Sync orders with backend when user logs in/updates + Poll every 10 seconds for real-time logistics/payment updates
  useEffect(() => {
    if (!activeUser) {
      setOrders([]);
      return;
    }

    const fetchOrders = async () => {
      try {
        const res = await fetch('/api/orders');
        const contentType = res.headers.get("content-type");
        if (res.ok && contentType && contentType.includes("application/json")) {
          const serverOrders = await res.json();
          if (Array.isArray(serverOrders)) {
            setOrders(serverOrders);
            
            // Sync with activeUser.orders safely without looping since dependency is only activeUser?.email
            setActiveUser(prev => {
              if (!prev) return null;
              if (JSON.stringify(prev.orders) !== JSON.stringify(serverOrders)) {
                return { ...prev, orders: serverOrders };
              }
              return prev;
            });
          }
        }
      } catch (err) {
        console.warn("Could not sync orders from server, using local state:", err);
      }
    };

    fetchOrders();

    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, [activeUser?.email]);

  // Sync admin orders with backend when admin is on the admin dashboard + Poll every 10 seconds
  useEffect(() => {
    // Cosmetic gate only: the server authorizes this route through the session.
    if (activeUser?.role !== 'admin' || activeView !== 'admin') {
      setAdminOrders([]);
      return;
    }

    const fetchAdminOrders = async () => {
      try {
        const res = await fetch('/api/admin/orders');
        const contentType = res.headers.get("content-type");
        if (res.ok && contentType && contentType.includes("application/json")) {
          const serverOrders = await res.json();
          if (Array.isArray(serverOrders)) {
            setAdminOrders(serverOrders);
          }
        }
      } catch (err) {
        console.warn("Could not sync admin orders from server:", err);
      }
    };

    fetchAdminOrders();

    const interval = setInterval(fetchAdminOrders, 10000);
    return () => clearInterval(interval);
  }, [activeUser?.email, activeUser?.role, activeView]);

  // Toast notifier helper
  const triggerNotification = (msg: string, type: 'success' | 'info' = 'success') => {
    const id = `notif-${Date.now()}`;
    setNotifications(prev => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4000);
  };

  // Automatic payment status checker for pending orders
  useEffect(() => {
    const pendingOrders = orders.filter(o => o.status === 'pending' && o.paymentDetails?.paymentId);
    if (pendingOrders.length === 0) return;

    const interval = setInterval(() => {
      pendingOrders.forEach(async (order) => {
        try {
          const paymentId = order.paymentDetails?.paymentId;
          const res = await fetch(`/api/mercadopago/payment-status/${paymentId}`);
          const contentType = res.headers.get("content-type");
          if (res.ok && contentType && contentType.includes("application/json")) {
            const data = await res.json();
            if (data.status === 'approved') {
              setOrders(prevOrders => 
                prevOrders.map(o => o.id === order.id ? { ...o, status: 'processing' } : o)
              );
              setAdminOrders(prevAdmin => {
                const updated = { ...order, status: 'processing' as const };
                const filtered = prevAdmin.filter(o => o.id !== order.id);
                return [updated, ...filtered];
              });
              setActiveUser(prevUser => {
                if (!prevUser) return null;
                return {
                  ...prevUser,
                  orders: prevUser.orders.map(o => o.id === order.id ? { ...o, status: 'processing' } : o)
                };
              });
              triggerNotification(`Pagamento do pedido #${order.id} confirmado com sucesso!`, 'success');
            }
          }
        } catch (error) {
          console.warn("Erro ao verificar status de pagamento:", error);
        }
      });
    }, 8000);

    return () => clearInterval(interval);
  }, [orders]);

  // Add / edit / delete catalog handlers (Admin Panel triggers).
  // Every change goes through the server, which is the price authority; the
  // local state is only updated once the server accepted the change.
  const handleAddProduct = async (newProd: Product) => {
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProd)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        triggerNotification(data.error || 'Não foi possível cadastrar o produto.', 'info');
        return;
      }
      setProducts(prev => [data.product, ...prev]);
      triggerNotification('Produto cadastrado com sucesso!', 'success');
    } catch (err) {
      console.error('Erro ao cadastrar produto:', err);
      triggerNotification('Erro de conexão ao cadastrar o produto.', 'info');
    }
  };

  const handleUpdateProduct = async (updatedProd: Product) => {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(updatedProd.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProd)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        triggerNotification(data.error || 'Não foi possível salvar o produto.', 'info');
        return;
      }
      setProducts(prev => prev.map(p => p.id === data.product.id ? data.product : p));
      triggerNotification('Produto atualizado com sucesso!', 'success');
    } catch (err) {
      console.error('Erro ao atualizar produto:', err);
      triggerNotification('Erro de conexão ao salvar o produto.', 'info');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        triggerNotification(data.error || 'Não foi possível remover o produto.', 'info');
        return;
      }
      setProducts(prev => prev.filter(p => p.id !== productId));
      triggerNotification('Produto removido do catálogo.', 'info');
    } catch (err) {
      console.error('Erro ao remover produto:', err);
      triggerNotification('Erro de conexão ao remover o produto.', 'info');
    }
  };

  // Order status management
  const handleUpdateOrderStatus = async (orderId: string, status: Order['status']) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
    setAdminOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
    
    // Also update order status in user orders list if activeUser is the buyer
    if (activeUser) {
      const updatedOrders = activeUser.orders.map(o => o.id === orderId ? { ...o, status } : o);
      setActiveUser({ ...activeUser, orders: updatedOrders });
    }

    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
    } catch (err) {
      console.error("Error updating order status on server:", err);
    }

    triggerNotification(`Pedido #${orderId} alterado para: ${status}!`, 'info');
  };

  // Order tracking code management
  const handleUpdateOrderTracking = async (orderId: string, trackingCode: string) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, trackingCode } : o));
    setAdminOrders(prev => prev.map(o => o.id === orderId ? { ...o, trackingCode } : o));
    
    // Also update order tracking in user orders list if activeUser is the buyer
    if (activeUser) {
      const updatedOrders = activeUser.orders.map(o => o.id === orderId ? { ...o, trackingCode } : o);
      setActiveUser({ ...activeUser, orders: updatedOrders });
    }

    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingCode })
      });
    } catch (err) {
      console.error("Error updating tracking code on server:", err);
    }

    triggerNotification(`Código de rastreamento salvo para o pedido #${orderId}!`, 'success');
  };

  // Keep activeUser orders list in sync with global orders list
  useEffect(() => {
    if (activeUser && activeUser.orders) {
      let updated = false;
      const syncedOrders = activeUser.orders.map(uo => {
        const globalOrder = orders.find(go => go.id === uo.id);
        if (globalOrder) {
          const hasTrackingChanged = globalOrder.trackingCode !== uo.trackingCode;
          const hasStatusChanged = globalOrder.status !== uo.status;
          const hasHistoryChanged = JSON.stringify(globalOrder.trackingHistory) !== JSON.stringify(uo.trackingHistory);
          
          if (hasTrackingChanged || hasStatusChanged || hasHistoryChanged) {
            updated = true;
            return { 
              ...uo, 
              trackingCode: globalOrder.trackingCode, 
              status: globalOrder.status,
              trackingHistory: globalOrder.trackingHistory
            };
          }
        }
        return uo;
      });
      if (updated) {
        setActiveUser(prev => prev ? { ...prev, orders: syncedOrders } : null);
      }
    }
  }, [orders]);

  // Wishlist toggle
  const handleToggleWishlist = (productId: string) => {
    if (wishlist.includes(productId)) {
      setWishlist(prev => prev.filter(id => id !== productId));
      triggerNotification('Produto removido dos favoritos.', 'info');
    } else {
      setWishlist(prev => [...prev, productId]);
      triggerNotification('Produto favoritado!', 'success');
    }
  };

  // Cart operations
  const handleAddToCart = (product: Product, quantity: number) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
    triggerNotification(`${quantity}x ${product.name.slice(0, 25)}... adicionado ao carrinho!`, 'success');
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
    triggerNotification('Item removido do carrinho.', 'info');
  };

  const handleUpdateCartQty = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveFromCart(productId);
      return;
    }
    setCart(prev => prev.map(item => 
      item.product.id === productId ? { ...item, quantity } : item
    ));
  };

  // --- Mandatory Login ---
  const [manualEmail, setManualEmail] = useState('');
  const [manualPassword, setManualPassword] = useState('');

  // Password recovery flow states
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<'email' | 'code' | 'reset'>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isSubmittingForgot, setIsSubmittingForgot] = useState(false);

  // Password recovery handlers
  const handleForgotEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      triggerNotification('Por favor, digite seu e-mail.', 'info');
      return;
    }
    setIsSubmittingForgot(true);
    try {
      const res = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        triggerNotification(data.error || 'Erro ao solicitar código de recuperação.', 'info');
        return;
      }
      triggerNotification('Código de verificação enviado para o seu e-mail!', 'success');
      setForgotStep('code');
    } catch (err) {
      console.error(err);
      triggerNotification('Erro ao conectar ao servidor.', 'info');
    } finally {
      setIsSubmittingForgot(false);
    }
  };

  const handleVerifyCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotCode) {
      triggerNotification('Por favor, digite o código de 6 dígitos enviado ao seu e-mail.', 'info');
      return;
    }
    setIsSubmittingForgot(true);
    try {
      const res = await fetch('/api/verify-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail, code: forgotCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        triggerNotification(data.error || 'Código inválido ou expirado.', 'info');
        return;
      }
      triggerNotification('Código verificado com sucesso! Redefina sua senha abaixo.', 'success');
      setForgotStep('reset');
    } catch (err) {
      console.error(err);
      triggerNotification('Erro ao conectar ao servidor.', 'info');
    } finally {
      setIsSubmittingForgot(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || !confirmNewPassword) {
      triggerNotification('Preencha os campos de senha.', 'info');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      triggerNotification('As senhas novas não coincidem.', 'info');
      return;
    }
    if (newPassword.length < 6) {
      triggerNotification('A senha nova deve ter pelo menos 6 caracteres.', 'info');
      return;
    }
    setIsSubmittingForgot(true);
    try {
      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail, code: forgotCode, password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        triggerNotification(data.error || 'Erro ao redefinir a senha.', 'info');
        return;
      }
      triggerNotification('Senha redefinida com sucesso! Faça login com a nova senha.', 'success');
      // Reset forgot states
      setIsForgotPasswordOpen(false);
      setForgotStep('email');
      setForgotEmail('');
      setForgotCode('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      console.error(err);
      triggerNotification('Erro ao conectar ao servidor.', 'info');
    } finally {
      setIsSubmittingForgot(false);
    }
  };

  // Login handler with user-entered information (Cart & Tracking history)
  const handleLoginSuccess = (user: User) => {
    // Determine details
    const finalFirstName = user.firstName || 'Cliente';
    const finalLastName = user.lastName || '';
    
    // The role comes from the authenticated server response, never from the e-mail.
    const userRole: 'admin' | 'customer' = user.role === 'admin' ? 'admin' : 'customer';

    const loggedUser: User = {
      ...user,
      firstName: finalFirstName,
      lastName: finalLastName,
      role: userRole,
      phone: user.phone || '',
      addresses: user.addresses || [],
      orders: user.orders || []
    };

    setActiveUser(loggedUser);
    setWishlist(loggedUser.wishlist || []);

    // Keep current cart items instead of overwriting with preloaded demo items
    setOrders(loggedUser.orders);

    // Direct user straight to her Account tab
    setActiveView('conta');
    triggerNotification(`Olá ${finalFirstName}! Seja bem-vindo(a) à sua conta Petzora.`, 'success');
  };

  const handleManualLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualEmail || !manualEmail.includes('@')) {
      triggerNotification('Por favor, digite um e-mail válido.', 'info');
      return;
    }

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: manualEmail, password: manualPassword }),
      });

      if (!response.ok) {
        const errData = await response.json();
        triggerNotification(errData.error || 'Erro ao realizar login.', 'info');
        return;
      }

      const data = await response.json();
      if (data.success && data.user) {
        handleLoginSuccess(data.user);
      }
    } catch (err) {
      console.error('Erro no login manual:', err);
      triggerNotification('Erro de conexão com o servidor.', 'info');
    }
  };

  const handleManualRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerName.trim()) {
      triggerNotification('Por favor, digite seu nome completo.', 'info');
      return;
    }
    if (!registerEmail || !registerEmail.includes('@')) {
      triggerNotification('Por favor, digite um e-mail válido.', 'info');
      return;
    }
    if (registerPassword.length < 6) {
      triggerNotification('A senha secreta deve ter pelo menos 6 caracteres.', 'info');
      return;
    }
    if (registerPassword !== registerConfirmPassword) {
      triggerNotification('As senhas digitadas não coincidem.', 'info');
      return;
    }
    if (!acceptedTerms) {
      triggerNotification('Você precisa aceitar os Termos de Privacidade para continuar.', 'info');
      return;
    }

    const nameParts = registerName.trim().split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ') || '';

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName,
          lastName,
          email: registerEmail,
          phone: registerPhone,
          password: registerPassword,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        triggerNotification(errData.error || 'Erro ao criar conta.', 'info');
        return;
      }

      const data = await response.json();
      if (data.success && data.user) {
        handleLoginSuccess(data.user);
        
        // Clear registration fields
        setRegisterName('');
        setRegisterEmail('');
        setRegisterPhone('');
        setRegisterPassword('');
        setRegisterConfirmPassword('');
        setAcceptedTerms(false);
        setIsRegistering(false);
      }
    } catch (err) {
      console.error('Erro de registro manual:', err);
      triggerNotification('Erro de conexão ao criar conta.', 'info');
    }
  };

  const handleLogout = async () => {
    // Drop the server session first so the httpOnly cookie stops authorizing requests.
    try {
      await fetch('/api/logout', { method: 'POST' });
    } catch (err) {
      console.warn('Não foi possível encerrar a sessão no servidor:', err);
    }

    setActiveUser(null);
    setWishlist([]);
    setCart([]);
    setOrders([]);
    localStorage.removeItem('petzora_user');
    localStorage.removeItem('petzora_cart');
    localStorage.removeItem('petzora_orders');
    localStorage.removeItem('petzora_wishlist');
    setActiveView('home');
    triggerNotification('Desconectado com sucesso da conta Petzora.', 'info');
  };

  // Profile data saver
  const handleUpdateProfile = (updatedUser: User) => {
    setActiveUser(updatedUser);
  };

  // Checkout Finish callback
  const handleCheckoutSuccess = async (placedOrder: Order) => {
    // Save to global orders state
    setOrders(prev => {
      const exists = prev.some(o => o.id === placedOrder.id);
      if (exists) {
        return prev.map(o => o.id === placedOrder.id ? placedOrder : o);
      }
      return [placedOrder, ...prev];
    });
    
    // Only insert/list in the admin panel if the order is already paid/approved
    if (placedOrder.status !== 'pending') {
      setAdminOrders(prev => {
        const filtered = prev.filter(o => o.id !== placedOrder.id);
        return [placedOrder, ...filtered];
      });
    } else {
      setAdminOrders(prev => prev.filter(o => o.id !== placedOrder.id));
    }

    // Save to current user orders lists
    if (activeUser) {
      setActiveUser(prevUser => {
        if (!prevUser) return null;
        const exists = prevUser.orders.some(o => o.id === placedOrder.id);
        const updatedOrders = exists
          ? prevUser.orders.map(o => o.id === placedOrder.id ? placedOrder : o)
          : [placedOrder, ...prevUser.orders];
        return {
          ...prevUser,
          orders: updatedOrders
        };
      });
    }

    // Save to server
    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(placedOrder)
      });
    } catch (err) {
      console.error("Error saving new order to server:", err);
    }

    // Deduct stocks from products catalogs (only on initial order placement - when cart is not empty)
    if (cart.length > 0) {
      setProducts(prevProducts => {
        return prevProducts.map(p => {
          const orderItem = placedOrder.items.find(item => item.productId === p.id);
          if (orderItem) {
            return {
              ...p,
              stock: Math.max(0, p.stock - orderItem.quantity)
            };
          }
          return p;
        });
      });
      // Clear shopping cart
      setCart([]);
    }

    if (placedOrder.status === 'processing') {
      triggerNotification('Pagamento PIX confirmado com sucesso!', 'success');
    } else {
      triggerNotification('Pedido gerado com sucesso! Aguardando o PIX.', 'info');
    }
  };

  // Routing and visual selectors
  const handleNavigation = (view: string) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    if (view === 'conta-favoritos') {
      if (!activeUser) {
        setIsAuthOpen(true);
        triggerNotification('Efetue login para visualizar seus favoritos.', 'info');
        return;
      }
      setActiveView('conta');
      return;
    }

    if (view === 'conta') {
      if (!activeUser) {
        setIsAuthOpen(true);
        triggerNotification('Faça login para gerenciar sua conta.', 'info');
        return;
      }
      setActiveView('conta');
      return;
    }

    if (view.startsWith('pol-') || view === 'faq' || view === 'sobre') {
      setActivePolicy(view);
      setActiveView('policy');
      return;
    }

    setActiveView(view);
    setActiveProduct(null);
  };

  const handleSelectProduct = (product: Product) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveProduct(product);
  };

  // Submit Contact Us form
  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerNotification('Mensagem enviada com sucesso! Responderemos em breve.', 'success');
    setContactForm({ name: '', email: '', subject: 'Dúvida Geral', msg: '' });
  };

  if (!activeUser) {
    return (
      <div id="mandatory-login-screen" className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-y-auto overflow-x-hidden selection:bg-blue-100 selection:text-blue-950 text-white font-sans py-12">
         {/* Beautiful styled background blobs */}
         <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
           <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] rounded-full bg-blue-600/10 blur-[120px]"></div>
           <div className="absolute -bottom-[10%] -right-[10%] w-[50%] h-[50%] rounded-full bg-orange-500/10 blur-[120px]"></div>
         </div>
         
         <div className="relative z-10 w-full max-w-lg bg-[#18181b]/95 backdrop-blur-xl border border-neutral-800 p-6 sm:p-8 rounded-[32px] shadow-2xl space-y-6">
           {/* Brand title */}
           <div className="text-center space-y-2">
             <span className="text-3xl font-black tracking-tight text-white font-display">Pet<span className="text-orange-500">zora</span></span>
             <p className="text-[10px] uppercase font-bold tracking-widest text-neutral-400">Tudo para quem faz parte da família.</p>
           </div>
           
            {isForgotPasswordOpen ? (
              /* FORGOT PASSWORD WIZARD SCREEN */
              <div className="space-y-4">
                {forgotStep === 'email' && (
                  <form onSubmit={handleForgotEmailSubmit} className="space-y-4 animate-fadeIn">
                    <h3 className="font-extrabold text-base text-gray-200 text-center uppercase tracking-wider">Recuperação de Senha</h3>
                    <p className="text-xs text-neutral-400 text-center leading-relaxed">
                      Informe seu e-mail cadastrado. Enviaremos um código de verificação de 6 dígitos para você redefinir sua senha com segurança.
                    </p>

                    <div className="space-y-1 text-xs">
                      <label className="font-bold text-neutral-300">Seu E-mail Cadastrado</label>
                      <input 
                        type="email" 
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="seuemail@exemplo.com"
                        className="w-full bg-neutral-900/50 border border-neutral-800 focus:border-blue-500 text-white rounded-xl py-3 px-4 focus:ring-1 focus:ring-blue-500/30 focus:outline-none transition-colors"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingForgot}
                      className="w-full bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-xs py-3.5 rounded-xl transition-all shadow-md cursor-pointer uppercase tracking-wider disabled:opacity-50"
                    >
                      {isSubmittingForgot ? 'Enviando...' : 'Avançar'}
                    </button>

                    <button 
                      type="button"
                      onClick={() => {
                        setIsForgotPasswordOpen(false);
                        setForgotStep('email');
                      }}
                      className="text-center text-xs text-neutral-400 hover:text-white font-bold transition-colors cursor-pointer block mx-auto pt-2 hover:underline"
                    >
                      Voltar para o Login
                    </button>
                  </form>
                )}

                {forgotStep === 'code' && (
                  <form onSubmit={handleVerifyCodeSubmit} className="space-y-4 animate-fadeIn">
                    <h3 className="font-extrabold text-base text-gray-200 text-center uppercase tracking-wider font-display">Verificação de Código</h3>
                    <p className="text-xs text-neutral-400 text-center leading-relaxed">
                      Enviamos um código de verificação para o e-mail: <br />
                      <strong className="text-white font-mono">{forgotEmail}</strong>
                    </p>

                    <div className="space-y-1 text-xs">
                      <label className="font-bold text-neutral-300">Digite o Código de 6 dígitos</label>
                      <input 
                        type="text" 
                        required
                        maxLength={6}
                        value={forgotCode}
                        onChange={(e) => setForgotCode(e.target.value)}
                        placeholder="123456"
                        className="w-full text-center tracking-widest font-mono bg-neutral-900/50 border border-neutral-800 focus:border-blue-500 text-white rounded-xl py-3.5 px-4 text-xl font-bold focus:ring-1 focus:ring-blue-500/30 focus:outline-none transition-colors"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingForgot}
                      className="w-full bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-xs py-3.5 rounded-xl transition-all shadow-md cursor-pointer uppercase tracking-wider disabled:opacity-50"
                    >
                      {isSubmittingForgot ? 'Verificando...' : 'Avançar'}
                    </button>

                    <div className="flex justify-between items-center text-xs px-1">
                      <button 
                        type="button"
                        onClick={() => setForgotStep('email')}
                        className="text-neutral-400 hover:text-white font-bold transition-colors cursor-pointer hover:underline"
                      >
                        Voltar
                      </button>
                      <button 
                        type="button"
                        onClick={handleForgotEmailSubmit}
                        disabled={isSubmittingForgot}
                        className="text-blue-400 hover:text-blue-300 font-bold transition-colors cursor-pointer hover:underline"
                      >
                        Reenviar código
                      </button>
                    </div>
                  </form>
                )}

                {forgotStep === 'reset' && (
                  <form onSubmit={handleResetPasswordSubmit} className="space-y-4 animate-fadeIn">
                    <h3 className="font-extrabold text-base text-gray-200 text-center uppercase tracking-wider font-display">REDEFINIR SENHA:</h3>
                    <p className="text-xs text-neutral-400 text-center leading-relaxed">
                      Escolha sua nova senha de acesso à Petzora.
                    </p>

                    <div className="space-y-3.5 text-xs">
                      <div className="space-y-1">
                        <label className="font-bold text-neutral-300">senha nova:</label>
                        <input 
                          type="password" 
                          required
                          minLength={6}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Digite a nova senha"
                          className="w-full bg-neutral-900/50 border border-neutral-800 focus:border-blue-500 text-white rounded-xl py-3 px-4 focus:ring-1 focus:ring-blue-500/30 focus:outline-none transition-colors"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-neutral-300">escreva a senha novamente:</label>
                        <input 
                          type="password" 
                          required
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder="Confirme a nova senha"
                          className="w-full bg-neutral-900/50 border border-neutral-800 focus:border-blue-500 text-white rounded-xl py-3 px-4 focus:ring-1 focus:ring-blue-500/30 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingForgot}
                      className="w-full bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-xs py-3.5 rounded-xl transition-all shadow-md cursor-pointer uppercase tracking-wider disabled:opacity-50"
                    >
                      {isSubmittingForgot ? 'Salvando...' : 'Salvar Nova Senha'}
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <>
                {/* Tab selector */}
           <div className="flex bg-neutral-905 bg-neutral-900 p-1.5 rounded-2xl border border-neutral-800">
             <button
               type="button"
               onClick={() => setIsRegistering(false)}
               className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all uppercase tracking-wider cursor-pointer ${!isRegistering ? 'bg-zinc-800 text-white shadow' : 'text-neutral-400 hover:text-white'}`}
             >
               Entrar
             </button>
             <button
               type="button"
               onClick={() => setIsRegistering(true)}
               className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all uppercase tracking-wider cursor-pointer ${isRegistering ? 'bg-zinc-800 text-white shadow' : 'text-neutral-400 hover:text-white'}`}
             >
               Cadastrar
             </button>
           </div>
           
           {/* Welcoming copy */}
           <div className="text-center space-y-1 bg-neutral-800/40 p-5 rounded-2xl border border-neutral-800/50">
             <h2 className="text-xs font-black text-neutral-100 uppercase tracking-wider">
               {isRegistering ? 'Criar Conta Oficial Segura' : 'Acesso Exclusivo à Boutique'}
             </h2>
             <p className="text-[11px] text-neutral-400 leading-relaxed">
               {isRegistering 
                 ? 'Preencha seus dados de forma confidencial para carregar seu carrinho de compras e rastrear seus pacotes de petshop.'
                 : 'Seja muito bem-vinda! Faça login para ver o catálogo canino, acompanhar compras em andamento e carregar seu carrinho.'}
             </p>
           </div>
           
           {!isRegistering ? (
             /* LOGIN SCREEN */
             <form onSubmit={handleManualLoginSubmit} className="space-y-4 animate-fadeIn">
               <div className="space-y-3 text-xs">
                 <div className="space-y-1">
                   <label className="font-bold text-neutral-300">Endereço de E-mail</label>
                   <input 
                     type="email" 
                     required
                     value={manualEmail}
                     onChange={(e) => setManualEmail(e.target.value)}
                     placeholder="seuemail@exemplo.com"
                     className="w-full bg-neutral-900/50 border border-neutral-800 focus:border-blue-500 text-white rounded-xl py-3 px-4 focus:ring-1 focus:ring-blue-500/30 focus:outline-none transition-colors"
                   />
                 </div>
                 
                 <div className="space-y-1">
                   <label className="font-bold text-neutral-300">Senha Secreta</label>
                   <input 
                     type="password" 
                     required
                     value={manualPassword}
                     onChange={(e) => setManualPassword(e.target.value)}
                     placeholder="••••••••"
                     className="w-full bg-neutral-900/50 border border-neutral-800 focus:border-blue-500 text-white rounded-xl py-3 px-4 focus:ring-1 focus:ring-blue-500/30 focus:outline-none transition-colors"
                   />
                 </div>
               </div>
               
               <button
                 type="submit"
                 className="w-full bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-xs py-3.5 rounded-xl transition-all shadow-md cursor-pointer uppercase tracking-wider"
               >
                 Confirmar e Entrar
               </button>
             </form>
           ) : (
             /* REGISTRATION SCREEN */
             <form onSubmit={handleManualRegisterSubmit} className="space-y-4 animate-fadeIn">
               <div className="space-y-3 text-xs">
                 <div className="space-y-1">
                   <label className="font-bold text-neutral-300">Nome Completo</label>
                   <input 
                     type="text" 
                     required
                     value={registerName}
                     onChange={(e) => setRegisterName(e.target.value)}
                     placeholder="Seu Nome Completo"
                     className="w-full bg-neutral-900/50 border border-neutral-800 focus:border-blue-500 text-white rounded-xl py-3 px-4 focus:ring-1 focus:ring-blue-500/30 focus:outline-none transition-colors"
                   />
                 </div>

                 <div className="space-y-1">
                   <label className="font-bold text-neutral-300">E-mail de Cadastro</label>
                   <input 
                     type="email" 
                     required
                     value={registerEmail}
                     onChange={(e) => setRegisterEmail(e.target.value)}
                     placeholder="seuemail@exemplo.com"
                     className="w-full bg-neutral-900/50 border border-neutral-800 focus:border-blue-500 text-white rounded-xl py-3 px-4 focus:ring-1 focus:ring-blue-500/30 focus:outline-none transition-colors"
                   />
                 </div>

                 <div className="space-y-1">
                   <label className="font-bold text-neutral-300">WhatsApp / Celular (Opcional)</label>
                   <input 
                     type="tel" 
                     value={registerPhone}
                     onChange={(e) => setRegisterPhone(e.target.value)}
                     placeholder="(11) 98888-1111"
                     className="w-full bg-neutral-900/50 border border-neutral-800 focus:border-blue-500 text-white rounded-xl py-3 px-4 focus:ring-1 focus:ring-blue-500/30 focus:outline-none transition-colors"
                   />
                 </div>

                 <div className="grid grid-cols-2 gap-2.5">
                   <div className="space-y-1">
                     <div className="flex justify-between items-center">
                      <label className="font-bold text-neutral-300">Senha Secreta</label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotStep('email');
                          setForgotEmail(manualEmail);
                          setIsForgotPasswordOpen(true);
                        }}
                        className="text-[11px] text-blue-400 hover:text-blue-300 transition-colors font-bold cursor-pointer hover:underline"
                      >
                        Esqueceu sua senha?
                      </button>
                    </div>
                     <input 
                       type="password" 
                       required
                       value={registerPassword}
                       onChange={(e) => setRegisterPassword(e.target.value)}
                       placeholder="Mín. 6 dígitos"
                       className="w-full bg-neutral-900/50 border border-neutral-800 focus:border-blue-500 text-white rounded-xl py-3 px-4 focus:ring-1 focus:ring-blue-500/30 focus:outline-none transition-colors"
                     />
                   </div>
                   <div className="space-y-1">
                     <label className="font-bold text-neutral-300">Confirmar Senha</label>
                     <input 
                       type="password" 
                       required
                       value={registerConfirmPassword}
                       onChange={(e) => setRegisterConfirmPassword(e.target.value)}
                       placeholder="••••••••"
                       className="w-full bg-neutral-900/50 border border-neutral-800 focus:border-blue-500 text-white rounded-xl py-3 px-4 focus:ring-1 focus:ring-blue-500/30 focus:outline-none transition-colors"
                     />
                   </div>
                 </div>

                 {/* Checkbox Termos de Privacidade */}
                 <div className="flex items-start space-x-2 pt-2">
                   <input
                     id="terms-checkbox"
                     type="checkbox"
                     checked={acceptedTerms}
                     onChange={(e) => setAcceptedTerms(e.target.checked)}
                     className="mt-0.5 rounded text-orange-500 focus:ring-orange-500/30 bg-neutral-900 border-neutral-800 cursor-pointer"
                   />
                   <label htmlFor="terms-checkbox" className="text-[10px] text-neutral-400 select-none leading-relaxed">
                     Declaro que li e concordo com os{' '}
                     <button
                       type="button"
                       onClick={() => setShowTermsModal(true)}
                       className="text-orange-400 hover:text-orange-300 font-bold underline"
                     >
                       Termos de Uso e Políticas de Privacidade
                     </button>{' '}
                     da Petzora para o processamento de entrega canina seguro.
                   </label>
                 </div>
               </div>

               <button
                 type="submit"
                 disabled={!acceptedTerms}
                 className={`w-full text-white font-extrabold text-xs py-3.5 rounded-xl transition-all shadow-md uppercase tracking-wider ${acceptedTerms ? 'bg-orange-500 hover:bg-orange-600 cursor-pointer' : 'bg-neutral-850 bg-neutral-800 opacity-50 cursor-not-allowed'}`}
               >
                 Efetuar Cadastro e Entrar
               </button>
             </form>
           )}

              </>
            )}

            {/* Terms and Privacy link */}
           <div className="border-t border-neutral-800 pt-4 text-center">
             <button
               type="button"
               onClick={() => setShowTermsModal(true)}
               className="text-[10px] text-neutral-500 hover:text-neutral-300 underline font-extrabold cursor-pointer"
             >
               Termos de Uso e Políticas de Privacidade
             </button>
           </div>
         </div>

         {/* Detailed Terms and Privacy Overlay Modal */}
         {showTermsModal && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
             <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-[28px] p-6 space-y-4 text-left max-h-[85vh] flex flex-col shadow-2xl">
               <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                 <h3 className="text-sm font-black text-white uppercase tracking-wider">
                   📜 Termos e Privacidade (Contrato de Serviço)
                 </h3>
                 <button
                   type="button"
                   onClick={() => setShowTermsModal(false)}
                   className="text-zinc-400 hover:text-white font-extrabold text-xs bg-zinc-800 px-3 py-1.5 rounded-lg cursor-pointer"
                 >
                   Fechar [X]
                 </button>
               </div>

               <div className="flex-1 overflow-y-auto pr-1 space-y-4 text-xs text-zinc-300 leading-relaxed font-sans scrollbar-thin">
                 <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800/60 text-zinc-400">
                   <p className="font-black text-white">PETZORA BOUTIQUE DE ANIMAIS LTDA.</p>
                   <p className="text-[10px]">CNPJ: 42.100.294/0001-99 | Av. Paulista, 1500 - São Paulo, SP</p>
                   <p className="text-[10px] text-orange-400 font-bold mt-1">Última atualização: Julho de 2026</p>
                 </div>

                 <p className="font-bold text-white border-l-2 border-orange-500 pl-2">1. Coleta e Finalidade</p>
                 <p>Ao realizar o seu cadastro na Petzora, coletamos seu Nome Completo, endereço de E-mail, Celular de contato e a criação de uma senha secreta. Essas informações são coletadas exclusivamente para:</p>
                 <ul className="list-disc pl-5 space-y-1">
                   <li>Identificar o usuário e personalizar sua experiência de compra;</li>
                   <li>Faturar os pedidos e gerar comprovantes de PIX ou cartão de crédito;</li>
                   <li>Entregar os produtos adquiridos de forma rápida através de nossa malha de transporte dedicada;</li>
                   <li>Exibir o acompanhamento de rota ao vivo ("Acompanhar Entrega e Detalhes") em seu painel de conta.</li>
                 </ul>

                 <p className="font-bold text-white border-l-2 border-orange-500 pl-2">2. Direitos de Exclusão (LGPD)</p>
                 <p>Em conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018), você possui o direito de corrigir, atualizar ou solicitar a exclusão total e permanente de todos os seus dados cadastrados. Suas preferências de privacidade e conta podem ser controladas no menu Conta.</p>

                 <p className="font-bold text-white border-l-2 border-orange-500 pl-2">3. Armazenamento Local</p>
                 <p>Para o seu conforto, a Petzora armazena as chaves de acesso localmente no seu navegador. Com isso, ao fechar e abrir o aplicativo, seu login já estará ativo para ver seu painel canino sem burocracias.</p>
               </div>

               <div className="pt-2 border-t border-zinc-800 flex justify-end">
                 <button
                   type="button"
                   onClick={() => {
                     setAcceptedTerms(true);
                     setShowTermsModal(false);
                     triggerNotification('Termos de Privacidade aceitos com sucesso!', 'success');
                   }}
                   className="bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs py-2.5 px-5 rounded-xl cursor-pointer"
                 >
                   Aceitar Termos e Fechar
                 </button>
               </div>
             </div>
           </div>
         )}
         
         {/* Simple custom sliding toast feed */}
         <div id="mandatory-toast-container" className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
           {notifications.map((notif) => (
             <div 
               key={notif.id}
               className="p-4 rounded-2xl border flex items-center space-x-2.5 shadow-lg pointer-events-auto bg-neutral-800 border-neutral-700 text-white animate-slideIn"
             >
               <span className="text-sm">✓</span>
               <p className="text-xs font-bold leading-tight">{notif.msg}</p>
             </div>
           ))}
         </div>
      </div>
    );
  }

  return (
    <motion.div 
      id="app-wrapper" 
      initial="hidden"
      animate="visible"
      variants={appWrapperVariants}
      className={`min-h-screen font-sans flex flex-col relative transition-colors duration-300 ${
        theme === 'dark' 
          ? 'bg-slate-950 text-slate-100 selection:bg-orange-950 selection:text-orange-200' 
          : 'bg-white text-gray-900 selection:bg-orange-100 selection:text-orange-900'
      }`}
    >
      {/* Scroll Progress Bar indicator */}
      <ScrollProgressBar />

      {/* 1. Header component */}
      <motion.div variants={headerVariants} className="w-full">
        <Header 
          cart={cart}
          wishlist={wishlist}
          activeUser={activeUser}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenCart={() => setIsCartOpen(true)}
          onNavigate={handleNavigation}
          onSelectProduct={handleSelectProduct}
          onLoginClick={() => {
            if (activeUser) {
              handleLogout();
            } else {
              setIsAuthOpen(true);
            }
          }}
          onAdminClick={() => handleNavigation('admin')}
        />
      </motion.div>

      {/* 2. Main content switch panels */}
      <motion.main variants={mainContentVariants} className="flex-grow">
        
        {/* If product detail page is active, view overrides others */}
        {activeProduct ? (
          <ProductDetail 
            product={activeProduct}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onBuyNow={(prod, qty) => { handleAddToCart(prod, qty); handleNavigation('checkout'); }}
            onBack={() => setActiveProduct(null)}
            onSelectProduct={handleSelectProduct}
            onShowNotification={triggerNotification}
          />
        ) : (
          <>
            {/* Page View: HOME */}
            {activeView === 'home' && (
              <div className="space-y-0">
                <Hero 
                  onShopNow={() => handleNavigation('shop')} 
                  onExplore={() => handleNavigation('sobre')}
                />
                
                {/* Smooth Infinite Marquee */}
                <ScrollMarquee />

                <Benefits />
                
                {/* Category Parallax Visual Banners */}
                <CategoryParallaxBanners 
                  onSelectCategory={(category) => {
                    if (category === 'dog') handleNavigation('cachorros');
                    else if (category === 'cat') handleNavigation('gatos');
                    else handleNavigation('shop');
                  }}
                />

                {/* Home Catalog Highlights Grid */}
                <div className="bg-gray-50/50 py-16">
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-30px' }}
                    transition={{ duration: 0.5 }}
                    className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-10"
                  >
                    <span className="text-[10px] font-black text-blue-600 bg-blue-100 px-2.5 py-1 rounded-full uppercase tracking-wider">Produtos Destaques</span>
                    <h3 className="text-2xl font-black text-gray-900 mt-2 font-display">Tudo para o seu melhor amigo cão</h3>
                    <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">Nossa curadoria selecionou os melhores acessórios e brinquedos inovadores.</p>
                  </motion.div>
                  <ProductGrid 
                    products={products}
                    onSelectProduct={handleSelectProduct}
                    onAddToCart={handleAddToCart}
                    onToggleWishlist={handleToggleWishlist}
                    wishlist={wishlist}
                    categoryFilter="dog"
                  />
                </div>

                {/* Interactive Purchase Step Timeline on Scroll */}
                <InteractiveHowItWorks />

                {/* Animated Stat Counters on Scroll */}
                <TrustStats />

                {/* Real Customer Stories & Reviews on Scroll */}
                <TestimonialsScroll />

                {/* Interactive FAQ Accordion on Scroll */}
                <FaqAccordionSection />
              </div>
            )}

            {/* Page View: Catalog (SHOP) */}
            {activeView === 'shop' && (
              <ProductGrid 
                products={products}
                onSelectProduct={handleSelectProduct}
                onAddToCart={handleAddToCart}
                onToggleWishlist={handleToggleWishlist}
                wishlist={wishlist}
                categoryFilter="all"
              />
            )}

            {/* Page View: Cachorros Catalog */}
            {activeView === 'cachorros' && (
              <ProductGrid 
                products={products}
                onSelectProduct={handleSelectProduct}
                onAddToCart={handleAddToCart}
                onToggleWishlist={handleToggleWishlist}
                wishlist={wishlist}
                categoryFilter="dog"
              />
            )}

            {/* Page View: Promocoes Catalog */}
            {activeView === 'promocoes' && (
              <ProductGrid 
                products={products}
                onSelectProduct={handleSelectProduct}
                onAddToCart={handleAddToCart}
                onToggleWishlist={handleToggleWishlist}
                wishlist={wishlist}
                categoryFilter="promo"
              />
            )}

            {/* Page View: Contato (Interactive customer contact sheet) */}
            {activeView === 'contato' && (
              <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 space-y-10">
                <div className="text-center">
                  <span className="text-[10px] font-black text-blue-600 bg-blue-100 px-2.5 py-1 rounded-full uppercase tracking-wider">Fale Conosco</span>
                  <h1 className="text-3xl font-black text-gray-900 mt-2 font-display">Estamos aqui para ajudar você e seu pet</h1>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">Dúvidas, sugestões ou suporte sobre trocas? Entre em contato agora.</p>
                </div>

                <form onSubmit={handleContactSubmit} className="bg-white border border-gray-100 shadow-sm p-6 sm:p-8 rounded-3xl space-y-4 text-xs">
                  <h3 className="font-extrabold text-sm text-gray-900 border-b border-gray-50 pb-2">Envie uma mensagem</h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="font-bold text-gray-700">Seu Nome *</label>
                      <input 
                        type="text" 
                        required
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        placeholder="Seu Nome"
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-bold text-gray-700">Seu E-mail *</label>
                      <input 
                        type="email" 
                        required
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        placeholder="seuemail@exemplo.com"
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700">Assunto *</label>
                    <select
                      value={contactForm.subject}
                      onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-gray-600 focus:bg-white focus:outline-none"
                    >
                      <option value="Dúvida Geral">Dúvida sobre produtos 🐶</option>
                      <option value="Rastreio de Pedidos">Rastreamento de entregas 🚚</option>
                      <option value="Trocas e Devoluções">Trocas e devoluções ✓</option>
                      <option value="Parcerias">Parcerias comerciais 🤝</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700">Mensagem *</label>
                    <textarea
                      rows={5}
                      required
                      value={contactForm.msg}
                      onChange={(e) => setContactForm({ ...contactForm, msg: e.target.value })}
                      placeholder="Como podemos ajudar você e seu pet hoje?"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-xs py-3 px-6 rounded-xl transition-colors cursor-pointer"
                  >
                    <Send size={13} />
                    <span>Enviar Mensagem</span>
                  </button>
                </form>
              </div>
            )}

            {/* Page View: CHECKOUT FLOW */}
            {activeView === 'checkout' && (
              <Checkout 
                cart={cart}
                activeUser={activeUser}
                onCompleteOrder={handleCheckoutSuccess}
                onBackToCart={() => { handleNavigation('shop'); setIsCartOpen(true); }}
                onBackToShop={() => handleNavigation('shop')}
                onShowNotification={triggerNotification}
              />
            )}

            {/* Page View: CUSTOMER ACCOUNT PANEL */}
            {activeView === 'conta' && activeUser && (
              <AccountPanel 
                user={activeUser}
                onUpdateProfile={handleUpdateProfile}
                onLogout={handleLogout}
                onAddToCart={handleAddToCart}
                onShowNotification={triggerNotification}
                onSelectProduct={handleSelectProduct}
              />
            )}

            {/* Page View: ADMIN DASHBOARD PANEL */}
            {activeView === 'admin' && activeUser?.role === 'admin' && (
              <AdminPanel 
                products={products}
                onAddProduct={handleAddProduct}
                onUpdateProduct={handleUpdateProduct}
                onDeleteProduct={handleDeleteProduct}
                orders={adminOrders}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onUpdateOrderTracking={handleUpdateOrderTracking}
                customers={[
                  { id: 'user-admin', firstName: 'Diretor', lastName: 'Petzora', email: 'admin@petzora.com.br', phone: '(11) 98888-7777', role: 'admin', addresses: [], wishlist: [], orders: [] },
                  { id: 'user-demo1', firstName: 'Thiago', lastName: 'Mendes', email: 'thiago@exemplo.com', phone: '(11) 98888-1111', role: 'customer', addresses: [], wishlist: [], orders: [] }
                ]}
                onShowNotification={triggerNotification}
              />
            )}

            {/* Page View: INSTITUTIONAL POLICY PAGES */}
            {activeView === 'policy' && (
              <PolicyPages 
                pageType={activePolicy}
                onBack={() => handleNavigation('home')}
              />
            )}

          </>
        )}

      </motion.main>

      {/* 3. Footer Section */}
      <motion.footer variants={footerVariants} className="w-full">
        <Footer 
          onNavigate={handleNavigation} 
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onSetTheme={handleSetTheme}
        />
      </motion.footer>

      {/* 4. Sliding Sidebar Shopping Cart Panel */}
      <SidebarCart 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveFromCart}
        onNavigateToCheckout={() => {
          setIsCartOpen(false);
          handleNavigation('checkout');
        }}
        onShowNotification={triggerNotification}
      />

      {/* 5. Login & Sign Up modal dialog overlay */}
      <AuthModal 
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        onShowNotification={triggerNotification}
      />

      {/* 6. Sliding Feed Toast notifications overlay */}
      <div id="toast-alerts-feed" className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
        {notifications.map((notif) => (
          <div 
            key={notif.id}
            className={`p-4 rounded-2xl border flex items-center space-x-2.5 shadow-lg pointer-events-auto transition-all duration-300 transform translate-y-0 scale-100 ${
              notif.type === 'success' 
                ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                : 'bg-blue-50 border-blue-100 text-blue-800'
            }`}
          >
            <span className="text-sm">
              {notif.type === 'success' ? '✓' : 'ℹ'}
            </span>
            <p className="text-xs font-bold leading-tight">{notif.msg}</p>
          </div>
        ))}
      </div>

      {/* 7. Floating Scroll To Top Button with Progress Ring */}
      <ScrollToTopButton />

    </motion.div>
  );
}
