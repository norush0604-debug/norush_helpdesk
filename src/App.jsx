import React, { useEffect, useState, useCallback } from 'react';
import {
  Headphones,
  BookOpen,
  Ticket,
  RotateCcw,
  PackageSearch,
  UserCheck,
  LogOut,
  Menu,
  AlertTriangle,
  IndianRupee,
  Clock,
} from 'lucide-react';
import { getHelpdeskProfile, getHelpdeskStats, logoutUser } from './api/helpdeskApi';
import { ROLE_META, formatINR } from './data/helpdeskCatalog';
import AssociateLoginScreen from './components/AssociateLoginScreen';
import ForcePasswordChangeScreen from './components/ForcePasswordChangeScreen';
import HelpCenterView from './components/HelpCenterView';
import TicketWorkspace from './components/TicketWorkspace';
import RefundReturnDesk from './components/RefundReturnDesk';
import OrderActionDesk from './components/OrderActionDesk';
import SellerProfileRequestsDesk from './components/SellerProfileRequestsDesk';

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState('tickets');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [prefillOrder, setPrefillOrder] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, isError = false) => {
    setToast({ message, isError });
    window.clearTimeout(window.__hdToastTimer);
    window.__hdToastTimer = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const loadSession = useCallback(async () => {
    setBooting(true);
    try {
      const profileRes = await getHelpdeskProfile();
      const profile = profileRes?.data || null;
      setUser(profile);
      if (profile && !profile.requiresPasswordChange) {
        const statsRes = await getHelpdeskStats();
        setStats(statsRes?.data || null);
      }
    } catch {
      setUser(null);
      setStats(null);
    } finally {
      setBooting(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const refreshStats = useCallback(async () => {
    if (!user) return;
    try {
      const statsRes = await getHelpdeskStats();
      setStats(statsRes?.data || null);
    } catch {
      // ignore
    }
  }, [user]);

  const handleNavigate = (tab) => {
    setSidebarOpen(false);
    setActiveTab(tab);
  };

  const handleQuickRefundReturn = (order, ticketId = null) => {
    setPrefillOrder({ order, ticketId });
    setActiveTab('refunds');
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setStats(null);
    setActiveTab('tickets');
    notify('Signed out of NoRush Helpdesk');
  };

  if (booting) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#64748b' }}>
        Loading NoRush Helpdesk...
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AssociateLoginScreen
          onAuthenticated={async (profile) => {
            setUser(profile);
            if (profile && !profile.requiresPasswordChange) {
              try {
                const statsRes = await getHelpdeskStats();
                setStats(statsRes?.data || null);
              } catch {
                // ignore
              }
              setActiveTab('tickets');
              notify(`Welcome back, ${profile?.name || 'Associate'}`);
            } else {
              notify(
                profile?.passwordChangeReason === 'expired_14_days'
                  ? 'Your password expired after 14 days. Please set a new password.'
                  : 'First login detected. Please set your permanent password.'
              );
            }
          }}
        />
        {toast && (
          <div className={`toast ${toast.isError ? 'error' : ''}`} role="status">
            {toast.message}
          </div>
        )}
      </>
    );
  }

  if (user.requiresPasswordChange) {
    return (
      <>
        <ForcePasswordChangeScreen
          user={user}
          onLogout={handleLogout}
          onPasswordUpdated={async (policy, msg) => {
            const updatedUser = {
              ...user,
              ...(policy || {}),
              requiresPasswordChange: false,
            };
            setUser(updatedUser);
            try {
              const statsRes = await getHelpdeskStats();
              setStats(statsRes?.data || null);
            } catch {
              // ignore
            }
            setActiveTab('tickets');
            notify(msg || 'Password updated! Valid for the next 14 days.');
          }}
        />
        {toast && (
          <div className={`toast ${toast.isError ? 'error' : ''}`} role="status">
            {toast.message}
          </div>
        )}
      </>
    );
  }

  const roleMeta = ROLE_META[user.primaryRole] || ROLE_META.helpdesk;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Headphones size={20} /></div>
          <div className="brand-copy">
            <strong>NoRush Helpdesk</strong>
            <small>{user.associateCode || 'Associate Desk'}</small>
          </div>
        </div>

        <div className="nav-section-label">Support Queues</div>
        <button
          type="button"
          className={`nav-item ${activeTab === 'tickets' ? 'active' : ''}`}
          onClick={() => handleNavigate('tickets')}
        >
          <Ticket size={17} /> Ticket Queue
          {stats?.openTickets > 0 && <span className="nav-count">{stats.openTickets}</span>}
        </button>
        <button
          type="button"
          className={`nav-item ${activeTab === 'seller-requests' ? 'active' : ''}`}
          onClick={() => handleNavigate('seller-requests')}
        >
          <UserCheck size={17} /> Seller Profile Requests
          {stats?.pendingSellerProfileRequests > 0 && (
            <span className="nav-count">{stats.pendingSellerProfileRequests}</span>
          )}
        </button>

        <div className="nav-section-label">Resolution Desk</div>
        <button
          type="button"
          className={`nav-item ${activeTab === 'refunds' ? 'active' : ''}`}
          onClick={() => handleNavigate('refunds')}
        >
          <RotateCcw size={17} /> Refunds &amp; Returns
          {stats?.pendingRefundReturns > 0 && (
            <span className="nav-count">{stats.pendingRefundReturns}</span>
          )}
        </button>
        <button
          type="button"
          className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => handleNavigate('orders')}
        >
          <PackageSearch size={17} /> Order Action Desk
        </button>

        <div className="nav-section-label">Reference</div>
        <button
          type="button"
          className={`nav-item ${activeTab === 'help-center' ? 'active' : ''}`}
          onClick={() => handleNavigate('help-center')}
        >
          <BookOpen size={17} /> SOP &amp; Policy Guides
        </button>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{(user.name || 'A').charAt(0).toUpperCase()}</div>
            <div style={{ minWidth: 0 }}>
              <strong>{user.name}</strong>
              <small>{user.department || roleMeta?.label}</small>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout} style={{ width: '100%' }}>
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-secondary btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Toggle menu"
            >
              <Menu size={16} />
            </button>
            <span className="topbar-title">
              {activeTab === 'tickets' && 'Unified Ticket Queue (Users, Sellers & Delivery Partners)'}
              {activeTab === 'seller-requests' && 'Seller Profile Change Requests'}
              {activeTab === 'refunds' && 'Refunds, Returns & Replacements'}
              {activeTab === 'orders' && 'Order Lookup & Helpdesk Action Desk'}
              {activeTab === 'help-center' && 'Associate SOP & Policy Guides'}
            </span>
          </div>
          <div className="topbar-actions">
            {user.daysRemaining !== null && user.daysRemaining !== undefined && (
              <span className={`badge ${user.daysRemaining <= 3 ? 'badge-amber' : 'badge-slate'}`}>
                Password valid: {user.daysRemaining}d left
              </span>
            )}
            <span className={`badge ${roleMeta?.badgeClass || 'badge-emerald'}`}>
              {roleMeta?.label} · {user.email}
            </span>
          </div>
        </header>

        <main className="page-wrap">
          {stats && (
            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-card-top">
                  <span>Open Tickets</span>
                  <Clock size={16} color="#d97706" />
                </div>
                <strong>{stats.openTickets || 0}</strong>
                <small>
                  Users: {stats.byRole?.user || 0} · Sellers: {stats.byRole?.seller || 0} · Riders: {stats.byRole?.delivery_partner || 0}
                </small>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <span>Pending Seller Requests</span>
                  <UserCheck size={16} color="#7c3aed" />
                </div>
                <strong>{stats.pendingSellerProfileRequests || 0}</strong>
                <small>{stats.urgentOrEscalated || 0} urgent / escalated tickets</small>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <span>Pending Refunds / Returns</span>
                  <RotateCcw size={16} color="#4f46e5" />
                </div>
                <strong>{stats.pendingRefundReturns || 0}</strong>
                <small>{stats.totalReturns || 0} return/replacement requests</small>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <span>Total Refunded</span>
                  <IndianRupee size={16} color="#0f766e" />
                </div>
                <strong>{formatINR(stats.totalRefunded)}</strong>
                <small>Processed via Razorpay digital refunds</small>
              </div>
            </section>
          )}

          {activeTab === 'tickets' && (
            <TicketWorkspace
              user={user}
              onNotify={notify}
              onQuickRefundReturn={handleQuickRefundReturn}
              onStatsChange={refreshStats}
            />
          )}

          {activeTab === 'seller-requests' && (
            <SellerProfileRequestsDesk
              onNotify={notify}
              onStatsChange={refreshStats}
            />
          )}

          {activeTab === 'refunds' && (
            <RefundReturnDesk
              user={user}
              prefillOrder={prefillOrder}
              onClearPrefill={() => setPrefillOrder(null)}
              onNotify={notify}
              onStatsChange={refreshStats}
            />
          )}

          {activeTab === 'orders' && (
            <OrderActionDesk
              user={user}
              onNotify={notify}
              onQuickRefundReturn={handleQuickRefundReturn}
              onStatsChange={refreshStats}
            />
          )}

          {activeTab === 'help-center' && (
            <HelpCenterView
              user={user}
              onOpenLogin={() => {}}
              onNavigate={handleNavigate}
            />
          )}
        </main>
      </div>

      {toast && (
        <div className={`toast ${toast.isError ? 'error' : ''}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
