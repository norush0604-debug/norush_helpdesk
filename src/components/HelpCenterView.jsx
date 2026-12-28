import React, { useState } from 'react';
import {
  User,
  Store,
  Bike,
  LifeBuoy,
  RotateCcw,
  PackageSearch,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { HELP_CENTER_GUIDES } from '../data/helpdeskCatalog';

export default function HelpCenterView({ user, onOpenLogin, onNavigate }) {
  const [activeRole, setActiveRole] = useState(
    user?.primaryRole && HELP_CENTER_GUIDES[user.primaryRole] ? user.primaryRole : 'user'
  );
  const [search, setSearch] = useState('');

  const guides = (HELP_CENTER_GUIDES[activeRole] || []).filter(
    (g) =>
      !search.trim() ||
      g.q.toLowerCase().includes(search.toLowerCase()) ||
      g.a.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <section className="hero-banner">
        <div>
          <span className="badge badge-emerald" style={{ marginBottom: 10 }}>
            24/7 Unified Support Line
          </span>
          <h1>NoRush Helpdesk &amp; Resolution Center</h1>
          <p>
            One dedicated portal for Customers, Sellers, and Delivery Partners — resolve order issues,
            verify Pickup/Delivery OTPs, and initiate instant Razorpay refunds, returns, or replacements.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {user ? (
            <>
              <button type="button" className="btn btn-primary" onClick={() => onNavigate('tickets')}>
                <LifeBuoy size={16} /> Raise / View Tickets
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('refunds')}>
                <RotateCcw size={16} /> Refunds &amp; Returns
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('orders')}>
                <PackageSearch size={16} /> Lookup Order
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onOpenLogin}>
              Sign In to Manage Tickets &amp; Refunds
            </button>
          )}
        </div>
      </section>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <span>Digital-Only Payments</span>
            <CheckCircle2 size={16} color="#0f766e" />
          </div>
          <strong style={{ fontSize: 18 }}>Razorpay + QR</strong>
          <small>Delivery OTP unlocks automatically after digital payment verification.</small>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <span>Refund Turnaround</span>
            <RotateCcw size={16} color="#4f46e5" />
          </div>
          <strong style={{ fontSize: 18 }}>5–7 Days</strong>
          <small>Processed directly back to original UPI/Card via Razorpay Refund API.</small>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <span>Seller Handover</span>
            <Store size={16} color="#7c3aed" />
          </div>
          <strong style={{ fontSize: 18 }}>Pickup OTP</strong>
          <small>Seller enters rider&apos;s 6-digit Pickup OTP to confirm dispatch.</small>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <span>Escalation Line</span>
            <ShieldAlert size={16} color="#d97706" />
          </div>
          <strong style={{ fontSize: 18 }}>Live Agent Desk</strong>
          <small>Instant rider reassignment, order cancellation, and dispute resolution.</small>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Role-Specific Knowledge Base</h2>
            <p>Select your role to view tailored guides and policies</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="role-tabs">
              <button
                type="button"
                className={`role-tab ${activeRole === 'user' ? 'active' : ''}`}
                onClick={() => setActiveRole('user')}
              >
                <User size={14} /> Customers
              </button>
              <button
                type="button"
                className={`role-tab ${activeRole === 'seller' ? 'active' : ''}`}
                onClick={() => setActiveRole('seller')}
              >
                <Store size={14} /> Sellers
              </button>
              <button
                type="button"
                className={`role-tab ${activeRole === 'delivery_partner' ? 'active' : ''}`}
                onClick={() => setActiveRole('delivery_partner')}
              >
                <Bike size={14} /> Delivery Partners
              </button>
            </div>
            <input
              type="search"
              className="input"
              placeholder="Search help articles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ minWidth: 220 }}
            />
          </div>
        </div>
        <div className="card-body">
          {guides.length === 0 ? (
            <div className="empty-box">No matching help articles found. Raise a support ticket for direct assistance.</div>
          ) : (
            <div className="faq-grid">
              {guides.map((item, idx) => (
                <article key={idx} className="faq-card">
                  <h3>{item.q}</h3>
                  <p>{item.a}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
