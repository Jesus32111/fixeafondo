import React, { useState } from 'react';
import { User, Lock, Mail, ArrowRight, LogIn, UserPlus } from 'lucide-react';
import PhoneInput from './PhoneInput';
import { useScrollLock } from '../hooks/useScrollLock'; 

// 🔑 CAMBIO 1: Eliminamos la interfaz NotificationState que causaba confusión
// y definimos el prop correctamente como una función de dos argumentos.

interface SistemaLogueoProps {
  onLoginSuccess: () => void;
  onClose: () => void; 
  // 🔑 CAMBIO 2: La función ahora espera (mensaje, tipo)
  onNotification: (message: string, type: 'success' | 'error') => void; 
}

const API_URL = import.meta.env.VITE_API_URL;

function SistemaLogueo({ onLoginSuccess, onClose, onNotification }: SistemaLogueoProps) {
  useScrollLock(true); 

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState(''); 
  const [confirmPassword, setConfirmPassword] = useState('');
  // Estado referralCode eliminado si no se usa en el form visible, o agrégalo si lo necesitas.

  const toggleForm = () => {
    setIsRegister(!isRegister);
    setEmail('');
    setPassword('');
    setUsername('');
    setPhone('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (!isRegister) {
        // 🔐 LOGIN
        const res = await fetch(`${API_URL}/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json();
        if (!res.ok) {
          // 🔑 CAMBIO 3: Llamar pasando dos argumentos separados
          onNotification(data.message || "Error al iniciar sesión.", 'error');
          return;
        }

        localStorage.setItem("user", JSON.stringify(data.user));
        onLoginSuccess();
        return;
      }

      // 🆕 REGISTRO
      if (password !== confirmPassword) {
        // 🔑 CAMBIO 3: Argumentos separados
        onNotification("Las contraseñas no coinciden.", 'error');
        return;
      }

      const res = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email,
          phone, 
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        // 🔑 CAMBIO 3: Argumentos separados
        onNotification(data.message || "Error al registrarse.", 'error');
        return;
      }

      if (data.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
        onNotification("Registro exitoso. ¡Bienvenido!", 'success');
        onLoginSuccess(); 
      } else {
        onNotification("Registro exitoso. Por favor, inicia sesión.", 'success');
        setIsRegister(false);
        onClose(); 
      }

    } catch (error) {
      console.error("Auth error:", error);
      // 🔑 CAMBIO 3: Argumentos separados
      onNotification("Error de conexión con el servidor.", 'error');
    }
  };

  return (
    <div className="relative z-10 flex flex-col items-center transform -translate-y-16">

      <div className="w-60 h-60 rounded-full overflow-hidden mb-6 shadow-2xl hover:scale-105 transition-transform bg-black">
        <video
          src="/logo.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-contain p-2 pl-4"
        />
      </div>

      <div className="relative bg-black/30 backdrop-blur-xl p-6 md:p-8 rounded-3xl shadow-2xl max-w-2xl w-full neon-border hover:scale-[1.01] transition-all max-h-[85vh] overflow-y-auto custom-scrollbar">
        
        <>
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-extrabold text-text mb-2">
              {isRegister ? 'Crear Cuenta' : 'Bienvenido'}
            </h1>
            <p className="text-textSecondary text-lg">
              {isRegister ? 'Únete a nuestra comunidad' : 'Inicia sesión para continuar'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">

            {!isRegister && (
              <>
                <div>
                  <label htmlFor="email" className="block text-textSecondary text-sm mb-2">Correo Electrónico</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary" size={20} />
                    <input
                      type="email"
                      id="email"
                      placeholder="tu@ejemplo.com"
                      className="w-full pl-10 pr-4 py-2 bg-surface text-text rounded-lg border border-border"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="block text-textSecondary text-sm mb-2">Contraseña</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary" size={20} />
                    <input
                      type="password"
                      id="password"
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2 bg-surface text-text rounded-lg border border-border"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </>
            )}

            {isRegister && (
              <>
                <div>
                  <label className="block text-textSecondary text-sm mb-2">Nombre de Usuario</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary" size={20} />
                    <input
                      type="text"
                      placeholder="nombredeusuario"
                      className="w-full pl-10 pr-4 py-2 bg-surface text-text rounded-lg border border-border"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-textSecondary text-sm mb-2">Correo Electrónico</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary" size={20} />
                    <input
                      type="email"
                      placeholder="tu@ejemplo.com"
                      className="w-full pl-10 pr-4 py-2 bg-surface text-text rounded-lg border border-border"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-textSecondary text-sm mb-2">Número de Celular</label>
                  <PhoneInput
                    value={phone}
                    onChange={setPhone}
                    required
                  />
                </div>

                <div>
                  <label className="block text-textSecondary text-sm mb-2">Contraseña</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary" size={20} />
                    <input
                      type="password"
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2 bg-surface text-text rounded-lg border border-border"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-textSecondary text-sm mb-2">Confirmar Contraseña</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary" size={20} />
                    <input
                      type="password"
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2 bg-surface text-text rounded-lg border border-border"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white font-semibold rounded-lg shadow-lg hover:bg-primary/90 transition-all"
            >
              {isRegister ? <UserPlus size={20} /> : <LogIn size={20} />}
              {isRegister ? 'Registrarse' : 'Iniciar Sesión'}
              <ArrowRight size={20} />
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-textSecondary">
              {isRegister ? '¿Ya tienes una cuenta?' : '¿No tienes una cuenta?'}
              <button
                onClick={toggleForm}
                className="ml-2 text-accent hover:text-primary font-medium"
              >
                {isRegister ? 'Inicia Sesión' : 'Regístrate'}
              </button>
            </p>
          </div>
        </>
      </div>
    </div>
  );
}

export default SistemaLogueo;