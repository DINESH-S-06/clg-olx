import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  X,
  Flag,
  Trash2,
  CheckCircle2,
  Users,
  ShoppingBag,
  AlertTriangle,
  RefreshCw,
  Lock,
  Loader2,
  Ban,
} from 'lucide-react';
import {
  fetchAdminDashboard,
  updateReportStatus,
  adminDeleteProduct,
  adminToggleUserVerify,
  loginUser,
} from '../api';

export default function AdminModal({
  isOpen,
  onClose,
  currentUser,
  onAdminAuthSuccess,
  onProductsChanged,
  onShowToast,
}) {
  const [activeTab, setActiveTab] = useState('reports');
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Admin login state when not signed in as admin
  const [email, setEmail] = useState('admin.demo@kongu.edu');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  const loadDashboard = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminDashboard();
      setStats(data.stats);
      setReports(data.reports || []);
      setProducts(data.products || []);
      setUsers(data.users || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Failed to load campus moderation data.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isOpen || !isAdmin) return;
    let active = true;
    fetchAdminDashboard()
      .then((data) => {
        if (!active) return;
        setStats(data.stats);
        setReports(data.reports || []);
        setProducts(data.products || []);
        setUsers(data.users || []);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            err.message ||
            'Failed to load campus moderation data.'
        );
      });
    return () => {
      active = false;
    };
  }, [isOpen, isAdmin]);

  if (!isOpen) return null;

  const handleAdminLogin = async (useDemo = false) => {
    setError('');
    setLoginLoading(true);
    try {
      const data = await loginUser({
        email: useDemo ? 'admin.demo@kongu.edu' : email.trim().toLowerCase(),
        password: useDemo ? 'password123' : password,
        role: 'admin',
      });
      localStorage.setItem('campus_token', data.token);
      localStorage.setItem('campus_user', JSON.stringify(data.user));
      if (onAdminAuthSuccess) onAdminAuthSuccess(data.user);
      if (onShowToast) onShowToast('Signed in as Campus Admin Moderator', 'success');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Admin authentication failed.'
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleDismissReport = async (reportId) => {
    try {
      await updateReportStatus(reportId, 'dismissed');
      if (onShowToast) onShowToast('Report dismissed', 'info');
      loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update report.');
    }
  };

  const handleRemoveProduct = async (productId) => {
    if (!window.confirm('Permanently remove this listing for violating campus rules?')) {
      return;
    }
    try {
      await adminDeleteProduct(productId);
      if (onShowToast) onShowToast('Listing removed by Campus Admin', 'success');
      loadDashboard();
      if (onProductsChanged) onProductsChanged();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete product.');
    }
  };

  const handleToggleVerify = async (userId) => {
    try {
      const res = await adminToggleUserVerify(userId);
      if (onShowToast) onShowToast(res.message || 'User status updated', 'success');
      loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update user status.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="relative w-full max-w-4xl bg-[#f4f6f8] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-4">
        {/* Header */}
        <div className="bg-[#002f34] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-[#23e5db]/40 flex items-center justify-center text-[#23e5db]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight">
                Campus Admin & Moderation Console
              </h2>
              <p className="text-[11px] text-teal-200/80 font-medium">
                Monitor @kongu.edu accounts, campus selling rules & flagged ads
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-teal-200 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
            title="Close Admin Console"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isAdmin ? (
          <div className="p-6 sm:p-8 max-w-md mx-auto space-y-5 bg-white m-6 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-[#002f34]">
                Moderator Sign-In Required
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Only authorized KEC Campus Administrators can access moderation tools.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAdminLogin(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Admin Email (@kongu.edu)
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium outline-none focus:border-[#002f34]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter moderator password"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium outline-none focus:border-[#002f34]"
                />
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-2.5 rounded-xl bg-[#002f34] hover:bg-[#00474f] text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {loginLoading ? 'Verifying...' : 'Sign In to Admin Console'}
              </button>
            </form>

            <div className="pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleAdminLogin(true)}
                disabled={loginLoading}
                className="w-full py-2.5 px-3 rounded-xl border border-dashed border-rose-300 bg-rose-50/70 hover:bg-rose-100 text-rose-800 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>1-Click Demo Admin Login (admin.demo@kongu.edu)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Stats Row */}
            {stats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">Verified Users</span>
                  <div className="text-2xl font-black text-[#002f34] mt-1">
                    {stats.verifiedUsers} <span className="text-xs font-bold text-slate-400">/ {stats.totalUsers}</span>
                  </div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">Active Listings</span>
                  <div className="text-2xl font-black text-emerald-700 mt-1">{stats.activeProducts}</div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">Sold Items</span>
                  <div className="text-2xl font-black text-slate-700 mt-1">{stats.soldProducts}</div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-rose-200/80 shadow-2xs">
                  <span className="text-[11px] font-bold text-rose-500 uppercase">Pending Reports</span>
                  <div className="text-2xl font-black text-rose-600 mt-1">{stats.pendingReports}</div>
                </div>
              </div>
            )}

            {/* Policy Banner */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="font-black text-[#002f34]">Active Campus Rules: </span>
                <span>@kongu.edu only • No commercial seller accounts • Automated prohibited-item filter active</span>
              </div>
              <button
                type="button"
                onClick={loadDashboard}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#002f34] cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'reports' ? 'bg-[#002f34] text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Reports ({reports.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('products')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'products' ? 'bg-[#002f34] text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>All Listings ({products.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('users')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'users' ? 'bg-[#002f34] text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Users ({users.length})</span>
              </button>
            </div>

            {loading ? (
              <div className="py-12 flex items-center justify-center text-slate-500 text-xs font-bold gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Loading moderation data...</span>
              </div>
            ) : activeTab === 'reports' ? (
              <div className="space-y-2.5">
                {reports.length === 0 ? (
                  <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500 font-semibold">
                    No reported listings right now. The campus marketplace is clean!
                  </div>
                ) : (
                  reports.map((rep) => (
                    <div
                      key={rep._id}
                      className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            rep.status === 'pending'
                              ? 'bg-rose-100 text-rose-700'
                              : rep.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}>
                            {rep.status}
                          </span>
                          <span className="text-xs font-black text-[#002f34] truncate">
                            {rep.product?.title || 'Deleted Product'}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-rose-700">Reason: {rep.reason}</p>
                        {rep.details && <p className="text-[11px] text-slate-500">{rep.details}</p>}
                        <p className="text-[11px] text-slate-400">
                          Reported by: {rep.reportedBy?.name || 'User'} ({rep.reportedBy?.email || 'N/A'})
                        </p>
                      </div>

                      {rep.status === 'pending' && (
                        <div className="flex items-center gap-2 shrink-0">
                          {rep.product?._id && (
                            <button
                              type="button"
                              onClick={() => handleRemoveProduct(rep.product._id)}
                              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove Ad</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDismissReport(rep._id)}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            ) : activeTab === 'products' ? (
              <div className="space-y-2.5">
                {products.map((prod) => (
                  <div
                    key={prod._id}
                    className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-[#002f34] truncate">{prod.title}</span>
                        {prod.isSold && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                            Sold
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        ₹{Number(prod.price || 0).toLocaleString('en-IN')} • {prod.category} • Seller: {prod.seller?.name} ({prod.seller?.email})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveProduct(prod._id)}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {users.map((u) => (
                  <div
                    key={u._id}
                    className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black text-[#002f34]">{u.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                          {u.role}
                        </span>
                        {u.isVerifiedStudent !== false ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[10px] font-bold border border-sky-200">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200">
                            <Ban className="w-3 h-3" /> Suspended
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {u.email} • {u.hostelBlock || 'KEC Campus'}
                      </p>
                    </div>
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleToggleVerify(u._id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer shrink-0 ${
                          u.isVerifiedStudent !== false
                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        {u.isVerifiedStudent !== false ? 'Suspend' : 'Restore'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
