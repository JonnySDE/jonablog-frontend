import { useState, type FormEvent } from 'react';
import '@auth/view/auth.css';

interface LoginViewProps {
  error: string;
  busy: boolean;
  onLogin: (email: string, password: string) => void;
}

export function LoginView({ error, busy, onLogin }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    onLogin(email, password);
  };

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={submit} noValidate>
        <div className="login-brand">
          <div className="brand-icon">&lt;/&gt;</div>
          <div>
            <strong>JonyTech</strong>
            <span>CMS Blog · Panel de administración</span>
          </div>
        </div>
        <h1>Iniciar sesión</h1>
        <p>Entra con tu cuenta de administrador para gestionar el blog.</p>

        <label className="form-label" htmlFor="login-email">Correo</label>
        <input
          id="login-email"
          className="form-input"
          type="email"
          autoComplete="username"
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@correo.com"
        />

        <label className="form-label" htmlFor="login-password">Contraseña</label>
        <input
          id="login-password"
          className="form-input"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <div className="login-error" role="alert">{error}</div>}

        <button type="submit" className="btn btn-primary login-submit" disabled={busy || !email.trim() || !password}>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}
