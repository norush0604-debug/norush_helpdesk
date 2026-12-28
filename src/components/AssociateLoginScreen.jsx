import React, { useState } from 'react';
import { Headphones, ShieldCheck, Lock } from 'lucide-react';
import { loginUser, logoutUser, getHelpdeskProfile } from '../api/helpdeskApi';

export default function AssociateLoginScreen({ onAuthenticated }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginUser(email.trim().toLowerCase(), password);
      const profileRes = await getHelpdeskProfile();
      onAuthenticated(profileRes?.data);
    } catch (err) {
      await logoutUser();
      setError(
        err.message ||
          'Sign in failed. Only authorized @norushh.com Helpdesk Associates and Admins can access this portal.'
      );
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
      <div className="modal-card" style={{ width: 'min(100%, 440px)', boxShadow: '0 24px 64px rgba(0,0,0,0.35)' }}>
        <div className="card-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-mark"><Headphones size={20} /></div>
            <div>
              <h2 style={{ fontSize: 18 }}>NoRush Helpdesk Portal</h2>
              <p>Customer Service Associate Sign-In</p>
            </div>
          </div>
          <span className="badge badge-emerald" style={{ marginTop: 2 }}>
            <Lock size={11} /> Authorized @norushh.com Staff Only
          </span>
        </div>

        <div className="card-body">
          <form className="form-stack" onSubmit={handleSubmit}>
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
              <label htmlFor="assoc-password">Password</label>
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
              {loading ? 'Verifying Associate Access...' : 'Sign In to Helpdesk'}
            </button>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: '#64748b', paddingTop: 6, borderTop: '1px solid #e5e9f2' }}>
              <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1, color: '#0f766e' }} />
              <span>
                Associate IDs and <strong>@norushh.com</strong> logins are provisioned by your Administrator in the NoRush Admin Panel under <em>Helpdesk Associates</em>.
              </span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
