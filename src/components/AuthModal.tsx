import React, { useState } from 'react';
import { Lock, Mail, User, Phone, FileText, Check, ShieldAlert, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { calculatePasswordStrength, validateCPF, validateEmail, validatePhone } from '../utils/security';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: any) => void;
  onShowNotification: (msg: string, type?: 'success' | 'info') => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  onLoginSuccess,
  onShowNotification
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  
  // Forms states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [registerData, setRegisterData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    cpf: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: true,
    agreePrivacy: true
  });

  const [forgotStep, setForgotStep] = useState<'email' | 'code' | 'reset'>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const regPasswordStrength = calculatePasswordStrength(registerData.password);
  const resetPasswordStrength = calculatePasswordStrength(newPassword);

  // Auto-formatting helpers
  const handlePhoneChange = (val: string) => {
    const numbers = val.replace(/\D/g, '').substring(0, 11);
    let formatted = numbers;
    if (numbers.length > 2) {
      formatted = `(${numbers.substring(0, 2)}) ${numbers.substring(2)}`;
    }
    if (numbers.length > 7) {
      formatted = `(${numbers.substring(0, 2)}) ${numbers.substring(2, 7)}-${numbers.substring(7, 11)}`;
    }
    setRegisterData(prev => ({ ...prev, phone: formatted }));
  };

  const handleCPFChange = (val: string) => {
    const numbers = val.replace(/\D/g, '').substring(0, 11);
    let formatted = numbers;
    if (numbers.length > 3) {
      formatted = `${numbers.substring(0, 3)}.${numbers.substring(3)}`;
    }
    if (numbers.length > 6) {
      formatted = `${numbers.substring(0, 3)}.${numbers.substring(3, 6)}.${numbers.substring(6)}`;
    }
    if (numbers.length > 9) {
      formatted = `${numbers.substring(0, 3)}.${numbers.substring(3, 6)}.${numbers.substring(6, 9)}-${numbers.substring(9, 11)}`;
    }
    setRegisterData(prev => ({ ...prev, cpf: formatted }));
  };

  // Handle forgot password request code
  const handleForgotEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail || !validateEmail(forgotEmail)) {
      onShowNotification('Por favor, digite um e-mail válido.', 'info');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowNotification(data.error || 'Erro ao solicitar código de recuperação.', 'info');
        return;
      }
      onShowNotification('Código de verificação enviado para o seu e-mail!', 'success');
      setForgotStep('code');
    } catch (err) {
      console.error(err);
      onShowNotification('Erro ao conectar ao servidor.', 'info');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle forgot password code verification
  const handleVerifyCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotCode || forgotCode.trim().length !== 6) {
      onShowNotification('Por favor, digite o código de 6 dígitos enviado ao seu e-mail.', 'info');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/verify-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail, code: forgotCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowNotification(data.error || 'Código inválido ou expirado.', 'info');
        return;
      }
      onShowNotification('Código verificado com sucesso! Redefina sua senha abaixo.', 'success');
      setForgotStep('reset');
    } catch (err) {
      console.error(err);
      onShowNotification('Erro ao conectar ao servidor.', 'info');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle forgot password redefinition (reset)
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || !confirmNewPassword) {
      onShowNotification('Preencha os campos de senha.', 'info');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      onShowNotification('As senhas novas não coincidem.', 'info');
      return;
    }
    if (newPassword.length < 6) {
      onShowNotification('A senha nova deve ter pelo menos 6 caracteres.', 'info');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail, code: forgotCode.trim(), password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowNotification(data.error || 'Erro ao redefinir a senha.', 'info');
        return;
      }
      onShowNotification('Senha redefinida com sucesso! Faça login com a nova senha.', 'success');
      // Reset forgot states
      setForgotStep('email');
      setForgotEmail('');
      setForgotCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setMode('login');
    } catch (err) {
      console.error(err);
      onShowNotification('Erro ao conectar ao servidor.', 'info');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      onShowNotification('Preencha o e-mail e a senha cadastrados.', 'info');
      return;
    }

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errData = await response.json();
        onShowNotification(errData.error || 'Erro ao fazer login.', 'info');
        return;
      }

      const data = await response.json();
      if (data.success && data.user) {
        onLoginSuccess(data.user);
        if (data.user.role === 'admin') {
          onShowNotification('Olá, Administrador! Bem-vindo de volta.', 'success');
        } else {
          onShowNotification(`Seja bem-vindo, ${data.user.firstName}!`, 'success');
        }
        onClose();
      }
    } catch (err) {
      console.error('Erro de login:', err);
      onShowNotification('Erro de conexão ao servidor.', 'info');
    }
  };

  // Handle Register
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerData.firstName.trim() || !registerData.lastName.trim() || !registerData.email.trim() || !registerData.password) {
      onShowNotification('Por favor, preencha todos os campos obrigatórios (*).', 'info');
      return;
    }
    if (!validateEmail(registerData.email)) {
      onShowNotification('Por favor, informe um endereço de e-mail válido.', 'info');
      return;
    }
    if (registerData.cpf) {
      const cpfCheck = validateCPF(registerData.cpf);
      if (!cpfCheck.isValid) {
        onShowNotification(cpfCheck.message || 'CPF inválido.', 'info');
        return;
      }
    }
    if (registerData.password.length < 6) {
      onShowNotification('A senha deve possuir pelo menos 6 caracteres.', 'info');
      return;
    }
    if (registerData.password !== registerData.confirmPassword) {
      onShowNotification('As senhas digitadas não coincidem.', 'info');
      return;
    }
    if (!registerData.agreeTerms || !registerData.agreePrivacy) {
      onShowNotification('É necessário aceitar os Termos e Políticas de Privacidade.', 'info');
      return;
    }

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName: registerData.firstName.trim(),
          lastName: registerData.lastName.trim(),
          email: registerData.email.trim().toLowerCase(),
          phone: registerData.phone.trim(),
          cpf: registerData.cpf.trim() || undefined,
          password: registerData.password,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        onShowNotification(errData.error || 'Erro ao cadastrar.', 'info');
        return;
      }

      const data = await response.json();
      if (data.success && data.user) {
        onLoginSuccess(data.user);
        onShowNotification('Sua conta foi criada com sucesso! Boas compras.', 'success');
        onClose();
      }
    } catch (err) {
      console.error('Erro de registro:', err);
      onShowNotification('Erro de conexão ao criar conta.', 'info');
    }
  };

  return (
    <div id="auth-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      
      {/* Background dark blur */}
      <div onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-xs" />

      {/* Auth Card Content */}
      <div className="relative bg-white rounded-3xl border border-gray-100 shadow-2xl p-6 sm:p-8 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-6">
        
        {/* Modal close trigger */}
        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 p-1 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
        >
          ✕
        </button>

        {/* Brand identity header */}
        <div className="text-center space-y-1">
          <span className="text-2xl font-black text-gray-900">Pet<span className="text-orange-500">zora</span></span>
          <p className="text-[10px] uppercase font-bold tracking-wider text-gray-400">Tudo para quem faz parte da família</p>
        </div>

        {/* Active view state switch */}

        {/* VIEW 1: Login Form */}
        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <h3 className="font-extrabold text-base text-gray-900 dark:text-white text-center">Acesse sua Conta</h3>
            
            <div className="space-y-3.5 text-xs">
              
              <div className="space-y-1">
                <label className="font-bold text-gray-700 dark:text-gray-300">E-mail</label>
                <div className="relative">
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Ex: thiago@exemplo.com"
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl py-2.5 pl-9 pr-4 focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
                  />
                  <div className="absolute inset-y-0 left-3 flex items-center text-gray-400">
                    <Mail size={14} />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-gray-700 dark:text-gray-300">Senha</label>
                  <button 
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline font-bold"
                  >
                    Esqueceu sua senha?
                  </button>
                </div>
                <div className="relative">
                  <input 
                    type={showPassword ? 'text' : 'password'} 
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl py-2.5 pl-9 pr-10 focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
                  />
                  <div className="absolute inset-y-0 left-3 flex items-center text-gray-400">
                    <Lock size={14} />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                    aria-label={showPassword ? "Ocultar senha" : "Exibir senha"}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

            </div>

            {/* Remember Me toggle check */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center space-x-2 text-gray-500 dark:text-gray-400 font-semibold cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={rememberMe} 
                  onChange={() => setRememberMe(!rememberMe)} 
                  className="text-blue-600 rounded"
                />
                <span>Lembrar login</span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-sm py-3.5 rounded-xl transition-all duration-300 shadow-md cursor-pointer flex items-center justify-center space-x-2"
            >
              <Lock size={16} />
              <span>Entrar com Segurança</span>
            </button>

            {/* Security Guarantee badge */}
            <div className="text-[11px] bg-slate-50 dark:bg-slate-800/80 p-2.5 rounded-xl text-center text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700 flex items-center justify-center space-x-1.5">
              <ShieldCheck size={14} className="text-emerald-500 shrink-0" />
              <span>Proteção criptografada de ponta a ponta e dados seguros</span>
            </div>

            {/* Switch view triggers */}
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              Não tem uma conta?{' '}
              <button 
                type="button" 
                onClick={() => setMode('register')} 
                className="text-blue-600 dark:text-blue-400 font-bold hover:underline"
              >
                Cadastre-se aqui
              </button>
            </p>
          </form>
        )}

        {/* VIEW 2: Sign Up Form */}
        {mode === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <h3 className="font-extrabold text-base text-gray-900 dark:text-white text-center">Criar Nova Conta</h3>

            <div className="space-y-3 max-h-[48vh] overflow-y-auto pr-1 text-xs">
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">Nome *</label>
                  <input 
                    type="text" 
                    required
                    value={registerData.firstName}
                    onChange={(e) => setRegisterData({ ...registerData, firstName: e.target.value })}
                    placeholder="Thiago"
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl px-3 py-2 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">Sobrenome *</label>
                  <input 
                    type="text" 
                    required
                    value={registerData.lastName}
                    onChange={(e) => setRegisterData({ ...registerData, lastName: e.target.value })}
                    placeholder="Mendes"
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl px-3 py-2 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">Telefone / Celular *</label>
                  <input 
                    type="tel" 
                    required
                    value={registerData.phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="(11) 99999-0000"
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl px-3 py-2"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">CPF (Válido)</label>
                  <input 
                    type="text" 
                    value={registerData.cpf}
                    onChange={(e) => handleCPFChange(e.target.value)}
                    placeholder="000.000.000-00"
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-700 dark:text-gray-300">E-mail *</label>
                <input 
                  type="email" 
                  required
                  value={registerData.email}
                  onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                  placeholder="thiago@exemplo.com"
                  className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">Senha *</label>
                  <div className="relative">
                    <input 
                      type={showRegisterPassword ? 'text' : 'password'} 
                      required
                      value={registerData.password}
                      onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                      placeholder="••••••••"
                      className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl px-3 py-2 pr-8"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                      className="absolute inset-y-0 right-2 flex items-center text-gray-400 hover:text-gray-600"
                    >
                      {showRegisterPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 dark:text-gray-300">Confirmar Senha *</label>
                  <input 
                    type="password" 
                    required
                    value={registerData.confirmPassword}
                    onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                    placeholder="••••••••"
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              {/* Password Strength Indicator */}
              {registerData.password && (
                <div className="space-y-1.5 p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-gray-500 dark:text-gray-400 font-semibold">Força da Senha:</span>
                    <span className={`font-bold ${regPasswordStrength.color}`}>
                      {regPasswordStrength.label}
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 ${regPasswordStrength.progressBarColor}`}
                      style={{ width: `${Math.max((regPasswordStrength.score / 4) * 100, 15)}%` }}
                    />
                  </div>
                  {regPasswordStrength.feedback.length > 0 && (
                    <p className="text-[10px] text-gray-500 dark:text-gray-400">
                      💡 {regPasswordStrength.feedback[0]}
                    </p>
                  )}
                </div>
              )}

              {/* Terms acceptances checklist */}
              <div className="space-y-2 pt-2 text-[11px] text-gray-500 dark:text-gray-400">
                <label className="flex items-start space-x-2 cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={registerData.agreeTerms}
                    onChange={() => setRegisterData({ ...registerData, agreeTerms: !registerData.agreeTerms })}
                    className="text-blue-600 rounded mt-0.5"
                  />
                  <span>Declaro que li e aceito integralmente os <strong className="text-blue-600 dark:text-blue-400">Termos de Uso</strong> da Petzora.</span>
                </label>
                <label className="flex items-start space-x-2 cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={registerData.agreePrivacy}
                    onChange={() => setRegisterData({ ...registerData, agreePrivacy: !registerData.agreePrivacy })}
                    className="text-blue-600 rounded mt-0.5"
                  />
                  <span>Concordo com o tratamento de dados pessoais conforme a <strong className="text-blue-600 dark:text-blue-400">Política de Privacidade (LGPD)</strong>.</span>
                </label>
              </div>

            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-sm py-3.5 rounded-xl transition-all duration-300 shadow-md cursor-pointer"
            >
              Criar Minha Conta Segura
            </button>

            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              Já possui conta?{' '}
              <button 
                type="button" 
                onClick={() => setMode('login')} 
                className="text-blue-600 dark:text-blue-400 font-bold hover:underline"
              >
                Faça login aqui
              </button>
            </p>
          </form>
        )}

        {/* VIEW 3: Forgot Password form with multi-step wizard */}
        {mode === 'forgot' && (
          <div className="space-y-4">
            {forgotStep === 'email' && (
              <form onSubmit={handleForgotEmailSubmit} className="space-y-4">
                <h3 className="font-extrabold text-base text-gray-900 text-center">Recuperação de Senha</h3>
                <p className="text-xs text-gray-500 text-center">
                  Informe seu e-mail cadastrado. Enviaremos um código de verificação de 6 dígitos para você redefinir sua senha com segurança.
                </p>

                <div className="space-y-1 text-xs">
                  <label className="font-bold text-gray-700 font-display">Seu E-mail Cadastrado</label>
                  <input 
                    type="email" 
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="thiago@exemplo.com"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-xs py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? 'Enviando...' : 'Avançar'}
                </button>

                <button 
                  type="button"
                  onClick={() => {
                    setForgotStep('email');
                    setMode('login');
                  }}
                  className="w-full text-center text-xs text-gray-500 hover:text-gray-900 font-bold"
                >
                  Voltar para o Login
                </button>
              </form>
            )}

            {forgotStep === 'code' && (
              <form onSubmit={handleVerifyCodeSubmit} className="space-y-4">
                <h3 className="font-extrabold text-base text-gray-900 text-center font-display">Verificação de Código</h3>
                <p className="text-xs text-gray-500 text-center">
                  Enviamos um código de verificação para o e-mail: <br />
                  <strong className="text-gray-900 font-mono">{forgotEmail}</strong>
                </p>

                <div className="space-y-1 text-xs">
                  <label className="font-bold text-gray-700">Digite o Código de 6 dígitos</label>
                  <input 
                    type="text" 
                    required
                    maxLength={6}
                    value={forgotCode}
                    onChange={(e) => setForgotCode(e.target.value)}
                    placeholder="Digite os 6 números"
                    className="w-full text-center tracking-widest font-mono bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-lg font-bold focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-xs py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? 'Verificando...' : 'Avançar'}
                </button>

                <div className="flex justify-between items-center text-xs">
                  <button 
                    type="button"
                    onClick={() => setForgotStep('email')}
                    className="text-gray-500 hover:text-gray-900 font-bold hover:underline"
                  >
                    Voltar
                  </button>
                  <button 
                    type="button"
                    onClick={handleForgotEmailSubmit}
                    disabled={isSubmitting}
                    className="text-blue-600 hover:underline font-bold"
                  >
                    Reenviar código
                  </button>
                </div>
              </form>
            )}

            {forgotStep === 'reset' && (
              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                <h3 className="font-extrabold text-base text-gray-900 text-center font-display">REDEFINIR SENHA</h3>
                <p className="text-xs text-gray-500 text-center">
                  Por favor, escolha uma nova senha segura para acessar sua conta.
                </p>

                <div className="space-y-3.5 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold text-gray-700">Senha nova:</label>
                    <input 
                      type="password" 
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Nova senha (mínimo 6 caracteres)"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-gray-700">Escreva a senha novamente:</label>
                    <input 
                      type="password" 
                      required
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Confirme a nova senha"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-blue-600 hover:bg-orange-500 text-white font-extrabold text-xs py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? 'Salvando...' : 'Salvar Nova Senha'}
                </button>
              </form>
            )}
          </div>
        )}



      </div>

    </div>
  );
}
