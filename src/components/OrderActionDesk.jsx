import React, { useEffect, useState, useCallback } from 'react';
import { Search, RotateCcw, Bike, XCircle, Clock } from 'lucide-react';
import { lookupOrders, runOrderAction } from '../api/helpdeskApi';
import { formatINR, formatDateTime, humanize } from '../data/helpdeskCatalog';

export default function OrderActionDesk({ user, onNotify, onQuickRefundReturn, onStatsChange }) {
  const isAgent = Boolean(user?.isAgent);
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const searchOrders = useCallback(async (q) => {
    setLoading(true);
    try {
      const res = await lookupOrders(q);
      setOrders(res?.data?.orders || []);
      if (res?.data?.selectedOrder) {
        setSelectedOrder(res.data.selectedOrder);
      }
    } catch (err) {
      onNotify(err.message || 'Could not look up orders', true);
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    searchOrders('');
  }, [searchOrders]);

  const handleSubmitSearch = (e) => {
    e.preventDefault();
    searchOrders(query.trim());
  };

  const inspectOrder = (orderId) => {
    setQuery(`NR-${orderId}`);
    searchOrders(String(orderId));
  };

  const handleOrderAction = async (action) => {
    if (!selectedOrder) return;
    const label = action === 'cancel_order' ? 'Cancel Order' : 'Release Delivery Partner';
    const reason = window.prompt(`Enter reason for "${label}" on ${selectedOrder.orderNumber}:`);
    if (reason === null) return;
    setActionBusy(true);
    try {
      const res = await runOrderAction(selectedOrder.id, { action, reason: reason.trim() || label });
      onNotify(res?.message || 'Action completed');
      await searchOrders(String(selectedOrder.id));
      onStatsChange?.();
    } catch (err) {
      onNotify(err.message || 'Action failed', true);
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Order Lookup &amp; Helpdesk Action Desk</h2>
            <p>
              {isAgent
                ? 'Inspect any order, view Pickup/Delivery OTPs, release stuck riders, cancel orders, or issue Razorpay refunds'
                : 'Look up your orders, view live payment & delivery status, and initiate refunds or returns'}
            </p>
          </div>
          <form onSubmit={handleSubmitSearch} style={{ display: 'flex', gap: 8 }}>
            <input
              type="search"
              className="input"
              placeholder={isAgent ? 'Order ID (NR-42), customer email, rider...' : 'Order ID (e.g. NR-42)'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ minWidth: 260 }}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
              <Search size={14} /> Search
            </button>
          </form>
        </div>

        {selectedOrder && (
          <div className="card-body" style={{ borderBottom: '1px solid #e5e9f2', background: '#f8fafc', display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: 18 }}>
                  {selectedOrder.orderNumber} · {formatINR(selectedOrder.total)}
                </h3>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  Customer: <strong>{selectedOrder.customerName}</strong> ({selectedOrder.customerEmail}) · Placed {formatDateTime(selectedOrder.createdAt)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onQuickRefundReturn?.(selectedOrder, null)}
                >
                  <RotateCcw size={14} /> Initiate Refund / Return
                </button>
                {isAgent && selectedOrder.delivery && selectedOrder.delivery.status !== 'delivered' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={actionBusy}
                    onClick={() => handleOrderAction('release_delivery')}
                  >
                    <Bike size={14} /> Release Rider
                  </button>
                )}
                {isAgent && selectedOrder.status !== 'delivered' && selectedOrder.status !== 'cancelled' && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={actionBusy}
                    onClick={() => handleOrderAction('cancel_order')}
                  >
                    <XCircle size={14} /> Cancel Order
                  </button>
                )}
              </div>
            </div>

            <div className="order-grid">
              <div className="info-box" style={{ background: '#fff' }}>
                <h4>Order &amp; Items</h4>
                <div>Status: <span className="badge badge-blue">{humanize(selectedOrder.status)}</span></div>
                <div>Payment: <span className={`badge ${selectedOrder.paymentStatus === 'paid' ? 'badge-emerald' : 'badge-amber'}`}>{humanize(selectedOrder.paymentStatus)}</span></div>
                {(selectedOrder.items || []).map((item) => (
                  <div key={item.id} style={{ fontSize: 12, paddingTop: 4, borderTop: '1px solid #f1f5f9' }}>
                    <strong>{item.productName}</strong> × {item.quantity} ({formatINR(item.unitPrice)})
                    <div style={{ color: '#64748b' }}>Seller: {item.storeName || '—'} {item.sellerPhone ? `· ${item.sellerPhone}` : ''}</div>
                  </div>
                ))}
              </div>

              <div className="info-box" style={{ background: '#fff' }}>
                <h4>Delivery &amp; OTP Verification</h4>
                {selectedOrder.delivery ? (
                  <>
                    <div>Rider: <strong>{selectedOrder.delivery.partnerName || 'Assigned'}</strong> ({selectedOrder.delivery.partnerPhone || '—'})</div>
                    <div>Delivery Status: <span className="badge badge-purple">{humanize(selectedOrder.delivery.status)}</span></div>
                    <div>Pincode: <strong>{selectedOrder.delivery.pincode}</strong> · Payout: {formatINR(selectedOrder.delivery.deliveryEarning)}</div>
                    {isAgent && (
                      <div style={{ display: 'grid', gap: 6, marginTop: 4 }}>
                        <span className="otp-chip">
                          Pickup OTP: {selectedOrder.delivery.pickupOtp || '—'} ({selectedOrder.delivery.pickupOtpVerifiedAt ? 'Verified' : 'Pending'})
                        </span>
                        <span className="otp-chip">
                          Delivery OTP: {selectedOrder.delivery.deliveryOtp || '—'} ({selectedOrder.delivery.deliveryOtpVerifiedAt ? 'Verified' : 'Pending'})
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div style={{ color: '#64748b', fontSize: 12 }}>No delivery partner assigned yet.</div>
                )}
              </div>

              <div className="info-box" style={{ background: '#fff' }}>
                <h4>Razorpay Payments</h4>
                {(selectedOrder.payments || []).length === 0 ? (
                  <div style={{ color: '#64748b', fontSize: 12 }}>No gateway transactions recorded yet.</div>
                ) : (
                  selectedOrder.payments.map((p) => (
                    <div key={p.id} style={{ fontSize: 12, borderBottom: '1px solid #f1f5f9', paddingBottom: 6 }}>
                      <div><strong>{p.gateway}</strong> · {formatINR(p.amount)} · <span className="badge badge-emerald">{p.status}</span></div>
                      <div style={{ fontFamily: 'monospace', fontSize: 11, color: '#64748b' }}>
                        {p.gatewayPaymentId || p.gatewayOrderId}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {(selectedOrder.history || []).length > 0 && (
              <div className="info-box" style={{ background: '#fff' }}>
                <h4 style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={13} /> Order Timeline
                </h4>
                <div style={{ display: 'grid', gap: 6 }}>
                  {selectedOrder.history.map((h) => (
                    <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12, borderTop: '1px solid #f1f5f9', paddingTop: 6 }}>
                      <span><strong>{humanize(h.status)}</strong> — {h.description}</span>
                      <span style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{formatDateTime(h.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="table-wrap">
          {loading ? (
            <div className="empty-box">Searching orders...</div>
          ) : orders.length === 0 ? (
            <div className="empty-box">No orders found.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Inspect</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.orderNumber}</strong></td>
                    <td>
                      <div><strong>{o.customerName}</strong></div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{o.customerEmail}</div>
                    </td>
                    <td><span className="badge badge-blue">{humanize(o.status)}</span></td>
                    <td>
                      <span className={`badge ${o.paymentStatus === 'paid' ? 'badge-emerald' : o.paymentStatus === 'refunded' ? 'badge-purple' : 'badge-amber'}`}>
                        {humanize(o.paymentStatus)}
                      </span>
                    </td>
                    <td><strong>{formatINR(o.total)}</strong></td>
                    <td style={{ fontSize: 12 }}>{formatDateTime(o.createdAt)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => inspectOrder(o.id)}>
                        Open Desk
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
