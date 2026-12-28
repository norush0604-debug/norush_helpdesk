import React, { useState } from 'react';
import { KeyRound, ShieldAlert, LogOut } from 'lucide-react';
import { changeHelpdeskPassword } from '../api/helpdeskApi';

export default function ForcePasswordChangeScreen({ user, onPasswordUpdated, onLogout }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isExpired = user?.passwordChangeReason === 'expired_14_days';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation password do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your current/temporary password.');
      return;
    }

    setLoading(true);
    try {
      const res = await changeHelpdeskPassword(currentPassword, newPassword);
      onPasswordUpdated(res?.data, res?.message);
    } catch (err) {
      setError(err.message || 'Could not update password. Please verify your current password.');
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
      <div className="modal-card" style={{ width: 'min(100%, 470px)', boxShadow: '0 24px 64px rgba(0,0,0,0.35)' }}>
        <div className="card-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-mark" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
              <KeyRound size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: 18 }}>
                {isExpired ? 'Password Expired (14-Day Policy)' : 'Set Your Helpdesk Password'}
              </h2>
              <p>{user?.name} · {user?.email}</p>
            </div>
          </div>
          <span className="badge badge-amber">
            <ShieldAlert size={12} />
            {isExpired
              ? 'Your password is older than 14 days — update required'
              : 'First login with temporary password — set your own password'}
          </span>
        </div>

        <div className="card-body">
          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="cp-current">
                {isExpired ? 'Current Expired Password' : 'Temporary Password (from onboarding email)'}
              </label>
              <input
                id="cp-current"
                type="password"
                className="input"
                placeholder="Enter current/temporary password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="field">
              <label htmlFor="cp-new">New Password (min 8 characters)</label>
              <input
                id="cp-new"
                type="password"
                className="input"
                placeholder="Choose a strong new password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="cp-confirm">Confirm New Password</label>
              <input
                id="cp-confirm"
                type="password"
                className="input"
                placeholder="Re-enter new password"
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <div className="badge badge-red" style={{ padding: '10px 12px', borderRadius: 8, whiteSpace: 'normal', lineHeight: 1.4 }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', minHeight: 42 }}>
              {loading ? 'Updating Password...' : 'Save New Password & Enter Helpdesk'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#64748b', paddingTop: 8, borderTop: '1px solid #e5e9f2' }}>
              <span>New password will be valid for the next <strong>14 days</strong>.</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onLogout}>
                <LogOut size={13} /> Sign Out
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
