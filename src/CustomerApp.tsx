import React, { useEffect, useMemo, useState } from 'react';
import { compressImageToTargetKB } from './imageCompress';
import {
  createListing,
  deleteListingByPin,
  fetchVisibleListings,
  submitReport,
} from './storageService';
import { Listing, ListingType, MUNSHIGANJ_UPAZILAS } from './types';

export default function CustomerApp() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  // ফিল্টার স্টেট
  const [selectedUpazila, setSelectedUpazila] = useState<string>('সব উপজেলা');
  const [selectedType, setSelectedType] = useState<'all' | ListingType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // নতুন বিজ্ঞাপন মোডাল
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [listingType, setListingType] = useState<ListingType>('rent');
  const [upazila, setUpazila] = useState<string>(MUNSHIGANJ_UPAZILAS[0]);
  const [locationDetail, setLocationDetail] = useState('');
  const [price, setPrice] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [pin, setPin] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [imageSizes, setImageSizes] = useState<number[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // বিস্তারিত দেখা ও পিন-ডিলিট মোডাল
  const [activeListing, setActiveListing] = useState<Listing | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [deletePinInput, setDeletePinInput] = useState('');
  const [deleteError, setDeleteError] = useState('');

  // অভিযোগ মোডাল
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportTargetListing, setReportTargetListing] = useState<Listing | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportContact, setReportContact] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const loadListings = async () => {
    setLoading(true);
    try {
      const data = await fetchVisibleListings();
      setListings(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadListings();
  }, []);

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      if (selectedUpazila !== 'সব উপজেলা' && item.upazila !== selectedUpazila) return false;
      if (selectedType !== 'all' && item.listing_type !== selectedType) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const haystack = `${item.title} ${item.upazila} ${item.location_detail} ${item.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [listings, selectedUpazila, selectedType, searchQuery]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3 - images.length);
    if (!files.length) return;

    setIsCompressing(true);
    try {
      const results = await Promise.all(
        files.map((file) => compressImageToTargetKB(file, { minKB: 100, maxKB: 200 }))
      );
      setImages((prev) => [...prev, ...results.map((r) => r.dataUrl)].slice(0, 3));
      setImageSizes((prev) => [...prev, ...results.map((r) => r.sizeKB)].slice(0, 3));
    } catch {
      alert('ছবি প্রসেস করতে সমস্যা হয়েছে। অন্য ছবি চেষ্টা করুন।');
    } finally {
      setIsCompressing(false);
      e.target.value = '';
    }
  };

  const removeSelectedImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
    setImageSizes((prev) => prev.filter((_, i) => i !== idx));
  };

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pin)) {
      alert('বিজ্ঞাপন ডিলিট করার জন্য ৪ সংখ্যার (যেমন: 1234) একটি পিন দিন।');
      return;
    }
    const numericPrice = Number(price);
    if (!title.trim() || !phone.trim() || Number.isNaN(numericPrice) || numericPrice < 0) {
      alert('শিরোনাম, মূল্য এবং মোবাইল নম্বর সঠিকভাবে পূরণ করুন।');
      return;
    }

    setIsSubmitting(true);
    try {
      await createListing({
        title,
        listing_type: listingType,
        upazila,
        location_detail: locationDetail,
        price: numericPrice,
        phone,
        description,
        images,
        pin,
      });

      setTitle('');
      setListingType('rent');
      setLocationDetail('');
      setPrice('');
      setPhone('');
      setDescription('');
      setPin('');
      setImages([]);
      setImageSizes([]);
      setIsPostModalOpen(false);

      await loadListings();
      alert('আপনার বিজ্ঞাপনটি সরাসরি লাইভ হয়ে গেছে!');
    } catch {
      alert('বিজ্ঞাপন প্রকাশ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePinDelete = async () => {
    if (!activeListing) return;
    setDeleteError('');

    if (!/^\d{4}$/.test(deletePinInput)) {
      setDeleteError('৪ সংখ্যার সঠিক পিন দিন।');
      return;
    }

    const ok = await deleteListingByPin(activeListing.id, deletePinInput);
    if (!ok) {
      setDeleteError('পিন মেলেনি! শুধু যিনি বিজ্ঞাপন দিয়েছেন তিনিই মুছতে পারবেন।');
      return;
    }

    setActiveListing(null);
    setDeletePinInput('');
    await loadListings();
    alert('আপনার বিজ্ঞাপনটি মুছে ফেলা হয়েছে।');
  };

  const openReportModal = (target: Listing | null = null) => {
    setReportTargetListing(target);
    setReportReason('');
    setReportContact('');
    setReportSubmitted(false);
    setIsReportModalOpen(true);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportReason.trim()) return;

    await submitReport({
      listing_id: reportTargetListing ? reportTargetListing.id : null,
      listing_title: reportTargetListing?.title,
      reason: reportReason,
      contact_info: reportContact,
    });
    setReportSubmitted(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* হেডার */}
      <header className="sticky top-0 z-20 bg-emerald-800 text-white shadow">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">সবুজ নিবাস</h1>
            <p className="text-xs text-emerald-100">মুন্সীগঞ্জ জেলার বাসা, দোকান, অফিস ও জমি ক্রয়-বিক্রয় ও ভাড়া</p>
          </div>
          <button
            type="button"
            onClick={() => setIsPostModalOpen(true)}
            className="bg-amber-400 hover:bg-amber-300 text-slate-900 font-semibold text-sm px-4 py-2 rounded-lg shadow transition cursor-pointer"
          >
            + ফ্রি বিজ্ঞাপন দিন
          </button>
        </div>
      </header>

      {/* সার্চ ও ফিল্টার বার */}
      <section className="max-w-5xl w-full mx-auto px-4 pt-5">
        <div className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="এলাকা, বাসা, দোকান বা জমি খুঁজুন..."
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-600"
          />

          <select
            value={selectedUpazila}
            onChange={(e) => setSelectedUpazila(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-emerald-600"
          >
            <option value="সব উপজেলা">সব উপজেলা (মুন্সীগঞ্জ)</option>
            {MUNSHIGANJ_UPAZILAS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          <div className="flex rounded-lg overflow-hidden border border-slate-300 text-sm font-medium">
            <button
              type="button"
              onClick={() => setSelectedType('all')}
              className={`flex-1 py-2 cursor-pointer ${
                selectedType === 'all' ? 'bg-emerald-700 text-white' : 'bg-white text-slate-700'
              }`}
            >
              সব
            </button>
            <button
              type="button"
              onClick={() => setSelectedType('rent')}
              className={`flex-1 py-2 cursor-pointer ${
                selectedType === 'rent' ? 'bg-emerald-700 text-white' : 'bg-white text-slate-700'
              }`}
            >
              ভাড়া
            </button>
            <button
              type="button"
              onClick={() => setSelectedType('sale')}
              className={`flex-1 py-2 cursor-pointer ${
                selectedType === 'sale' ? 'bg-emerald-700 text-white' : 'bg-white text-slate-700'
              }`}
            >
              বিক্রয়
            </button>
          </div>
        </div>
      </section>

      {/* বিজ্ঞাপন গ্রিড */}
      <main className="max-w-5xl w-full mx-auto px-4 py-6 flex-1">
        {loading ? (
          <p className="text-center text-sm text-slate-500 py-12">বিজ্ঞাপন লোড হচ্ছে...</p>
        ) : filteredListings.length === 0 ? (
          <div className="text-center bg-white rounded-xl border border-slate-200 py-14 px-4">
            <p className="text-slate-600 font-medium">এই মুহূর্তে কোনো বিজ্ঞাপন পাওয়া যায়নি।</p>
            <button
              type="button"
              onClick={() => setIsPostModalOpen(true)}
              className="mt-3 text-sm bg-emerald-700 text-white px-4 py-2 rounded-lg hover:bg-emerald-800 cursor-pointer"
            >
              প্রথম বিজ্ঞাপনটি পোস্ট করুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredListings.map((item) => (
              <article
                key={item.id}
                onClick={() => {
                  setActiveListing(item);
                  setActiveImageIndex(0);
                  setDeletePinInput('');
                  setDeleteError('');
                }}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition cursor-pointer flex flex-col"
              >
                {/* ছবির বক্স + বিক্রয়/ভাড়া ব্যাজ */}
                <div className="relative h-48 bg-slate-200">
                  {item.images && item.images.length > 0 ? (
                    <img
                      src={item.images[0]}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                      ছবি দেওয়া হয়নি
                    </div>
                  )}

                  <span
                    className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md text-xs font-bold shadow ${
                      item.listing_type === 'sale'
                        ? 'bg-rose-600 text-white'
                        : 'bg-emerald-700 text-white'
                    }`}
                  >
                    {item.listing_type === 'sale' ? 'বিক্রয়' : 'ভাড়া'}
                  </span>
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <h2 className="font-bold text-slate-900 text-base line-clamp-1">{item.title}</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {item.upazila}
                      {item.location_detail ? ` • ${item.location_detail}` : ''}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <span className="font-bold text-emerald-800 text-base">
                      ৳ {item.price.toLocaleString('bn-BD')}
                      {item.listing_type === 'rent' ? ' /মাস' : ''}
                    </span>
                    <span className="text-xs text-emerald-700 font-medium">বিস্তারিত →</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* ফুটার */}
      <footer className="bg-slate-900 text-slate-200 border-t border-slate-800 mt-10">
        <div className="max-w-5xl mx-auto px-4 py-7 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <p className="font-bold text-white text-base">সবুজ নিবাস — মুন্সীগঞ্জ</p>
            <p className="text-xs text-slate-400 mt-1">
              যেকোনো সহায়তা বা জিজ্ঞাসায় সরাসরি যোগাযোগ করুন:
            </p>
            <p className="text-xs text-emerald-400 mt-1">
              ইমেইল:{' '}
              <a href="mailto:sobujnibas@gmail.com" className="underline hover:text-emerald-300">
                sobujnibas@gmail.com
              </a>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href="mailto:sobujnibas@gmail.com"
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white border border-slate-700 transition"
            >
              ইমেইল করুন
            </a>

            <a
              href="https://wa.me/821024751143?s=p"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition"
            >
              WhatsApp যোগাযোগ
            </a>

            <button
              type="button"
              onClick={() => openReportModal(null)}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition cursor-pointer"
            >
              অভিযোগ জানান
            </button>
          </div>
        </div>
      </footer>

      {/* মোডাল ১: নতুন বিজ্ঞাপন দিন */}
      {isPostModalOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl my-8">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-lg text-slate-900">নতুন বিজ্ঞাপন দিন (সরাসরি লাইভ)</h3>
              <button
                type="button"
                onClick={() => setIsPostModalOpen(false)}
                className="text-slate-500 hover:text-slate-800 text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <form onSubmit={handlePostSubmit} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block font-medium mb-1">বিজ্ঞাপনের ধরন *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setListingType('rent')}
                    className={`py-2 rounded-lg border font-semibold cursor-pointer ${
                      listingType === 'rent'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    ভাড়া
                  </button>
                  <button
                    type="button"
                    onClick={() => setListingType('sale')}
                    className={`py-2 rounded-lg border font-semibold cursor-pointer ${
                      listingType === 'sale'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    বিক্রয়
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-medium mb-1">শিরোনাম *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="যেমন: সদর হাসপাতালের পাশে ২ রুমের ফ্ল্যাট ভাড়া"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">উপজেলা *</label>
                  <select
                    value={upazila}
                    onChange={(e) => setUpazila(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                  >
                    {MUNSHIGANJ_UPAZILAS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">নির্দিষ্ট এলাকা / রোড</label>
                  <input
                    type="text"
                    value={locationDetail}
                    onChange={(e) => setLocationDetail(e.target.value)}
                    placeholder="যেমন: মুক্তারপুর, রিকাবীবাজার"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">
                    {listingType === 'rent' ? 'মাসিক ভাড়া (টাকা) *' : 'বিক্রয় মূল্য (টাকা) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="যেমন: 8000"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">যোগাযোগের মোবাইল নম্বর *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium mb-1">বিস্তারিত বিবরণ</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="রুম সংখ্যা, তলা, গ্যাস-পানি বা জমির পরিমাণ লিখুন..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-medium mb-1">
                  ছবি যুক্ত করুন (সর্বোচ্চ ৩টি — অটো ১০০–২০০ KB হবে)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={images.length >= 3 || isCompressing}
                  onChange={handleImageUpload}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-800 file:font-semibold"
                />
                {isCompressing && (
                  <p className="text-xs text-emerald-700 mt-1">ছবি ১০০–২০০ KB-তে কমপ্রেস হচ্ছে...</p>
                )}
                {images.length > 0 && (
                  <div className="flex gap-2 mt-2">
                    {images.map((src, idx) => (
                      <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border">
                        <img src={src} alt="প্রিভিউ" className="w-full h-full object-cover" />
                        <span className="absolute bottom-0 inset-x-0 bg-black/65 text-white text-[10px] text-center">
                          {imageSizes[idx]} KB
                        </span>
                        <button
                          type="button"
                          onClick={() => removeSelectedImage(idx)}
                          className="absolute top-0.5 right-0.5 bg-rose-600 text-white rounded-full w-4 h-4 text-[10px] leading-none cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <label className="block font-semibold text-amber-900 mb-1">
                  গোপন ৪ সংখ্যার পিন সেট করুন *
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="যেমন: 4589"
                  className="w-36 border border-amber-300 rounded-lg px-3 py-1.5 bg-white tracking-widest font-bold"
                />
                <p className="text-[11px] text-amber-800 mt-1">
                  ভাড়া হয়ে গেলে বা বিক্রি হলে শুধু এই পিন দিয়ে আপনি নিজের বিজ্ঞাপনটি মুছতে পারবেন।
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPostModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isCompressing}
                  className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'পোস্ট হচ্ছে...' : 'সরাসরি প্রকাশ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* মোডাল ২: বিজ্ঞাপনের বিস্তারিত + পিন দিয়ে ডিলিট */}
      {activeListing && (
        <div className="fixed inset-0 z-30 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-xl my-8">
            <div className="relative h-60 bg-slate-200">
              {activeListing.images.length > 0 ? (
                <img
                  src={activeListing.images[activeImageIndex]}
                  alt={activeListing.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                  কোনো ছবি নেই
                </div>
              )}

              <span
                className={`absolute top-3 left-3 px-3 py-1 rounded-md text-xs font-bold shadow ${
                  activeListing.listing_type === 'sale'
                    ? 'bg-rose-600 text-white'
                    : 'bg-emerald-700 text-white'
                }`}
              >
                {activeListing.listing_type === 'sale' ? 'বিক্রয়' : 'ভাড়া'}
              </span>

              <button
                type="button"
                onClick={() => setActiveListing(null)}
                className="absolute top-3 right-3 bg-black/65 text-white w-8 h-8 rounded-full text-lg leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            {activeListing.images.length > 1 && (
              <div className="flex gap-2 px-5 pt-3">
                {activeListing.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImageIndex(i)}
                    className={`w-14 h-14 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      activeImageIndex === i ? 'border-emerald-700' : 'border-transparent'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="p-5 space-y-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{activeListing.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeListing.upazila}
                  {activeListing.location_detail ? ` • ${activeListing.location_detail}` : ''}
                </p>
              </div>

              <p className="text-xl font-bold text-emerald-800">
                ৳ {activeListing.price.toLocaleString('bn-BD')}
                {activeListing.listing_type === 'rent' ? ' /মাস' : ''}
              </p>

              {activeListing.description && (
                <p className="text-sm text-slate-700 whitespace-pre-line bg-slate-50 p-3 rounded-lg border border-slate-200">
                  {activeListing.description}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <a
                  href={`tel:${activeListing.phone}`}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold px-4 py-2 rounded-lg"
                >
                  কল করুন: {activeListing.phone}
                </a>

                <button
                  type="button"
                  onClick={() => {
                    const target = activeListing;
                    setActiveListing(null);
                    openReportModal(target);
                  }}
                  className="text-xs text-rose-600 hover:underline font-medium cursor-pointer"
                >
                  এই বিজ্ঞাপনে অভিযোগ জানান
                </button>
              </div>

              <div className="border-t border-slate-200 pt-3 mt-3">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">
                  এটি আপনার বিজ্ঞাপন? পিন দিয়ে মুছে ফেলুন:
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={deletePinInput}
                    onChange={(e) => setDeletePinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="৪ সংখ্যার পিন"
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm w-36 tracking-widest"
                  />
                  <button
                    type="button"
                    onClick={handlePinDelete}
                    className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg cursor-pointer"
                  >
                    বিজ্ঞাপন মুছুন
                  </button>
                </div>
                {deleteError && <p className="text-xs text-rose-600 mt-1">{deleteError}</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* মোডাল ৩: অভিযোগ জানান */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-slate-900">অভিযোগ জানান</h3>
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="text-slate-500 hover:text-slate-800 text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            {reportSubmitted ? (
              <div className="py-6 text-center space-y-3">
                <p className="text-emerald-700 font-semibold text-sm">
                  আপনার অভিযোগটি জমা হয়েছে। আমরা দ্রুত যাচাই করে ব্যবস্থা নেব।
                </p>
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(false)}
                  className="bg-emerald-700 text-white text-sm px-4 py-2 rounded-lg cursor-pointer"
                >
                  বন্ধ করুন
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="mt-4 space-y-3 text-sm">
                {reportTargetListing && (
                  <p className="text-xs bg-rose-50 text-rose-800 p-2 rounded-lg border border-rose-200">
                    বিজ্ঞাপন: <strong>{reportTargetListing.title}</strong>
                  </p>
                )}

                <div>
                  <label className="block font-medium mb-1">অভিযোগের বিস্তারিত লিখুন *</label>
                  <textarea
                    required
                    rows={3}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="ভুয়া তথ্য, আপত্তিকর ছবি বা প্রতারণার বিষয়টি লিখুন..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">আপনার মোবাইল বা ইমেইল (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={reportContact}
                    onChange={(e) => setReportContact(e.target.value)}
                    placeholder="যোগাযোগের জন্য (যদি চান)"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
                  >
                    অভিযোগ পাঠান
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
