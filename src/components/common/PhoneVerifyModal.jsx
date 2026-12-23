import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck, MessageCircle, X, CheckCircle2, ArrowRight, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { authApi } from '../../services/api.js';
import toast from 'react-hot-toast';

const PhoneVerifyModal = () => {
  const { user, phonePromptOpen, setPhonePromptOpen, updateProfile } = useAuth();
  const { activeTemplateKey } = useStore();
  const isT2 = activeTemplateKey === 'saree-t2';

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('phone'); // phone | otp
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (phonePromptOpen) {
      const existingDigits = String(user?.phone || '').replace(/\D/g, '').slice(-10);
      setPhone(existingDigits);
      setOtp('');
      setStep('phone');
      setError('');
    }
  }, [phonePromptOpen, user?.phone]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  if (!phonePromptOpen || !user || user.role !== 'customer') return null;

  const cleanPhone = phone.replace(/\D/g, '').slice(-10);

  const handleClose = () => {
    setPhonePromptOpen(false);
  };

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    try {
      setSending(true);
      const res = await authApi.sendMyPhoneOtp({ phone: cleanPhone });
      if (res?.success) {
        setStep('otp');
        setOtp('');
        setCooldown(res.cooldownSeconds || 60);
        toast.success(res.message || 'OTP sent to your WhatsApp!');
      } else {
        setError(res?.message || 'Could not send OTP.');
      }
    } catch (err) {
      setError(err?.message || 'Could not send WhatsApp OTP.');
    } finally {
      setSending(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    const cleanOtp = otp.replace(/\D/g, '').trim();
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }

    try {
      setVerifying(true);
      const res = await authApi.verifyMyPhoneOtp({ phone: cleanPhone, otp: cleanOtp });
      if (res?.success) {
        updateProfile(res.user);
        toast.success('WhatsApp number verified! ✨');
        setPhonePromptOpen(false);
      } else {
        setError(res?.message || 'Invalid OTP.');
      }
    } catch (err) {
      setError(err?.message || 'OTP verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const modal = (
    <div
      className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        data-template={isT2 ? 'saree-t2' : 'saree-t1'}
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-md bg-white p-6 sm:p-8 shadow-2xl ${
          isT2
            ? 'border border-[#C9A86A]/40 rounded-none'
            : 'border border-gold/40 rounded-2xl sm:rounded-3xl'
        }`}
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 p-1.5 text-stone-400 hover:text-stone-700 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <div
            className={`w-12 h-12 mx-auto mb-3 flex items-center justify-center ${
              isT2
                ? 'bg-[#1B243B] text-[#C9A86A]'
                : 'bg-primary/10 text-primary rounded-full'
            }`}
          >
            <MessageCircle className="w-6 h-6" />
          </div>
          <span
            className={`text-[10px] uppercase tracking-[0.22em] font-bold block ${
              isT2 ? 'text-[#6A6F3B]' : 'text-gold-dark'
            }`}
          >
            WhatsApp Verification
          </span>
          <h2
            className={`font-serif text-xl sm:text-2xl font-bold mt-1 ${
              isT2 ? 'text-[#1B243B]' : 'text-primary'
            }`}
          >
            Verify Your Mobile Number
          </h2>
          <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
            {step === 'phone'
              ? 'Add your WhatsApp number for order updates, exclusive bridal offers & secure login.'
              : `Enter the 6-digit OTP sent to +91 ${cleanPhone} on WhatsApp.`}
          </p>
        </div>

        {error && (
          <div className="mb-4 px-3 py-2 text-xs text-rose-700 bg-rose-50 border border-rose-200">
            {error}
          </div>
        )}

        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-stone-700 block mb-1.5">
                WhatsApp Mobile Number *
              </label>
              <div
                className={`flex overflow-hidden border border-stone-300 bg-stone-50 focus-within:bg-white transition ${
                  isT2 ? 'focus-within:border-[#1B243B]' : 'rounded-lg focus-within:border-gold'
                }`}
              >
                <span className="px-3 py-2.5 bg-stone-100 border-r border-stone-200 text-xs font-bold text-stone-700 flex items-center gap-1 select-none">
                  <span>🇮🇳</span>
                  <span>+91</span>
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  required
                  autoFocus
                  className="w-full px-3 py-2.5 bg-transparent text-sm font-medium text-stone-900 focus:outline-none tracking-wide"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={sending || cleanPhone.length !== 10}
              className={`w-full py-3 text-xs font-bold uppercase tracking-wider text-white transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer ${
                isT2
                  ? 'bg-[#2C1F18] hover:bg-[#1B243B]'
                  : 'bg-primary hover:bg-primary-light rounded-lg shadow-md'
              }`}
            >
              <span>{sending ? 'Sending WhatsApp OTP...' : 'Send WhatsApp OTP'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="w-full text-center text-[11px] text-stone-500 hover:text-stone-800 py-1 cursor-pointer"
            >
              I&apos;ll verify later
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-stone-700">Enter 6-Digit OTP *</label>
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setOtp('');
                    setError('');
                  }}
                  className="text-[11px] font-semibold text-stone-500 hover:text-stone-900 underline cursor-pointer"
                >
                  Change number
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="• • • • • •"
                required
                autoFocus
                className={`w-full px-4 py-3 text-center text-lg font-bold tracking-[0.5em] border border-stone-300 bg-stone-50 focus:bg-white focus:outline-none text-stone-900 ${
                  isT2 ? 'focus:border-[#1B243B]' : 'rounded-lg focus:border-gold'
                }`}
              />
            </div>

            <button
              type="submit"
              disabled={verifying || otp.length !== 6}
              className={`w-full py-3 text-xs font-bold uppercase tracking-wider text-white transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer ${
                isT2
                  ? 'bg-[#2C1F18] hover:bg-[#1B243B]'
                  : 'bg-primary hover:bg-primary-light rounded-lg shadow-md'
              }`}
            >
              {verifying ? (
                <span>Verifying...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Verify &amp; Continue</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-[11px] text-stone-500 pt-1">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Secured via WhatsApp
              </span>
              <button
                type="button"
                disabled={cooldown > 0 || sending}
                onClick={handleSendOtp}
                className="inline-flex items-center gap-1 font-semibold text-stone-800 hover:underline disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};

export default PhoneVerifyModal;
