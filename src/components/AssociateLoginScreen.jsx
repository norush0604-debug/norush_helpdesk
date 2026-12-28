import React, { useState } from 'react';
import { Headphones, ShieldCheck, Lock, Mail, ArrowLeft, RefreshCw } from 'lucide-react';
import { initHelpdeskLogin, verifyHelpdeskOtp } from '../api/helpdeskApi';

export default function AssociateLoginScreen({ onAuthenticated }) {
  const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [maskedOtpEmail, setMaskedOtpEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleInitLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await initHelpdeskLogin(email.trim().toLowerCase(), password);
      setMaskedOtpEmail(res?.data?.maskedOtpEmail || email.trim());
      setInfo(res?.message || 'A 6-digit login OTP has been sent to your email.');
      setStep('otp');
      setOtp('');
    } catch (err) {
      setError(
        err.message ||
          'Sign in failed. Verify your @norushh.com email and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await verifyHelpdeskOtp(email.trim().toLowerCase(), otp.trim());
      onAuthenticated(res?.data);
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await initHelpdeskLogin(email.trim().toLowerCase(), password);
      setInfo(res?.message || 'A new 6-digit OTP has been emailed.');
    } catch (err) {
      setError(err.message || 'Could not resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
        background: 'linear-gradient(135deg, #0f172a 0%, #134e4a 100%)',
      }}
    >
      <div className="modal-card" style={{ width: 'min(100%, 450px)', boxShadow: '0 24px 64px rgba(0,0,0,0.35)' }}>
        <div className="card-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-mark"><Headphones size={20} /></div>
            <div>
              <h2 style={{ fontSize: 18 }}>NoRush Helpdesk Portal</h2>
              <p>
                {step === 'credentials'
                  ? 'Step 1 of 2 · Associate Credentials'
                  : 'Step 2 of 2 · Email OTP Verification'}
              </p>
            </div>
          </div>
          <span className="badge badge-emerald" style={{ marginTop: 2 }}>
            <Lock size={11} /> 2-Step Email OTP Required on Every Login
          </span>
        </div>

        <div className="card-body">
          {step === 'credentials' ? (
            <form className="form-stack" onSubmit={handleInitLogin}>
              <div className="field">
                <label htmlFor="assoc-email">NoRush Associate Email (@norushh.com)</label>
                <input
                  id="assoc-email"
                  type="email"
                  className="input"
                  placeholder="name.helpdesk@norushh.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="field">
                <label htmlFor="assoc-password">Password (or Temporary Onboarding Password)</label>
                <input
                  id="assoc-password"
                  type="password"
                  className="input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {error && (
                <div className="badge badge-red" style={{ padding: '10px 12px', borderRadius: 8, whiteSpace: 'normal', lineHeight: 1.4 }}>
                  {error}
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', minHeight: 42 }}>
                {loading ? 'Sending Login OTP...' : 'Continue & Send Email OTP'}
              </button>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: '#64748b', paddingTop: 6, borderTop: '1px solid #e5e9f2' }}>
                <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1, color: '#0f766e' }} />
                <span>
                  Associate accounts and temporary passwords are sent by the Admin Panel to your personal email. Passwords expire every <strong>14 days</strong>.
                </span>
              </div>
            </form>
          ) : (
            <form className="form-stack" onSubmit={handleVerifyOtp}>
              <div className="info-box" style={{ background: '#f0fdfa', borderColor: '#99f6e4' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#0f766e', fontSize: 13 }}>
                  <Mail size={15} /> OTP Sent to {maskedOtpEmail}
                </div>
                <div style={{ fontSize: 12, color: '#475569' }}>
                  {info || 'Check your personal email inbox and enter the 6-digit verification code below.'}
                </div>
              </div>

              <div className="field">
                <label htmlFor="assoc-otp">6-Digit Email OTP</label>
                <input
                  id="assoc-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  pattern="\d{6}"
                  className="input"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  style={{ fontSize: 20, letterSpacing: 6, fontWeight: 700, textAlign: 'center' }}
                  required
                  autoFocus
                />
              </div>

              {error && (
                <div className="badge badge-red" style={{ padding: '10px 12px', borderRadius: 8, whiteSpace: 'normal', lineHeight: 1.4 }}>
                  {error}
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={loading || otp.length !== 6} style={{ width: '100%', minHeight: 42 }}>
                {loading ? 'Verifying OTP...' : 'Verify OTP & Sign In'}
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6, borderTop: '1px solid #e5e9f2' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setStep('credentials');
                    setError('');
                    setOtp('');
                  }}
                >
                  <ArrowLeft size={13} /> Back
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={loading}
                  onClick={handleResendOtp}
                >
                  <RefreshCw size={13} /> Resend OTP
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
