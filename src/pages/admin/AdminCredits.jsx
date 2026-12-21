import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import { adminApi } from '../../services/api.js';
import {
  Coins,
  Search,
  Plus,
  Minus,
  Users,
  Sparkles,
  RefreshCw,
  Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminCredits = () => {
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState({
    totalUsers: 0,
    totalCreditsRemaining: 0,
    totalTrialsUsed: 0,
  });
  const [transactions, setTransactions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState(null);

  // Modal state for custom manual credit adjustment
  const [selectedUser, setSelectedUser] = useState(null);
  const [customAmount, setCustomAmount] = useState('5');
  const [customNote, setCustomNote] = useState('');

  const fetchUsersAndCredits = async (search = searchTerm) => {
    try {
      setLoading(true);
      const res = await adminApi.getTryOnUsers(search ? { search } : {});
      if (res?.success) {
        setUsers(res.users || []);
        setSummary(
          res.summary || {
            totalUsers: 0,
            totalCreditsRemaining: 0,
            totalTrialsUsed: 0,
          }
        );
        setTransactions(res.recentTransactions || []);
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to load user credits');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersAndCredits('');
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsersAndCredits(searchTerm);
  };

  const handleAdjustCredits = async (userId, amount, note = '') => {
    const parsed = Number(amount);
    if (!Number.isInteger(parsed) || parsed === 0) {
      toast.error('Please enter a valid whole number (non-zero)');
      return;
    }

    try {
      setUpdatingUserId(userId);
      const res = await adminApi.adjustUserCredits(userId, { amount: parsed, note });
      if (res?.success) {
        toast.success(res.message || 'Credits updated');
        setSelectedUser(null);
        setCustomAmount('5');
        setCustomNote('');
        await fetchUsersAndCredits(searchTerm);
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to update credits');
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <AdminLayout title="User Credits">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
          <div>
            <h1 className="font-serif text-2xl font-bold text-brandText flex items-center gap-2">
              <Coins className="w-5 h-5 text-gold" />
              User Try-On Credits
            </h1>
            <p className="text-xs text-brandText-muted">
              5 Free Joining Bonus per user • Manual credit control &amp; ₹5/credit test top-ups
            </p>
          </div>
          <button
            type="button"
            onClick={() => fetchUsersAndCredits(searchTerm)}
            className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-white border border-stone-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-stone-500 font-bold">
                Total Users
              </p>
              <p className="font-serif text-2xl font-bold text-brandText mt-0.5">
                {summary.totalUsers}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-[#2B0A13] via-[#42101E] to-[#1E060D] text-white shadow-md flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-gold font-bold">
                Active Credits Pool
              </p>
              <p className="font-serif text-2xl font-bold text-white mt-0.5">
                {summary.totalCreditsRemaining}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-gold/20 border border-gold/40 text-gold flex items-center justify-center">
              <Coins className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-stone-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-stone-500 font-bold">
                Total Trials Run
              </p>
              <p className="font-serif text-2xl font-bold text-brandText mt-0.5">
                {summary.totalTrialsUsed}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search user by name, email, or phone..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-gold bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-dark text-white text-xs font-bold transition"
          >
            Search
          </button>
        </form>

        {/* Users Table */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-500">
                  <th className="py-3 px-4 font-bold">User</th>
                  <th className="py-3 px-4 font-bold">Role</th>
                  <th className="py-3 px-4 font-bold">Credits Left</th>
                  <th className="py-3 px-4 font-bold">Trials Used</th>
                  <th className="py-3 px-4 font-bold text-right">Manual Credits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-stone-400">
                      Loading users...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-stone-400">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u._id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4">
                        <div className="font-bold text-brandText">{u.name}</div>
                        <div className="text-[11px] text-stone-500">{u.email}</div>
                        {u.phone && (
                          <div className="text-[10px] text-stone-400">{u.phone}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[10px] font-bold uppercase">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            u.tryOnCredits > 0
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {u.tryOnCredits} Credits
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-stone-600">
                        {u.tryOnUsed}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={updatingUserId === u._id}
                            onClick={() =>
                              handleAdjustCredits(u._id, 5, 'Admin quick bonus (+5)')
                            }
                            className="px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] transition disabled:opacity-50"
                          >
                            +5
                          </button>
                          <button
                            type="button"
                            disabled={updatingUserId === u._id}
                            onClick={() =>
                              handleAdjustCredits(u._id, 10, 'Admin quick bonus (+10)')
                            }
                            className="px-2.5 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[11px] transition disabled:opacity-50"
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedUser(u);
                              setCustomAmount('5');
                              setCustomNote('');
                            }}
                            className="px-2.5 py-1 rounded-md bg-primary hover:bg-primary-dark text-white font-bold text-[11px] transition"
                          >
                            Custom
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Credit Transactions */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-4 space-y-3">
          <h2 className="font-serif text-sm font-bold text-brandText flex items-center gap-2">
            <Clock className="w-4 h-4 text-gold" />
            Recent Credit Activity
          </h2>
          {transactions.length === 0 ? (
            <p className="text-xs text-stone-400">No credit transactions recorded yet.</p>
          ) : (
            <div className="divide-y divide-stone-100">
              {transactions.map((tx) => (
                <div
                  key={tx._id}
                  className="py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-brandText truncate">
                      {tx.user?.name || 'User'} ({tx.user?.email || '—'})
                    </p>
                    <p className="text-[11px] text-stone-500 truncate">
                      {tx.note || tx.type}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span
                      className={`font-bold ${
                        tx.creditsDelta >= 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {tx.creditsDelta >= 0 ? `+${tx.creditsDelta}` : tx.creditsDelta}
                    </span>
                    <p className="text-[10px] text-stone-400">
                      Bal: {tx.balanceAfter}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Custom Manual Credit Modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h3 className="font-serif text-lg font-bold text-brandText">
                Adjust Credits • {selectedUser.name}
              </h3>
              <p className="text-xs text-stone-500">
                Current Balance: <strong>{selectedUser.tryOnCredits} Credits</strong>
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Credits Amount (use negative e.g. -2 to deduct)
                </label>
                <input
                  type="number"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="e.g. Manual customer support bonus"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs focus:outline-none focus:border-gold"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="px-3.5 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-bold text-stone-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingUserId === selectedUser._id}
                onClick={() =>
                  handleAdjustCredits(selectedUser._id, customAmount, customNote)
                }
                className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-dark text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                {Number(customAmount) < 0 ? (
                  <Minus className="w-3.5 h-3.5" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>Apply Credits</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminCredits;
