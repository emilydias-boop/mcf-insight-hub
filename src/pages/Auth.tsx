import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Mail, Lock, User, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ConnectivityCheck } from '@/components/auth/ConnectivityCheck';
import { AuthShowcase } from '@/components/auth/AuthShowcase';
import logoMcf from '@/assets/mcf-capital-logo-branco.png.asset.json';
import './auth-design.css';

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [sendingReset, setSendingReset] = useState(false);

  const { signIn, signUp, resetPassword, user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && !loading) {
      navigate('/');
    }
  }, [user, loading, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await signIn(loginEmail, loginPassword);
    } catch (error) {
      // Error handled in AuthContext
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingReset(true);
    try {
      await resetPassword(forgotEmail);
      setShowForgotPassword(false);
      setForgotEmail('');
    } catch (error) {
      // Error handled in AuthContext
    } finally {
      setSendingReset(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (signupPassword !== signupConfirmPassword) {
      alert('As senhas não coincidem');
      return;
    }

    if (signupPassword.length < 6) {
      alert('A senha deve ter pelo menos 6 caracteres');
      return;
    }

    try {
      await signUp(signupEmail, signupPassword, signupName);
    } catch (error) {
      // Error handled in AuthContext
    }
  };

  return (
    <div className="auth-surface auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <img className="auth-logo" src={logoMcf.url} alt="MCF Capital" width="126" height="38" />
          <span className="auth-brand-label">Gestão</span>
        </div>
        <div className="auth-form-area">
          <header>
            <p className="auth-eyebrow mb-4">SEU CENTRO DE COMANDO</p>
            <h1>{mode === 'login' ? 'Bem-vindo ao Hub' : 'Criar conta'}</h1>
            <p className="auth-description">
              {mode === 'login'
                ? 'Acesse o seu centro de comando de vendas.'
                : 'Configure suas credenciais para começar.'}
            </p>
          </header>

          <ConnectivityCheck />

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-5 mt-4">
              <div className="space-y-2">
                <Label htmlFor="login-email" className="auth-label">
                  Email Corporativo
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 auth-field-icon" />
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="nome@mcfgestao.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                    className="auth-input pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <Label htmlFor="login-password" className="auth-label">
                    Senha
                  </Label>
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="auth-link"
                  >
                    Esqueci minha senha
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 auth-field-icon" />
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    className="auth-input pl-10"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="auth-submit w-full group"
              >
                {loading ? 'Entrando...' : (
                  <span className="flex items-center gap-2">
                    Entrar no Sistema
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                )}
              </Button>

              <p className="auth-account-prompt pt-2">
                Não tem conta?{' '}
                <button type="button" onClick={() => setMode('signup')} className="auth-link">
                  Criar acesso
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="space-y-5 mt-4">
              <div className="space-y-2">
                <Label htmlFor="signup-name" className="auth-label">
                  Nome Completo
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 auth-field-icon" />
                  <Input
                    id="signup-name"
                    type="text"
                    placeholder="Seu nome"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    required
                    className="auth-input pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="signup-email" className="auth-label">
                  Email Corporativo
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 auth-field-icon" />
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="nome@mcfgestao.com"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    required
                    className="auth-input pl-10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="signup-password" className="auth-label">
                    Senha
                  </Label>
                  <Input
                    id="signup-password"
                    type="password"
                    placeholder="••••••"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    required
                    minLength={6}
                    className="auth-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-confirm" className="auth-label">
                    Confirmar
                  </Label>
                  <Input
                    id="signup-confirm"
                    type="password"
                    placeholder="••••••"
                    value={signupConfirmPassword}
                    onChange={(e) => setSignupConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    className="auth-input"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="auth-submit w-full group"
              >
                {loading ? 'Criando conta...' : 'Criar Conta'}
              </Button>

              <p className="auth-account-prompt pt-2">
                Já tem conta?{' '}
                <button type="button" onClick={() => setMode('login')} className="auth-link">
                  Entrar
                </button>
              </p>
            </form>
          )}
        </div>

        <div className="auth-footer">
          <span className="flex items-center gap-2"><span className="auth-footer-dot" />Sistema Operacional</span>
          <span>Monitoramento em tempo real</span>
        </div>
      </div>
      <AuthShowcase />

      <Dialog open={showForgotPassword} onOpenChange={setShowForgotPassword}>
        <DialogContent className="auth-surface auth-reset">
          <DialogHeader>
            <DialogTitle>Recuperar Senha</DialogTitle>
            <DialogDescription>
              Digite seu email para receber um link de recuperação de senha.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="forgot-email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="forgot-email"
                  type="email"
                  placeholder="seu@email.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="auth-input pl-10"
                  required
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Button type="submit" disabled={sendingReset} className="auth-submit">
                {sendingReset ? 'Enviando...' : 'Enviar link de recuperação'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowForgotPassword(false)}
              >
                Voltar ao login
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
