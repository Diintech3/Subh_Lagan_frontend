import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { authApi } from '../services/api.js';
import { User, Mail, Lock, Eye, EyeOff, ArrowRight, CheckCircle2, MessageCircle, RotateCcw } from 'lucide-react';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import toast from 'react-hot-toast';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // WhatsApp OTP verification state
  const [otpEnabled, setOtpEnabled] = useState(true);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [verificationToken, setVerificationToken] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectPath = location.state?.from?.pathname || '/';

  useEffect(() => {
    authApi
      .getOtpConfig()
      .then((res) => {
        if (res && typeof res.whatsappOtpEnabled === 'boolean') {
          setOtpEnabled(res.whatsappOtpEnabled);
        }
      })
      .catch(() => {
        // Default keeps OTP verification enabled safely
      });
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const cleanPhone = formData.phone.replace(/\D/g, '').slice(-10);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone') {
      const digits = value.replace(/\D/g, '').slice(0, 10);
      setFormData((prev) => ({ ...prev, phone: digits }));
      setPhoneVerified(false);
      setVerificationToken('');
      setOtpSent(false);
      setOtpCode('');
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSendOtp = async () => {
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      toast.error('Please enter a valid 10-digit Indian mobile number');
      return;
    }
    try {
      setOtpSending(true);
      const res = await authApi.sendRegisterOtp({
        phone: cleanPhone,
        email: formData.email.trim() || undefined,
      });
      if (res?.success) {
        setOtpSent(true);
        setOtpCode('');
        setCooldown(res.cooldownSeconds || 60);
        toast.success(res.message || 'OTP sent to your WhatsApp!');
      } else {
        toast.error(res?.message || 'Could not send OTP');
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to send WhatsApp OTP');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otpCode.length !== 6) {
      toast.error('Please enter the 6-digit OTP');
      return;
    }
    try {
      setOtpVerifying(true);
      const res = await authApi.verifyRegisterOtp({
        phone: cleanPhone,
        otp: otpCode,
      });
      if (res?.success && res.verificationToken) {
        setPhoneVerified(true);
        setVerificationToken(res.verificationToken);
        setOtpSent(false);
        toast.success('Mobile number verified on WhatsApp! ✓');
      } else {
        toast.error(res?.message || 'Invalid OTP');
      }
    } catch (err) {
      toast.error(err?.message || 'OTP verification failed');
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      toast.error('Please enter a valid 10-digit Indian mobile number');
      return;
    }

    if (otpEnabled && !phoneVerified) {
      toast.error('Please verify your mobile number via WhatsApp OTP first');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    const result = await register({
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: cleanPhone,
      password: formData.password,
      ...(otpEnabled ? { phoneVerificationToken: verificationToken } : {}),
    });
    setLoading(false);

    if (result?.success) {
      toast.success('Account created successfully!', {
        duration: 4000,
        icon: '✨',
      });
      navigate(redirectPath, { replace: true });
    }
  };

  return (
    <div className="bg-cream/30 min-h-screen py-12">
      <div className="max-w-md mx-auto px-4 sm:px-6">
        <Breadcrumb items={[{ label: 'Create Account' }]} />

        <div className="bg-white rounded-3xl p-8 border border-gold/40 shadow-luxury space-y-6 mt-4">
          <div className="text-center">
            <Link to="/" className="inline-block mb-3 group" title="Subh Lagan Sarees">
              <img
                src="/logo.png"
                alt="Subh Lagan Sarees"
                className="h-16 sm:h-20 w-auto mx-auto object-contain drop-shadow-sm group-hover:scale-105 transition-transform duration-300"
              />
            </Link>
            <span className="text-gold-dark text-[10px] uppercase tracking-[0.25em] font-semibold block">
              Join Subh Lagan Sarees
            </span>
            <h1 className="font-serif text-2xl font-bold text-primary mt-1">
              Create Customer Account
            </h1>
            <p className="text-xs text-stone-500 mt-1">
              Enjoy seamless Cash on Delivery ordering, order tracking, and curated royal trousseau offers.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div>
              <label className="font-medium text-stone-600 block mb-1">Full Name *</label>
              <div className="relative">
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Priya Sharma"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-gold focus:bg-white"
                />
                <User className="absolute left-3 top-3 w-4 h-4 text-stone-400" />
              </div>
            </div>

            <div>
              <label className="font-medium text-stone-600 block mb-1">Email Address *</label>
              <div className="relative">
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-gold focus:bg-white"
                />
                <Mail className="absolute left-3 top-3 w-4 h-4 text-stone-400" />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="font-medium text-stone-700">WhatsApp Mobile Number *</label>
                {phoneVerified ? (
                  <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-bold">
                    <CheckCircle2 className="w-3 h-3" /> Verified
                  </span>
                ) : (
                  <span className="text-[10px] text-primary font-bold">
                    {otpEnabled ? 'WhatsApp OTP required' : 'Used for updates'}
                  </span>
                )}
              </div>
              <div className="relative flex rounded-lg overflow-hidden border border-stone-200 bg-stone-50 focus-within:border-gold focus-within:bg-white transition shadow-xs">
                <div className="px-3 py-2.5 bg-stone-100/90 border-r border-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1 select-none">
                  <span>🇮🇳</span>
                  <span>+91</span>
                </div>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="9876543210"
                  required
                  maxLength={10}
                  disabled={phoneVerified}
                  className="w-full px-3 py-2.5 bg-transparent text-xs font-medium focus:outline-none disabled:opacity-70"
                />
                {otpEnabled && !phoneVerified && (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpSending || cooldown > 0 || cleanPhone.length !== 10}
                    className="px-3 py-2 bg-primary hover:bg-primary-light text-white text-[10px] font-bold uppercase tracking-wider whitespace-nowrap disabled:opacity-45 cursor-pointer transition"
                  >
                    {otpSending ? 'Sending...' : cooldown > 0 ? `${cooldown}s` : otpSent ? 'Resend' : 'Send OTP'}
                  </button>
                )}
                {phoneVerified && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhoneVerified(false);
                      setVerificationToken('');
                      setOtpSent(false);
                    }}
                    className="px-3 py-2 text-[10px] font-bold text-stone-600 hover:text-primary underline whitespace-nowrap cursor-pointer"
                  >
                    Change
                  </button>
                )}
              </div>

              {otpEnabled && otpSent && !phoneVerified && (
                <div className="mt-2 p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between text-[10px] text-emerald-800 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle className="w-3 h-3" />
                      Enter 6-digit OTP sent to WhatsApp
                    </span>
                    <button
                      type="button"
                      disabled={cooldown > 0 || otpSending}
                      onClick={handleSendOtp}
                      className="inline-flex items-center gap-0.5 font-bold underline disabled:opacity-40 cursor-pointer"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      {cooldown > 0 ? `${cooldown}s` : 'Resend'}
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="flex-1 px-3 py-2 bg-white border border-emerald-300 rounded-md text-center font-bold tracking-[0.35em] text-xs focus:outline-none focus:border-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={otpVerifying || otpCode.length !== 6}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold uppercase tracking-wider rounded-md disabled:opacity-50 cursor-pointer transition"
                    >
                      {otpVerifying ? '...' : 'Verify'}
                    </button>
                  </div>
                </div>
              )}

              <p className="text-[10px] text-stone-400 mt-1">
                {otpEnabled
                  ? 'We will send a 6-digit verification code on WhatsApp.'
                  : '10-digit Indian mobile number for order updates.'}
              </p>
            </div>

            <div>
              <label className="font-medium text-stone-600 block mb-1">Create Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimum 6 characters"
                  required
                  className="w-full pl-9 pr-9 py-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-gold focus:bg-white"
                />
                <Lock className="absolute left-3 top-3 w-4 h-4 text-stone-400" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-stone-400 hover:text-stone-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="font-medium text-stone-600 block mb-1">Confirm Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter your password"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-gold focus:bg-white"
                />
                <Lock className="absolute left-3 top-3 w-4 h-4 text-stone-400" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary hover:bg-primary-light text-white font-semibold uppercase tracking-wider rounded-lg shadow-md transition flex items-center justify-center space-x-2 disabled:opacity-50 mt-2 cursor-pointer"
            >
              <span>{loading ? 'Creating Account...' : 'Register Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 text-center text-xs text-stone-600 border-t border-stone-100">
            Already registered?{' '}
            <Link to="/login" className="font-bold text-primary hover:text-gold-dark underline">
              Sign In with Mobile OTP
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;

