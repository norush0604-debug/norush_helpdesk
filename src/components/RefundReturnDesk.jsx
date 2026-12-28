import React, { useEffect, useState, useCallback } from 'react';
import { Plus, RefreshCw, X, Check, Ban, Truck, CreditCard } from 'lucide-react';
import {
  listRefundReturns,
  createRefundOrReturn,
  updateRefundOrReturn,
  lookupOrders,
} from '../api/helpdeskApi';
import { formatINR, formatDateTime, humanize } from '../data/helpdeskCatalog';

const rrStatusClass = (status) => {
  if (status === 'completed') return 'badge-emerald';
  if (status === 'rejected') return 'badge-red';
  if (status === 'approved' || status === 'pickup_scheduled') return 'badge-blue';
  if (status === 'processing') return 'badge-purple';
  return 'badge-amber';
};

export default function RefundReturnDesk({ user, prefillOrder, onClearPrefill, onNotify, onStatsChange }) {
  const isAgent = Boolean(user?.isAgent);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ actionType: 'all', status: 'all' });

  const [showModal, setShowModal] = useState(false);
  const [recentOrders, setRecentOrders] = useState([]);
  const [form, setForm] = useState({
    orderId: '',
    ticketId: '',
    actionType: 'refund',
    amount: '',
    reason: '',
    notes: '',
    processImmediately: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listRefundReturns(filters);
      setItems(res?.data || []);
    } catch (err) {
      onNotify(err.message || 'Could not load refund & return requests', true);
    } finally {
      setLoading(false);
    }
  }, [filters, onNotify]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (prefillOrder?.order) {
      setForm({
        orderId: String(prefillOrder.order.id),
        ticketId: prefillOrder.ticketId ? String(prefillOrder.ticketId) : '',
        actionType: 'refund',
        amount: String(prefillOrder.order.total || ''),
        reason: '',
        notes: '',
        processImmediately: isAgent,
      });
      setShowModal(true);
      onClearPrefill?.();
    }
  }, [prefillOrder, isAgent, onClearPrefill]);

  const openModal = async () => {
    setShowModal(true);
    try {
      const res = await lookupOrders('');
      setRecentOrders(res?.data?.orders || []);
    } catch {
      setRecentOrders([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await createRefundOrReturn({
        orderId: form.orderId,
        ticketId: form.ticketId || null,
        actionType: form.actionType,
        amount: form.amount !== '' ? Number(form.amount) : undefined,
        reason: form.reason.trim(),
        notes: form.notes.trim() || undefined,
        processImmediately: isAgent && form.processImmediately,
      });
      onNotify(res?.message || 'Refund/return request submitted');
      setShowModal(false);
      setForm({
        orderId: '',
        ticketId: '',
        actionType: 'refund',
        amount: '',
        reason: '',
        notes: '',
        processImmediately: false,
      });
      await loadList();
      onStatsChange?.();
    } catch (err) {
      onNotify(err.message || 'Could not submit request', true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (row, nextStatus, triggerRazorpayRefund = false) => {
    try {
      const res = await updateRefundOrReturn(row.id, {
        status: nextStatus,
        triggerRazorpayRefund,
      });
      onNotify(res?.message || `Updated #${row.id} to ${humanize(nextStatus)}`);
      await loadList();
      onStatsChange?.();
    } catch (err) {
      onNotify(err.message || 'Could not update status', true);
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>Refunds, Returns &amp; Replacements</h2>
          <p>
            {isAgent
              ? 'Approve returns, schedule reverse pickups, and trigger live Razorpay refunds'
              : 'Initiate and track refunds, returns, or replacements for your orders'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadList}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={openModal}>
            <Plus size={15} /> Initiate Refund / Return
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <select
          className="select"
          value={filters.actionType}
          onChange={(e) => setFilters((f) => ({ ...f, actionType: e.target.value }))}
        >
          <option value="all">All Request Types</option>
          <option value="refund">Refunds</option>
          <option value="return">Returns</option>
          <option value="replacement">Replacements</option>
        </select>
        <select
          className="select"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="all">All Statuses</option>
          <option value="requested">Requested</option>
          <option value="approved">Approved</option>
          <option value="pickup_scheduled">Pickup Scheduled</option>
          <option value="processing">Processing</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="table-wrap">
        {loading ? (
          <div className="empty-box">Loading refund &amp; return requests...</div>
        ) : items.length === 0 ? (
          <div className="empty-box">No refund or return requests yet.</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Order</th>
                {isAgent && <th>Customer</th>}
                <th>Type</th>
                <th>Amount</th>
                <th>Reason</th>
                <th>Gateway Ref</th>
                <th>Status</th>
                <th>Created</th>
                {isAgent && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id}>
                  <td><strong>RR-{row.id}</strong></td>
                  <td>
                    <strong>{row.orderNumber}</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      Paid: {humanize(row.orderPaymentStatus)}
                    </div>
                  </td>
                  {isAgent && (
                    <td>
                      <div><strong>{row.customerName}</strong></div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{row.customerEmail}</div>
                    </td>
                  )}
                  <td>
                    <span className={`badge ${row.actionType === 'refund' ? 'badge-purple' : 'badge-blue'}`}>
                      {row.actionType}
                    </span>
                  </td>
                  <td><strong>{formatINR(row.amount)}</strong></td>
                  <td style={{ maxWidth: 220 }}>{row.reason}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{row.gatewayRefundId || '—'}</td>
                  <td>
                    <span className={`badge ${rrStatusClass(row.status)}`}>{humanize(row.status)}</span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>{formatDateTime(row.createdAt)}</td>
                  {isAgent && (
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        {row.status === 'requested' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            title="Approve request"
                            onClick={() => handleUpdateStatus(row, 'approved', false)}
                          >
                            <Check size={13} /> Approve
                          </button>
                        )}
                        {row.actionType !== 'refund' && (row.status === 'requested' || row.status === 'approved') && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            title="Schedule return pickup"
                            onClick={() => handleUpdateStatus(row, 'pickup_scheduled', false)}
                          >
                            <Truck size={13} /> Pickup
                          </button>
                        )}
                        {row.status !== 'completed' && row.status !== 'rejected' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            title="Complete & trigger Razorpay refund"
                            onClick={() => handleUpdateStatus(row, 'completed', row.actionType === 'refund')}
                          >
                            <CreditCard size={13} /> {row.actionType === 'refund' ? 'Refund Now' : 'Complete'}
                          </button>
                        )}
                        {row.status !== 'completed' && row.status !== 'rejected' && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            title="Reject request"
                            onClick={() => handleUpdateStatus(row, 'rejected', false)}
                          >
                            <Ban size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <h2>Initiate Refund / Return / Replacement</h2>
                <p>Recorded on the order timeline with full audit trail</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="card-body">
              <form className="form-stack" onSubmit={handleSubmit}>
                <div className="field-row">
                  <div className="field">
                    <label>Order</label>
                    {recentOrders.length > 0 && !form.orderId ? (
                      <select
                        className="select"
                        value={form.orderId}
                        onChange={(e) => {
                          const found = recentOrders.find((o) => String(o.id) === e.target.value);
                          setForm((s) => ({
                            ...s,
                            orderId: e.target.value,
                            amount: found ? String(found.total) : s.amount,
                          }));
                        }}
                        required
                      >
                        <option value="">Select an order...</option>
                        {recentOrders.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.orderNumber} · {formatINR(o.total)} ({humanize(o.status)})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g. NR-42"
                        value={form.orderId}
                        onChange={(e) => setForm((s) => ({ ...s, orderId: e.target.value }))}
                        required
                      />
                    )}
                  </div>
                  <div className="field">
                    <label>Action Type</label>
                    <select
                      className="select"
                      value={form.actionType}
                      onChange={(e) => setForm((s) => ({ ...s, actionType: e.target.value }))}
                    >
                      <option value="refund">Refund (Razorpay Digital)</option>
                      <option value="return">Return + Pickup</option>
                      <option value="replacement">Replacement</option>
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label>Refund / Return Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    className="input"
                    placeholder="Leave blank for full order total"
                    value={form.amount}
                    onChange={(e) => setForm((s) => ({ ...s, amount: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label>Reason</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. Damaged item, wrong product delivered, quality issue"
                    maxLength={255}
                    value={form.reason}
                    onChange={(e) => setForm((s) => ({ ...s, reason: e.target.value }))}
                    required
                  />
                </div>
                <div className="field">
                  <label>Additional Notes (optional)</label>
                  <textarea
                    className="textarea"
                    placeholder="Any extra context for operations or seller..."
                    value={form.notes}
                    onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))}
                  />
                </div>
                {isAgent && form.actionType === 'refund' && (
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={form.processImmediately}
                      onChange={(e) => setForm((s) => ({ ...s, processImmediately: e.target.checked }))}
                    />
                    Trigger Razorpay Refund API immediately
                  </label>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Processing...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
