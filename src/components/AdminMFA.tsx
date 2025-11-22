    import React, { useState, useEffect } from 'react';
    import { CheckCircle, XCircle, KeyRound } from 'lucide-react';
    import QRCode from 'qrcode.react';
    import { authenticator } from 'otplib';

    interface AdminMFAProps {
    onVerificationSuccess: () => void;
    onCancel: () => void;
    }

    // 🔑 CRÍTICO: Leer la clave secreta del .env
    const ADMIN_MFA_SECRET = import.meta.env.VITE_ADMIN_MFA_SECRET;
    const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL;

    // Generar la URL otpauth para el QR
    const otpAuthUrl = authenticator.keyuri(
    ADMIN_EMAIL,
    'Melu Admin Panel',
    ADMIN_MFA_SECRET
    );

    const AdminMFA: React.FC<AdminMFAProps> = ({ onVerificationSuccess, onCancel }) => {
    const [token, setToken] = useState('');
    const [error, setError] = useState('');
    const [showSecret, setShowSecret] = useState(false);

    useEffect(() => {
        // Pre-check: Ensure secret is loaded
        if (!ADMIN_MFA_SECRET) {
        setError("Error: MFA Secret key not configured in environment.");
        }
    }, []);

    const handleVerify = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (token.length !== 6) {
        setError('El código debe tener 6 dígitos.');
        return;
        }

        try {
        // 🔐 Lógica de verificación TOTP
        // otplib verifica si el token es válido para la ventana de tiempo actual
        const isValid = authenticator.check(token, ADMIN_MFA_SECRET);

        if (isValid) {
            alert('✅ Verificación MFA exitosa. Acceso concedido.');
            onVerificationSuccess();
        } else {
            setError('Código TOTP inválido o expirado. Inténtalo de nuevo.');
        }
        } catch (err) {
        console.error("MFA Verification Error:", err);
        setError('Error interno durante la verificación.');
        }
    };

    return (
        <div className="w-full max-w-md mx-auto">
        <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-primary flex items-center justify-center gap-2">
            <KeyRound size={24} /> Autenticación de Dos Factores (MFA)
            </h2>
            <p className="text-textSecondary mt-2">
            Escanea el código QR con tu aplicación Authenticator (Google/Microsoft) para configurar tu acceso.
            </p>
        </div>

        {error && (
            <div className="bg-error/20 text-error p-3 rounded-lg mb-4 flex items-center gap-2">
            <XCircle size={20} /> {error}
            </div>
        )}

        <div className="bg-surface p-6 rounded-2xl shadow-xl mb-6 border border-border">
            <div className="flex justify-center mb-4 p-2 bg-black rounded-xl">
            {/* QR Code Display */}
            {ADMIN_MFA_SECRET ? (
                <QRCode
                value={otpAuthUrl}
                size={200}
                level="H"
                renderAs="svg"
                className="rounded-lg p-1 bg-white"
                />
            ) : (
                <div className="w-[200px] h-[200px] flex items-center justify-center bg-gray-800 text-textSecondary rounded-lg">
                Cargando QR...
                </div>
            )}
            </div>

            <div className="text-center mt-4">
            <button
                type="button"
                onClick={() => setShowSecret(!showSecret)}
                className="text-accent hover:text-primary text-sm font-medium transition-colors"
            >
                {showSecret ? 'Ocultar Clave Secreta' : 'Mostrar Clave Secreta Manual'}
            </button>
            {showSecret && (
                <p className="mt-2 p-2 bg-black/50 rounded-lg font-mono text-sm break-all">
                {ADMIN_MFA_SECRET}
                </p>
            )}
            </div>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
            <div>
            <label htmlFor="token" className="block text-textSecondary text-sm mb-2">Código de 6 dígitos</label>
            <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary" size={20} />
                <input
                type="text"
                id="token"
                placeholder="123456"
                className="w-full pl-10 pr-4 py-3 bg-surface text-text rounded-lg border border-primary/50 text-xl tracking-widest text-center"
                value={token}
                onChange={(e) => setToken(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                maxLength={6}
                required
                autoFocus
                />
            </div>
            </div>

            <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white font-semibold rounded-lg shadow-lg hover:bg-primary/90 transition-all"
            >
            <CheckCircle size={20} />
            Verificar Código
            </button>
            
            <button
            type="button"
            onClick={onCancel}
            className="w-full text-center py-2 text-textSecondary hover:text-accent transition-colors"
            >
            Cancelar
            </button>
        </form>
        </div>
    );
    };

    export default AdminMFA;
