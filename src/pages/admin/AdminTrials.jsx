import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import { adminApi } from '../../services/api.js';
import {
  Shirt,
  Users,
  Clock,
  Coins,
  Search,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminTrials = () => {
  const [trials, setTrials] = useState([]);
  const [summary, setSummary] = useState({
    totalTrials: 0,
    uniqueUsers: 0,
    trialsToday: 0,
    totalCreditsUsed: 0,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchTrials = async (search = searchTerm) => {
    try {
      setLoading(true);
      const res = await adminApi.getTryOnTrials(search ? { search } : {});
      if (res?.success) {
        setTrials(res.trials || []);
        setSummary(
          res.summary || {
            totalTrials: 0,
            uniqueUsers: 0,
            trialsToday: 0,
            totalCreditsUsed: 0,
          }
        );
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to load virtual trial logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrials('');
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchTrials(searchTerm);
  };

  return (
    <AdminLayout title="Trials">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
          <div>
            <h1 className="font-serif text-2xl font-bold text-brandText">
              Virtual Try-On Trials
            </h1>
            <p className="text-xs text-brandText-muted">
              Live database history of customer AI fitting room sessions
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Data
            </span>
            <button
              type="button"
              onClick={() => fetchTrials(searchTerm)}
              className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Real KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-white border border-stone-200 shadow-sm">
            <div className="flex items-center justify-between text-stone-500 text-xs font-bold uppercase mb-1">
              <span>Total Trials</span>
              <Shirt className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="font-serif text-2xl font-bold text-brandText">
              {summary.totalTrials}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200 shadow-sm">
            <div className="flex items-center justify-between text-stone-500 text-xs font-bold uppercase mb-1">
              <span>Unique Users</span>
              <Users className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="font-serif text-2xl font-bold text-brandText">
              {summary.uniqueUsers}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200 shadow-sm">
            <div className="flex items-center justify-between text-stone-500 text-xs font-bold uppercase mb-1">
              <span>Trials Today</span>
              <Clock className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <div className="font-serif text-2xl font-bold text-brandText">
              {summary.trialsToday}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200 shadow-sm">
            <div className="flex items-center justify-between text-stone-500 text-xs font-bold uppercase mb-1">
              <span>Credits Used</span>
              <Coins className="w-3.5 h-3.5 text-gold" />
            </div>
            <div className="font-serif text-2xl font-bold text-brandText">
              {summary.totalCreditsUsed}
            </div>
          </div>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by saree name, customer name, email, or task ID..."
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

        {/* Trials Table */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-500">
                  <th className="py-3 px-4 font-bold">Saree / Outfit</th>
                  <th className="py-3 px-4 font-bold">Customer</th>
                  <th className="py-3 px-4 font-bold">Task ID</th>
                  <th className="py-3 px-4 font-bold">Credits</th>
                  <th className="py-3 px-4 font-bold">Bal. After</th>
                  <th className="py-3 px-4 font-bold text-right">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-stone-400">
                      Loading live trial sessions...
                    </td>
                  </tr>
                ) : trials.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-stone-400">
                      No virtual try-on trials recorded yet.
                    </td>
                  </tr>
                ) : (
                  trials.map((t) => (
                    <tr key={t._id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4 font-bold text-brandText">
                        {t.sareeName}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-stone-800">{t.customerName}</div>
                        <div className="text-[11px] text-stone-500">{t.customerEmail || t.customerPhone || '—'}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-stone-600">
                        {t.taskId || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                          -{t.creditsDeducted}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-stone-700">
                        {t.balanceAfter} left
                      </td>
                      <td className="py-3 px-4 text-right text-stone-500 whitespace-nowrap">
                        {t.createdAt
                          ? new Date(t.createdAt).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminTrials;
