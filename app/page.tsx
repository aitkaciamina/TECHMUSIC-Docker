"use client";
import { useRouter } from 'next/navigation';

import React, { useState } from 'react';

export default function AuthPage() {
  const router = useRouter();
    // 1. Interactive Interface Routing States
    const [isLogin, setIsLogin] = useState(true);
    const [isVerifying, setIsVerifying] = useState(false); // Manages OTP screen view
    
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'student'
    });
    const [otpCode, setOtpCode] = useState('');
    const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [loading, setLoading] = useState(false);

    // 2. Input Sync Handler
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // 3. Main Auth (Login / Register) Request Handler
    const handleAuthSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setStatusMessage(null);

        const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
        
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(isLogin ? { email: formData.email, password: formData.password } : formData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Authentication configuration fault.');
            }

            // 🎯 REPLACE FROM HERE DOWNWARDS:
            if (isLogin) {
                // Save authentication details
                localStorage.setItem('elearning_token', data.token);
                localStorage.setItem('elearning_user', JSON.stringify(data.user));
                
                setStatusMessage({ 
                    type: 'success', 
                    text: `Login successful! Welcome back, ${data.user.name}.` 
                });

                // 🎯 REDIRECT USER DYNAMICALLY BASED ON SYSTEM ROLE
                setTimeout(() => {
                    if (data.user.role === 'instructor') {
                        router.push('/dashboard/instructor');
                    } else {
                        router.push('/dashboard/student');
                    }
                }, 1000); // 1-second delay so they can read your success message
            } else {
                // Registration path success -> Shift views to validation engine immediately
                setStatusMessage({ 
                    type: 'success', 
                    text: data.message || 'Registration recorded. Security token transmitted to inbox.' 
                });
                setIsVerifying(true);
            }

        } catch (error: any) {
            setStatusMessage({ type: 'error', text: error.message });
        } finally {
            setLoading(false);
        }
    };

    // 4. Verification Token OTP Handler
    const handleVerifySubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setStatusMessage(null);

        try {
            const response = await fetch('/api/auth/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: formData.email, token: otpCode })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Invalid or expired activation key.');
            }

            // Save authenticated parameters to local user storage
            localStorage.setItem('elearning_token', data.token);
            localStorage.setItem('elearning_user', JSON.stringify(data.user));

            setStatusMessage({
                type: 'success',
                text: `Identity verified successfully! Account active. Welcome ${data.user.name}.`
            });

            // Wipe temporary memory footprints, drop back onto login dashboard
            setIsVerifying(false);
            setIsLogin(true);
            setFormData({ name: '', email: '', password: '', role: 'student' });
            setOtpCode('');

        } catch (error: any) {
            setStatusMessage({ type: 'error', text: error.message });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6 text-white font-sans selection:bg-purple-500/30">
            <div className="w-full max-w-md bg-zinc-900 border border-zinc-800/80 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
                
                {/* Visual Top Decorative Highlight Accent Line */}
                <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500" />

                {/* Brand Header */}
                <div className="text-center mb-8">
                    <div className="text-2xl font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-indigo-400">
                        🎓 NEXUS_LEARN
                    </div>
                    <p className="text-zinc-400 text-xs mt-1">Next Generation Decentralized Learning Architecture</p>
                </div>

                {/* System Feedback Status Alerts */}
                {statusMessage && (
                    <div className={`p-3 rounded-xl text-xs font-semibold mb-5 border ${
                        statusMessage.type === 'success' 
                            ? 'bg-emerald-950/40 border-emerald-800/50 text-emerald-400' 
                            : 'bg-rose-950/40 border-rose-800/50 text-rose-400'
                    }`}>
                        {statusMessage.text}
                    </div>
                )}

                {/* INTERACTIVE FORM ENGINE MULTIPLEXER */}
                {isVerifying ? (
                    /* SCREEN PHASE 2: OTP CRYPTO TOKEN VERIFICATION LAYER */
                    <form onSubmit={handleVerifySubmit} className="flex flex-col gap-4">
                        <div className="text-center mb-2">
                            <h2 className="text-lg font-bold text-white">Unlock Account Core</h2>
                            <p className="text-zinc-400 text-xs mt-1">Input the 6-digit confirmation security matrix key sent to <span className="text-purple-400 font-medium">{formData.email}</span></p>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-zinc-400 mb-1 uppercase tracking-wider text-center">Verification Security Token</label>
                            <input 
                                type="text" 
                                maxLength={6}
                                value={otpCode}
                                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))} // Numeric parsing only
                                required
                                className="w-full bg-zinc-950 border border-zinc-800/80 rounded-xl p-4 text-center text-xl font-mono tracking-[1em] text-purple-400 focus:outline-none focus:border-purple-500 transition-colors" 
                                placeholder="000000" 
                            />
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading}
                            className="w-full mt-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:from-zinc-800 disabled:to-zinc-800 text-white font-bold py-3 px-4 rounded-xl transition shadow-lg transform active:scale-98 text-sm"
                        >
                            {loading ? 'Validating Token Authenticity...' : 'Verify Passcode Matrix'}
                        </button>

                        <button 
                            type="button"
                            onClick={() => {
                                setIsVerifying(false);
                                setStatusMessage(null);
                            }}
                            className="text-zinc-500 hover:text-zinc-400 text-xs transition duration-150"
                        >
                            Cancel Verification Loop
                        </button>
                    </form>
                ) : (
                    /* SCREEN PHASE 1: STANDARD PRIMARY AUTH (LOGIN / REGISTER) PORTAL */
                    <>
                        <h2 className="text-xl font-bold text-white mb-6 text-center">
                            {isLogin ? 'Welcome Back Officer' : 'Create Academic Profile'}
                        </h2>

                        <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4">
                            {!isLogin && (
                                <div>
                                    <label className="block text-[11px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Full Legal Name</label>
                                    <input 
                                        type="text" 
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        required
                                        className="w-full bg-zinc-950 border border-zinc-800/80 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors" 
                                        placeholder="John Doe" 
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-[11px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Email Endpoint Address</label>
                                <input 
                                    type="email" 
                                    name="email"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full bg-zinc-950 border border-zinc-800/80 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors" 
                                    placeholder="name@university.edu" 
                                // Disable email changes if shifting away temporarily from code screen
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Secure Access Password</label>
                                <input 
                                    type="password" 
                                    name="password"
                                    value={formData.password}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full bg-zinc-950 border border-zinc-800/80 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors" 
                                    placeholder="••••••••" 
                                />
                            </div>

                            {!isLogin && (
                                <div>
                                    <label className="block text-[11px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Platform System Role</label>
                                    <select 
                                        name="role"
                                        value={formData.role}
                                        onChange={handleInputChange}
                                        className="w-full bg-zinc-950 border border-zinc-800/80 rounded-xl p-3 text-sm text-zinc-300 focus:outline-none focus:border-purple-500 transition-colors appearance-none cursor-pointer"
                                    >
                                        <option value="student">Student User Access</option>
                                        <option value="instructor">Academic Instructor Portal</option>
                                    </select>
                                </div>
                            )}

                            <button 
                                type="submit" 
                                disabled={loading}
                                className="w-full mt-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:from-zinc-800 disabled:to-zinc-800 text-white font-bold py-3 px-4 rounded-xl transition shadow-lg transform active:scale-98 text-sm"
                            >
                                {loading ? 'Executing Crypto Handshake...' : (isLogin ? 'Authorize Session' : 'Commit Configuration')}
                            </button>
                        </form>

                        <div className="mt-6 text-center text-xs text-zinc-500">
                            {isLogin ? "New to the learning node? " : "Already hold system authorization? "}
                            <button 
                                type="button"
                                onClick={() => {
                                    setIsLogin(!isLogin);
                                    setStatusMessage(null);
                                }}
                                className="text-purple-400 hover:text-purple-300 font-semibold underline underline-offset-4 bg-transparent border-0 cursor-pointer"
                            >
                                {isLogin ? 'Request Profile Instance' : 'Execute User Login'}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}