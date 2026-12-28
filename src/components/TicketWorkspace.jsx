import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Send, RotateCcw, Lock, X, RefreshCw } from 'lucide-react';
import {
  listTickets,
  createTicket,
  getTicketDetail,
  addTicketMessage,
  updateTicket,
  lookupOrders,
} from '../api/helpdeskApi';
import {
  ROLE_META,
  TICKET_CATEGORIES,
  TICKET_STATUSES,
  PRIORITIES,
  CANNED_RESPONSES,
  formatDateTime,
  formatINR,
  humanize,
} from '../data/helpdeskCatalog';

const statusBadgeClass = (status) => {
  if (status === 'resolved' || status === 'closed') return 'badge-emerald';
  if (status === 'escalated') return 'badge-red';
  if (status === 'in_progress') return 'badge-blue';
  if (status === 'waiting_customer') return 'badge-purple';
  return 'badge-amber';
};

const priorityBadgeClass = (priority) => {
  if (priority === 'urgent') return 'badge-red';
  if (priority === 'high') return 'badge-amber';
  if (priority === 'low') return 'badge-slate';
  return 'badge-blue';
};

export default function TicketWorkspace({ user, onNotify, onQuickRefundReturn, onStatsChange }) {
  const isAgent = Boolean(user?.isAgent);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ role: 'all', status: 'all', priority: 'all', category: 'all', q: '' });

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [sending, setSending] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [recentOrders, setRecentOrders] = useState([]);
  const [newTicket, setNewTicket] = useState({
    requesterRole: 'user',
    requesterEmail: '',
    category: 'order_issue',
    priority: 'medium',
    orderId: '',
    subject: '',
    message: '',
  });
  const [creating, setCreating] = useState(false);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listTickets(filters);
      const rows = res?.data || [];
      setTickets(rows);
      if (rows.length && !rows.some((r) => r.id === selectedId)) {
        setSelectedId(rows[0].id);
      }
    } catch (err) {
      onNotify(err.message || 'Could not load tickets', true);
    } finally {
      setLoading(false);
    }
  }, [filters, onNotify, selectedId]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const fetchDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null);
      return;
    }
    setDetailLoading(true);
    try {
      const res = await getTicketDetail(id);
      setDetail(res?.data || null);
    } catch (err) {
      onNotify(err.message || 'Could not load ticket conversation', true);
    } finally {
      setDetailLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    fetchDetail(selectedId);
  }, [selectedId, fetchDetail]);

  const openCreateModal = async () => {
    setShowCreate(true);
    try {
      const res = await lookupOrders('');
      setRecentOrders(res?.data?.orders || []);
    } catch {
      setRecentOrders([]);
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await createTicket({
        ...newTicket,
        orderId: newTicket.orderId || null,
      });
      onNotify(`Ticket ${res?.data?.ticketNumber || ''} created successfully`);
      setShowCreate(false);
      setNewTicket({
        requesterRole: 'user',
        requesterEmail: '',
        category: 'order_issue',
        priority: 'medium',
        orderId: '',
        subject: '',
        message: '',
      });
      await fetchTickets();
      if (res?.data?.id) setSelectedId(res.data.id);
      onStatsChange?.();
    } catch (err) {
      onNotify(err.message || 'Could not create ticket', true);
    } finally {
      setCreating(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedId) return;
    setSending(true);
    try {
      await addTicketMessage(selectedId, {
        message: replyText.trim(),
        isInternal: isAgent && isInternalNote,
      });
      setReplyText('');
      setIsInternalNote(false);
      await fetchDetail(selectedId);
      await fetchTickets();
      onStatsChange?.();
    } catch (err) {
      onNotify(err.message || 'Could not send reply', true);
    } finally {
      setSending(false);
    }
  };

  const handleAgentPatch = async (patch) => {
    if (!selectedId) return;
    try {
      await updateTicket(selectedId, patch);
      onNotify('Ticket updated');
      await fetchDetail(selectedId);
      await fetchTickets();
      onStatsChange?.();
    } catch (err) {
      onNotify(err.message || 'Could not update ticket', true);
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>{isAgent ? 'Unified Helpdesk Ticket Queue' : 'My Support Tickets'}</h2>
          <p>
            {isAgent
              ? 'Manage Customer, Seller, and Delivery Partner queries in real time'
              : 'Track your open issues, reply to agents, and view resolution history'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchTickets}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
            <Plus size={15} /> Log Caller Ticket
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <input
          type="search"
          className="input"
          placeholder="Search ticket #, order #, user, subject..."
          value={filters.q}
          onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
          style={{ flex: '1 1 220px' }}
        />
        {isAgent && (
          <select
            className="select"
            value={filters.role}
            onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value }))}
          >
            <option value="all">All Roles</option>
            <option value="user">Customers</option>
            <option value="seller">Sellers</option>
            <option value="delivery_partner">Delivery Partners</option>
          </select>
        )}
        <select
          className="select"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="all">All Statuses</option>
          {TICKET_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <select
          className="select"
          value={filters.priority}
          onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}
        >
          <option value="all">All Priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
        <select
          className="select"
          value={filters.category}
          onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
        >
          <option value="all">All Categories</option>
          {TICKET_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      <div className="workspace-split">
        <div className="ticket-list">
          {loading ? (
            <div className="empty-box">Loading tickets...</div>
          ) : tickets.length === 0 ? (
            <div className="empty-box">
              No tickets match your filters.
              <div style={{ marginTop: 12 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                  Create First Ticket
                </button>
              </div>
            </div>
          ) : (
            tickets.map((t) => {
              const roleInfo = ROLE_META[t.requesterRole] || ROLE_META.user;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`ticket-item ${selectedId === t.id ? 'selected' : ''}`}
                  onClick={() => setSelectedId(t.id)}
                >
                  <div className="ticket-item-top">
                    <strong>{t.ticketNumber}</strong>
                    <span>{formatDateTime(t.createdAt)}</span>
                  </div>
                  <div className="ticket-item-title">{t.subject}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {t.userName} {t.orderNumber ? `· ${t.orderNumber}` : ''}
                  </div>
                  <div className="ticket-item-meta">
                    <span className={`badge ${roleInfo.badgeClass}`}>{roleInfo.label}</span>
                    <span className={`badge ${statusBadgeClass(t.status)}`}>{humanize(t.status)}</span>
                    <span className={`badge ${priorityBadgeClass(t.priority)}`}>{t.priority}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="ticket-detail">
          {!selectedId ? (
            <div className="empty-box">Select a ticket from the list to view conversation and actions.</div>
          ) : detailLoading || !detail ? (
            <div className="empty-box">Loading ticket details...</div>
          ) : (
            <>
              <div className="ticket-detail-head">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <strong>{detail.ticket.ticketNumber}</strong>
                      <span className={`badge ${(ROLE_META[detail.ticket.requesterRole] || ROLE_META.user).badgeClass}`}>
                        {(ROLE_META[detail.ticket.requesterRole] || ROLE_META.user).label}
                      </span>
                      <span className="badge badge-slate">{humanize(detail.ticket.category)}</span>
                      {detail.ticket.orderId && (
                        <span className="badge badge-blue">Order NR-{detail.ticket.orderId}</span>
                      )}
                    </div>
                    <h3 style={{ fontSize: 16 }}>{detail.ticket.subject}</h3>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      Reported by <strong>{detail.ticket.userName}</strong> ({detail.ticket.userEmail}) · {formatDateTime(detail.ticket.createdAt)}
                    </div>
                  </div>
                  {detail.order && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onQuickRefundReturn?.(detail.order, detail.ticket.id)}
                    >
                      <RotateCcw size={14} /> Initiate Refund / Return
                    </button>
                  )}
                </div>

                {isAgent && (
                  <div className="agent-controls">
                    <select
                      className="select"
                      value={detail.ticket.status}
                      onChange={(e) => handleAgentPatch({ status: e.target.value })}
                    >
                      {TICKET_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>Status: {s.label}</option>
                      ))}
                    </select>
                    <select
                      className="select"
                      value={detail.ticket.priority}
                      onChange={(e) => handleAgentPatch({ priority: e.target.value })}
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p.value} value={p.value}>Priority: {p.label}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleAgentPatch({ status: 'escalated', priority: 'urgent' })}
                    >
                      Escalate
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleAgentPatch({ status: 'resolved' })}
                    >
                      Mark Resolved
                    </button>
                  </div>
                )}

                {detail.order && (
                  <div className="info-box" style={{ background: '#fff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <strong>Linked Order {detail.order.orderNumber} · {formatINR(detail.order.total)}</strong>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <span className="badge badge-blue">{humanize(detail.order.status)}</span>
                        <span className={`badge ${detail.order.paymentStatus === 'paid' ? 'badge-emerald' : 'badge-amber'}`}>
                          Payment: {humanize(detail.order.paymentStatus)}
                        </span>
                      </div>
                    </div>
                    <div style={{ fontSize: 12, color: '#475569' }}>
                      Items: {(detail.order.items || []).map((i) => `${i.productName} ×${i.quantity}`).join(', ') || '—'}
                      {detail.order.delivery ? ` · Rider: ${detail.order.delivery.partnerName || 'Assigned'} (${humanize(detail.order.delivery.status)})` : ''}
                    </div>
                    {isAgent && detail.order.delivery && (
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                        <span className="otp-chip">
                          Pickup OTP: {detail.order.delivery.pickupOtp || '—'} {detail.order.delivery.pickupOtpVerifiedAt ? '✓' : ''}
                        </span>
                        <span className="otp-chip">
                          Delivery OTP: {detail.order.delivery.deliveryOtp || '—'} {detail.order.delivery.deliveryOtpVerifiedAt ? '✓' : ''}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="thread-box">
                {(detail.messages || []).length === 0 ? (
                  <div className="msg-bubble">
                    <div className="msg-head">
                      <strong>{detail.ticket.userName}</strong>
                      <span>{formatDateTime(detail.ticket.createdAt)}</span>
                    </div>
                    <div style={{ whiteSpace: 'pre-wrap' }}>{detail.ticket.message}</div>
                  </div>
                ) : (
                  detail.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`msg-bubble ${m.senderRole === 'admin' ? 'from-agent' : ''} ${m.isInternal ? 'is-internal' : ''}`}
                    >
                      <div className="msg-head">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <strong>{m.senderName}</strong>
                          <span className={`badge ${(ROLE_META[m.senderRole] || ROLE_META.user).badgeClass}`}>
                            {(ROLE_META[m.senderRole] || ROLE_META.user).label}
                          </span>
                          {Boolean(m.isInternal) && (
                            <span className="badge badge-amber"><Lock size={10} /> Internal Note</span>
                          )}
                        </span>
                        <span>{formatDateTime(m.createdAt)}</span>
                      </div>
                      <div style={{ whiteSpace: 'pre-wrap' }}>{m.message}</div>
                    </div>
                  ))
                )}
              </div>

              <form className="reply-composer" onSubmit={handleSendReply}>
                {isAgent && (
                  <div className="reply-toolbar">
                    <select
                      className="select"
                      defaultValue=""
                      onChange={(e) => {
                        const found = CANNED_RESPONSES.find((c) => c.title === e.target.value);
                        if (found) setReplyText(found.text);
                        e.target.value = '';
                      }}
                    >
                      <option value="">Insert Quick Canned Response...</option>
                      {CANNED_RESPONSES.map((c) => (
                        <option key={c.title} value={c.title}>{c.title}</option>
                      ))}
                    </select>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={isInternalNote}
                        onChange={(e) => setIsInternalNote(e.target.checked)}
                      />
                      Internal agent note (hidden from requester)
                    </label>
                  </div>
                )}
                <textarea
                  className="textarea"
                  placeholder={isInternalNote ? 'Write an internal note for helpdesk staff...' : 'Write your reply...'}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  required
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={sending}>
                    <Send size={14} /> {sending ? 'Sending...' : isInternalNote ? 'Save Internal Note' : 'Send Reply'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <h2>Log Caller Concern / Ticket</h2>
                <p>Record an incoming query from a Customer, Seller, or Delivery Partner</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCreate(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="card-body">
              <form className="form-stack" onSubmit={handleCreateTicket}>
                <div className="field-row">
                  <div className="field">
                    <label>Caller Type</label>
                    <select
                      className="select"
                      value={newTicket.requesterRole}
                      onChange={(e) => setNewTicket((s) => ({ ...s, requesterRole: e.target.value }))}
                    >
                      <option value="user">Customer</option>
                      <option value="seller">Seller / Store Owner</option>
                      <option value="delivery_partner">Delivery Partner</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Caller Email (optional)</label>
                    <input
                      type="email"
                      className="input"
                      placeholder="customer@email.com or store@norushh.com"
                      value={newTicket.requesterEmail}
                      onChange={(e) => setNewTicket((s) => ({ ...s, requesterEmail: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label>Priority</label>
                    <select
                      className="select"
                      value={newTicket.priority}
                      onChange={(e) => setNewTicket((s) => ({ ...s, priority: e.target.value }))}
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Issue Category</label>
                    <select
                      className="select"
                      value={newTicket.category}
                      onChange={(e) => setNewTicket((s) => ({ ...s, category: e.target.value }))}
                    >
                      {TICKET_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label>Related Order (optional)</label>
                    {recentOrders.length > 0 ? (
                      <select
                        className="select"
                        value={newTicket.orderId}
                        onChange={(e) => setNewTicket((s) => ({ ...s, orderId: e.target.value }))}
                      >
                        <option value="">None / General query</option>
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
                        value={newTicket.orderId}
                        onChange={(e) => setNewTicket((s) => ({ ...s, orderId: e.target.value }))}
                      />
                    )}
                </div>
                <div className="field">
                  <label>Subject</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Brief summary of the issue"
                    maxLength={150}
                    value={newTicket.subject}
                    onChange={(e) => setNewTicket((s) => ({ ...s, subject: e.target.value }))}
                    required
                  />
                </div>
                <div className="field">
                  <label>Describe the issue in detail</label>
                  <textarea
                    className="textarea"
                    placeholder="Include item names, payment ID, OTP issue, or store/delivery details..."
                    value={newTicket.message}
                    onChange={(e) => setNewTicket((s) => ({ ...s, message: e.target.value }))}
                    required
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={creating}>
                    {creating ? 'Submitting...' : 'Submit Ticket'}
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
