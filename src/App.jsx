import React, { useEffect, useState, useCallback } from 'react';
import {
  Headphones,
  BookOpen,
  Ticket,
  RotateCcw,
  PackageSearch,
  LogIn,
  LogOut,
  Menu,
  AlertTriangle,
  CheckCircle2,
  IndianRupee,
  Clock,
} from 'lucide-react';
import { getHelpdeskProfile, getHelpdeskStats, logoutUser } from './api/helpdeskApi';
import { ROLE_META, formatINR } from './data/helpdeskCatalog';
import HelpCenterView from './components/HelpCenterView';
import TicketWorkspace from './components/TicketWorkspace';
import RefundReturnDesk from './components/RefundReturnDesk';
import OrderActionDesk from './components/OrderActionDesk';
import LoginModal from './components/LoginModal';

export default function App() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState('help-center');
  const [showLogin, setShowLogin] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [prefillOrder, setPrefillOrder] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, isError = false) => {
    setToast({ message, isError });
    window.clearTimeout(window.__hdToastTimer);
    window.__hdToastTimer = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const loadSession = useCallback(async () => {
    try {
      const profileRes = await getHelpdeskProfile();
      const profile = profileRes?.data || null;
      setUser(profile);
      if (profile) {
        const statsRes = await getHelpdeskStats();
        setStats(statsRes?.data || null);
      }
    } catch {
      setUser(null);
      setStats(null);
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
    if (tab !== 'help-center' && !user) {
      setShowLogin(true);
      notify('Please sign in to access tickets, orders, and refunds.');
      return;
    }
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
    setActiveTab('help-center');
    notify('Signed out of NoRush Helpdesk');
  };

  const roleMeta = user ? (ROLE_META[user.primaryRole] || ROLE_META.user) : null;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Headphones size={20} /></div>
          <div className="brand-copy">
            <strong>NoRush Helpdesk</strong>
            <small>{user?.isAgent ? 'Agent Resolution Desk' : 'Support & Returns'}</small>
          </div>
        </div>

        <div className="nav-section-label">Support Portal</div>
        <button
          type="button"
          className={`nav-item ${activeTab === 'help-center' ? 'active' : ''}`}
          onClick={() => handleNavigate('help-center')}
        >
          <BookOpen size={17} /> Help Center &amp; Guides
        </button>
        <button
          type="button"
          className={`nav-item ${activeTab === 'tickets' ? 'active' : ''}`}
          onClick={() => handleNavigate('tickets')}
        >
          <Ticket size={17} /> {user?.isAgent ? 'Ticket Queue' : 'My Tickets'}
          {stats?.openTickets > 0 && <span className="nav-count">{stats.openTickets}</span>}
        </button>

        <div className="nav-section-label">Resolution Line</div>
        <button
          type="button"
          className={`nav-item ${activeTab === 'refunds' ? 'active' : ''}`}
          onClick={() => handleNavigate('refunds')}
        >
          <RotateCcw size={17} /> Refunds &amp; Returns
          {(stats?.pendingRefundReturns || stats?.activeRefundReturns) > 0 && (
            <span className="nav-count">{stats.pendingRefundReturns || stats.activeRefundReturns}</span>
          )}
        </button>
        <button
          type="button"
          className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => handleNavigate('orders')}
        >
          <PackageSearch size={17} /> Order Action Desk
        </button>

        <div className="sidebar-footer">
          {user ? (
            <>
              <div className="user-pill">
                <div className="user-avatar">{(user.name || 'U').charAt(0).toUpperCase()}</div>
                <div style={{ minWidth: 0 }}>
                  <strong>{user.name}</strong>
                  <small>{roleMeta?.label}</small>
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout} style={{ width: '100%' }}>
                <LogOut size={14} /> Sign Out
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowLogin(true)} style={{ width: '100%' }}>
              <LogIn size={14} /> Sign In
            </button>
          )}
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
              {activeTab === 'help-center' && 'Help Center & Knowledge Base'}
              {activeTab === 'tickets' && (user?.isAgent ? 'Helpdesk Ticket Queue' : 'My Support Tickets')}
              {activeTab === 'refunds' && 'Refunds, Returns & Replacements'}
              {activeTab === 'orders' && 'Order Lookup & Action Desk'}
            </span>
          </div>
          <div className="topbar-actions">
            {user ? (
              <span className={`badge ${roleMeta?.badgeClass || 'badge-slate'}`}>
                {roleMeta?.label} · {user.email}
              </span>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowLogin(true)}>
                <LogIn size={14} /> Sign In
              </button>
            )}
          </div>
        </header>

        <main className="page-wrap">
          {user && stats && (
            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-card-top">
                  <span>Open Tickets</span>
                  <Clock size={16} color="#d97706" />
                </div>
                <strong>{stats.openTickets || 0}</strong>
                <small>
                  {stats.isAgent
                    ? `Users: ${stats.byRole?.user || 0} · Sellers: ${stats.byRole?.seller || 0} · Riders: ${stats.byRole?.delivery_partner || 0}`
                    : `${stats.totalTickets || 0} total tickets submitted`}
                </small>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <span>{stats.isAgent ? 'Urgent / Escalated' : 'Resolved Tickets'}</span>
                  {stats.isAgent ? <AlertTriangle size={16} color="#dc2626" /> : <CheckCircle2 size={16} color="#0f766e" />}
                </div>
                <strong>{stats.isAgent ? (stats.urgentOrEscalated || 0) : (stats.resolvedTickets || 0)}</strong>
                <small>{stats.isAgent ? `${stats.inProgressTickets || 0} currently in progress` : 'Completed support cases'}</small>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <span>{stats.isAgent ? 'Pending Refunds / Returns' : 'Active Refund / Returns'}</span>
                  <RotateCcw size={16} color="#4f46e5" />
                </div>
                <strong>{stats.isAgent ? (stats.pendingRefundReturns || 0) : (stats.activeRefundReturns || 0)}</strong>
                <small>{stats.isAgent ? `${stats.totalReturns || 0} total return/replacement requests` : 'In progress'}</small>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <span>Total Refunded</span>
                  <IndianRupee size={16} color="#0f766e" />
                </div>
                <strong>{formatINR(stats.isAgent ? stats.totalRefunded : stats.refundedAmount)}</strong>
                <small>Processed via Razorpay digital refunds</small>
              </div>
            </section>
          )}

          {activeTab === 'help-center' && (
            <HelpCenterView
              user={user}
              onOpenLogin={() => setShowLogin(true)}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'tickets' && user && (
            <TicketWorkspace
              user={user}
              onNotify={notify}
              onQuickRefundReturn={handleQuickRefundReturn}
              onStatsChange={refreshStats}
            />
          )}

          {activeTab === 'refunds' && user && (
            <RefundReturnDesk
              user={user}
              prefillOrder={prefillOrder}
              onClearPrefill={() => setPrefillOrder(null)}
              onNotify={notify}
              onStatsChange={refreshStats}
            />
          )}

          {activeTab === 'orders' && user && (
            <OrderActionDesk
              user={user}
              onNotify={notify}
              onQuickRefundReturn={handleQuickRefundReturn}
              onStatsChange={refreshStats}
            />
          )}
        </main>
      </div>

      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onSuccess={async () => {
            setShowLogin(false);
            await loadSession();
            setActiveTab('tickets');
            notify('Signed in to NoRush Helpdesk');
          }}
        />
      )}

      {toast && (
        <div className={`toast ${toast.isError ? 'error' : ''}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
