import React, { useEffect, useState } from 'react';
import {
  adminDeleteListing,
  adminFetchAllListings,
  adminFetchReports,
  adminToggleVisibility,
} from './storageService';
import { Listing, ReportItem } from './types';

// .env.local-এ VITE_ADMIN_PASSWORD সেট করতে পারেন, নাহলে ডিফল্ট নিচের পাসওয়ার্ড কাজ করবে
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'sobuj2027';

export default function AdminApp() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [listings, setListings] = useState<Listing[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [activeTab, setActiveTab] = useState<'listings' | 'reports'>('listings');

  const loadAdminData = async () => {
    const [allListings, allReports] = await Promise.all([
      adminFetchAllListings(),
      adminFetchReports(),
    ]);
    setListings(allListings);
    setReports(allReports);
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadAdminData();
    }
  }, [isAuthenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setAuthError('');
    } else {
      setAuthError('ভুল পাসওয়ার্ড! আবার চেষ্টা করুন।');
    }
  };

  const handleToggle = async (id: string) => {
    await adminToggleVisibility(id);
    await loadAdminData();
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`"${title}" বিজ্ঞাপনটি স্থায়ীভাবে মুছে ফেলবেন?`)) return;
    await adminDeleteListing(id);
    await loadAdminData();
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4"
        >
          <h1 className="text-lg font-bold text-slate-900">সবুজ নিবাস — অ্যাডমিন লগইন</h1>
          <input
            type="password"
            required
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            placeholder="অ্যাডমিন পাসওয়ার্ড দিন"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          {authError && <p className="text-xs text-rose-600">{authError}</p>}
          <button
            type="submit"
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2 rounded-lg text-sm cursor-pointer"
          >
            প্রবেশ করুন
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="bg-slate-900 text-white px-4 py-3.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="font-bold text-lg">সবুজ নিবাস — অ্যাডমিন মডারেশন</h1>
            <p className="text-xs text-slate-400">ডিরেক্ট লাইভ পোস্ট কন্ট্রোল ও অভিযোগ তালিকা</p>
          </div>
          <a
            href="#"
            className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700"
          >
            কাস্টমার সাইট দেখুন
          </a>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('listings')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
              activeTab === 'listings' ? 'bg-emerald-700 text-white' : 'bg-white text-slate-700'
            }`}
          >
            সব বিজ্ঞাপন ({listings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
              activeTab === 'reports' ? 'bg-rose-600 text-white' : 'bg-white text-slate-700'
            }`}
          >
            অভিযোগসমূহ ({reports.length})
          </button>
        </div>

        {activeTab === 'listings' ? (
          <div className="space-y-3">
            {listings.length === 0 ? (
              <p className="bg-white p-8 rounded-xl text-center text-sm text-slate-500">
                কোনো বিজ্ঞাপন নেই।
              </p>
            ) : (
              listings.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    {item.images[0] ? (
                      <img
                        src={item.images[0]}
                        alt={item.title}
                        className="w-20 h-20 rounded-lg object-cover border shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-lg bg-slate-200 flex items-center justify-center text-[11px] text-slate-500 shrink-0">
                        ছবি নেই
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                            item.listing_type === 'sale'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {item.listing_type === 'sale' ? 'বিক্রয়' : 'ভাড়া'}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                            item.is_visible
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.is_visible ? 'লাইভ আছে' : 'গোপন করা'}
                        </span>
                      </div>
                      <h2 className="font-bold text-slate-900 mt-1">{item.title}</h2>
                      <p className="text-xs text-slate-600">
                        {item.upazila} • ৳{item.price.toLocaleString('bn-BD')} • ফোন: {item.phone}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleToggle(item.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-900 cursor-pointer"
                    >
                      {item.is_visible ? 'গোপন করুন' : 'আবার চালু করুন'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id, item.title)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                    >
                      ডিলিট
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {reports.length === 0 ? (
              <p className="bg-white p-8 rounded-xl text-center text-sm text-slate-500">
                কোনো অভিযোগ জমা পড়েনি।
              </p>
            ) : (
              reports.map((rep) => (
                <div key={rep.id} className="bg-white rounded-xl border border-slate-200 p-4">
                  {rep.listing_title && (
                    <p className="text-xs font-bold text-rose-700 mb-1">
                      বিজ্ঞাপন: {rep.listing_title}
                    </p>
                  )}
                  <p className="text-sm text-slate-800">{rep.reason}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    যোগাযোগ: {rep.contact_info || 'দেওয়া হয়নি'} •{' '}
                    {new Date(rep.created_at).toLocaleString('bn-BD')}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
