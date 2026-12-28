import React, { useEffect, useState, useCallback } from 'react';
import { RefreshCw, Check, X, Store } from 'lucide-react';
import { listSellerProfileRequests, reviewSellerProfileRequest } from '../api/helpdeskApi';
import { formatDateTime, humanize } from '../data/helpdeskCatalog';

const reqStatusBadge = (status) => {
  if (status === 'approved') return 'badge-emerald';
  if (status === 'rejected') return 'badge-red';
  return 'badge-amber';
};

export default function SellerProfileRequestsDesk({ onNotify, onStatsChange }) {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listSellerProfileRequests(statusFilter);
      setRows(res?.data || []);
    } catch (err) {
      onNotify(err.message || 'Could not load seller profile change requests', true);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, onNotify]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleReview = async (row, decision) => {
    const promptMsg =
      decision === 'approved'
        ? `Approve ${row.fieldLabel} change for ${row.shopName} to "${row.requestedValue}"?\nOptional review note:`
        : `Reject ${row.fieldLabel} change for ${row.shopName}?\nEnter rejection reason / note:`;
    const note = window.prompt(promptMsg, '');
    if (note === null) return;

    setBusyId(row.id);
    try {
      const res = await reviewSellerProfileRequest(row.id, {
        status: decision,
        adminNote: note.trim() || undefined,
      });
      onNotify(res?.message || `Request #${row.id} ${decision}`);
      await loadRequests();
      onStatsChange?.();
    } catch (err) {
      onNotify(err.message || 'Could not update request', true);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>Seller Profile Change Requests</h2>
          <p>Review and approve/reject locked seller profile updates (GST, PAN, Bank Details, UPI, NoRush Email)</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadRequests}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <select
          className="select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="pending">Pending Review</option>
          <option value="all">All Requests</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="table-wrap">
        {loading ? (
          <div className="empty-box">Loading seller profile change requests...</div>
        ) : rows.length === 0 ? (
          <div className="empty-box">
            <Store size={26} style={{ marginBottom: 8, opacity: 0.4 }} />
            <div>No {statusFilter === 'all' ? '' : statusFilter} seller profile change requests.</div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Seller / Store</th>
                <th>Field</th>
                <th>Current Value</th>
                <th>Requested Value</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Submitted</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><strong>PR-{row.id}</strong></td>
                  <td>
                    <div><strong>{row.shopName}</strong></div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      {row.sellerName} · {row.sellerEmail}
                    </div>
                  </td>
                  <td><span className="badge badge-purple">{row.fieldLabel}</span></td>
                  <td style={{ color: '#64748b', fontSize: 12 }}>{row.currentValue || '—'}</td>
                  <td><strong>{row.requestedValue}</strong></td>
                  <td style={{ maxWidth: 220, fontSize: 12 }}>
                    {row.reason || '—'}
                    {row.adminNote && (
                      <div style={{ marginTop: 4, color: '#0f766e', fontSize: 11 }}>
                        Note: {row.adminNote}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${reqStatusBadge(row.status)}`}>{humanize(row.status)}</span>
                    {row.reviewedByName && (
                      <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>
                        by {row.reviewedByName}
                      </div>
                    )}
                  </td>
                  <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{formatDateTime(row.createdAt)}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {row.status === 'pending' ? (
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busyId === row.id}
                          onClick={() => handleReview(row, 'approved')}
                        >
                          <Check size={13} /> Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busyId === row.id}
                          onClick={() => handleReview(row, 'rejected')}
                        >
                          <X size={13} /> Reject
                        </button>
                      </div>
                    ) : (
                      <span style={{ fontSize: 11, color: '#94a3b8' }}>Reviewed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
