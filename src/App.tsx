import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Phone,
  MessageCircle,
  PlusCircle,
  Trash2,
  EyeOff,
  Eye,
  Upload,
  Search,
  Home,
  Store,
  Building2,
  LandPlot,
  X,
} from 'lucide-react';

type ListingType = 'Rent' | 'Sale';
type Category = 'Shop' | 'Office' | 'House' | 'Land';

const MUNSHIGANJ_UPAZILAS = [
  'মুন্সীগঞ্জ সদর',
  'টঙ্গীবাড়ী',
  'লৌহজং',
  'সিরাজদিখান',
  'গজারিয়া',
  'শ্রীনগর',
] as const;

type Upazila = (typeof MUNSHIGANJ_UPAZILAS)[number];

interface Listing {
  id: string;
  title: string;
  listingType: ListingType;
  category: Category;
  upazila: Upazila;
  priceText: string;
  areaText: string;
  phone: string;
  whatsapp: string;
  mapsUrl: string;
  description: string;
  images: string[];
  pin: string;
  isHidden: boolean;
  createdAt: string;
}

const INITIAL_LISTINGS: Listing[] = [
  {
    id: '1',
    title: 'মুন্সীগঞ্জ সদর মেইন রোডে দোকান',
    listingType: 'Rent',
    category: 'Shop',
    upazila: 'মুন্সীগঞ্জ সদর',
    priceText: '১৮,০০০ টাকা/মাস',
    areaText: 'মেইন রোড, সদর',
    phone: '01700000000',
    whatsapp: '8801700000000',
    mapsUrl: 'https://maps.google.com/?q=Munshiganj+Sadar',
    description: 'মেইন রোড লাগোয়া, ফার্মেসি বা গার্মেন্টস শপের জন্য উপযোগী।',
    images: [],
    pin: '1234',
    isHidden: false,
    createdAt: 'আজ',
  },
  {
    id: '2',
    title: 'শ্রীনগর বাজারে ২ বেডরুম ফ্ল্যাট',
    listingType: 'Rent',
    category: 'House',
    upazila: 'শ্রীনগর',
    priceText: '১২,৫০০ টাকা/মাস',
    areaText: 'শ্রীনগর বাজার',
    phone: '01800000000',
    whatsapp: '8801800000000',
    mapsUrl: 'https://maps.google.com/?q=Sreenagar+Munshiganj',
    description: 'পরিবারের জন্য নিরিবিলি পরিবেশ, পানি ও বিদ্যুৎ সুবিধা আছে।',
    images: [],
    pin: '1234',
    isHidden: false,
    createdAt: 'গতকাল',
  },
  {
    id: '3',
    title: 'টঙ্গীবাড়ী এলাকায় আবাসিক জমি',
    listingType: 'Sale',
    category: 'Land',
    upazila: 'টঙ্গীবাড়ী',
    priceText: '৪,৫০,০০০ টাকা/শতাংশ',
    areaText: 'টঙ্গীবাড়ী',
    phone: '01900000000',
    whatsapp: '8801900000000',
    mapsUrl: 'https://maps.google.com/?q=Tongibari+Munshiganj',
    description: 'কাগজপত্র আপডেট, পাকা রাস্তার কাছাকাছি।',
    images: [],
    pin: '1234',
    isHidden: false,
    createdAt: '২ দিন আগে',
  },
];

export default function App() {
  const [listings, setListings] = useState<Listing[]>(INITIAL_LISTINGS);
  const [selectedType, setSelectedType] = useState<'All' | ListingType>('All');
  const [selectedCategory, setSelectedCategory] = useState<'All' | Category>('All');
  const [selectedUpazila, setSelectedUpazila] = useState<'All' | Upazila>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Add form state
  const [title, setTitle] = useState('');
  const [listingType, setListingType] = useState<ListingType>('Rent');
  const [category, setCategory] = useState<Category>('Shop');
  const [upazila, setUpazila] = useState<Upazila>('মুন্সীগঞ্জ সদর');
  const [priceText, setPriceText] = useState('');
  const [areaText, setAreaText] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [description, setDescription] = useState('');
  const [pin, setPin] = useState('');
  const [images, setImages] = useState<string[]>([]);

  // PIN manage state
  const [manageTarget, setManageTarget] = useState<{ id: string; action: 'toggle' | 'delete' } | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      const matchType = selectedType === 'All' || item.listingType === selectedType;
      const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchUpazila = selectedUpazila === 'All' || item.upazila === selectedUpazila;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.upazila.toLowerCase().includes(q) ||
        item.areaText.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchType && matchCat && matchUpazila && matchSearch;
    });
  }, [listings, selectedType, selectedCategory, selectedUpazila, searchQuery]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3 - images.length);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [...prev, reader.result as string].slice(0, 3));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleUseGPS = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setMapsUrl(`https://maps.google.com/?q=${latitude},${longitude}`);
      },
      () => {}
    );
  };

  const handleCreateListing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !phone.trim() || pin.trim().length < 4) return;

    const cleanWa = (whatsapp || phone).replace(/\D/g, '');
    const waFormatted = cleanWa.startsWith('88') ? cleanWa : `88${cleanWa}`;

    const newItem: Listing = {
      id: String(Date.now()),
      title: title.trim(),
      listingType,
      category,
      upazila,
      priceText: priceText.trim() || 'আলোচনা সাপেক্ষে',
      areaText: areaText.trim() || upazila,
      phone: phone.trim(),
      whatsapp: waFormatted,
      mapsUrl:
        mapsUrl.trim() ||
        `https://maps.google.com/?q=${encodeURIComponent(`${areaText || upazila}, Munshiganj`)}`,
      description: description.trim(),
      images,
      pin: pin.trim(),
      isHidden: false,
      createdAt: 'এইমাত্র',
    };

    setListings((prev) => [newItem, ...prev]);
    setTitle('');
    setListingType('Rent');
    setCategory('Shop');
    setUpazila('মুন্সীগঞ্জ সদর');
    setPriceText('');
    setAreaText('');
    setPhone('');
    setWhatsapp('');
    setMapsUrl('');
    setDescription('');
    setPin('');
    setImages([]);
    setShowAddModal(false);
  };

  const handlePinConfirm = () => {
    if (!manageTarget) return;
    const item = listings.find((x) => x.id === manageTarget.id);
    if (!item) return;

    if (pinInput.trim() !== item.pin) {
      setPinError('ভুল পিন (নমুনা বিজ্ঞাপনের পিন: 1234)');
      return;
    }

    if (manageTarget.action === 'delete') {
      setListings((prev) => prev.filter((x) => x.id !== item.id));
    } else {
      setListings((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, isHidden: !x.isHidden } : x))
      );
    }
    setManageTarget(null);
    setPinInput('');
    setPinError('');
  };

  const categoryLabel = (cat: Category) => {
    if (cat === 'Shop') return 'দোকান';
    if (cat === 'Office') return 'অফিস';
    if (cat === 'House') return 'বাসা';
    return 'জমি';
  };

  const categoryIcon = (cat: Category) => {
    if (cat === 'Shop') return <Store className="w-4 h-4" />;
    if (cat === 'Office') return <Building2 className="w-4 h-4" />;
    if (cat === 'House') return <Home className="w-4 h-4" />;
    return <LandPlot className="w-4 h-4" />;
  };

  return (
    <div className="min-h-screen bg-emerald-50/50 text-slate-900">
      <header className="sticky top-0 z-20 bg-emerald-700 text-white shadow">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold tracking-tight">সবুজ নিবাস · Sobuj Nibash</h1>
            <p className="text-xs text-emerald-100">মুন্সীগঞ্জের ৬ উপজেলার দোকান, অফিস, বাসা ও জমির ভাড়া/বিক্রয়</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 bg-white text-emerald-800 font-semibold px-3 py-2 rounded-lg text-sm shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            বিজ্ঞাপন দিন
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-5 space-y-4">
        <div className="bg-white p-3 rounded-xl border border-emerald-100 shadow-sm space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="এলাকা, বাজার বা শিরোনাম খুঁজুন..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <select
              value={selectedUpazila}
              onChange={(e) => setSelectedUpazila(e.target.value as 'All' | Upazila)}
              className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="All">সব উপজেলা (মুন্সীগঞ্জ)</option>
              {MUNSHIGANJ_UPAZILAS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['All', 'Rent', 'Sale'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setSelectedType(t)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                  selectedType === t
                    ? 'bg-emerald-900 text-white border-emerald-900'
                    : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                }`}
              >
                {t === 'All' ? 'ভাড়া ও বিক্রয় (সব)' : t === 'Rent' ? 'ভাড়া' : 'বিক্রয়'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {(['All', 'Shop', 'Office', 'House', 'Land'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                  selectedCategory === cat
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {cat === 'All' ? 'সব ক্যাটাগরি' : categoryLabel(cat)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredListings.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
            >
              {item.images[0] ? (
                <img src={item.images[0]} alt={item.title} className="h-44 w-full object-cover" />
              ) : (
                <div className="h-32 bg-emerald-100/70 flex items-center justify-center text-emerald-800 text-sm font-medium">
                  ছবি যুক্ত করা হয়নি
                </div>
              )}

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-500 gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-md font-semibold ${
                          item.listingType === 'Sale'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-sky-100 text-sky-900'
                        }`}
                      >
                        {item.listingType === 'Sale' ? 'বিক্রয়' : 'ভাড়া'}
                      </span>
                      <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md font-medium">
                        {categoryIcon(item.category)}
                        {categoryLabel(item.category)}
                      </span>
                    </div>
                    <span>{item.createdAt}</span>
                  </div>

                  <h2 className="font-bold text-base text-slate-900">{item.title}</h2>
                  <p className="text-emerald-700 font-semibold text-sm">{item.priceText}</p>
                  <p className="text-xs text-slate-600 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                    {item.upazila} · {item.areaText}
                  </p>

                  {item.isHidden ? (
                    <p className="text-xs bg-amber-50 text-amber-800 px-2.5 py-1.5 rounded-md">
                      এই বিজ্ঞাপনটি সাময়িকভাবে গোপন করা আছে।
                    </p>
                  ) : (
                    <p className="text-sm text-slate-700">{item.description}</p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2">
                  {!item.isHidden && (
                    <div className="grid grid-cols-3 gap-2 text-xs font-medium">
                      <a
                        href={`tel:${item.phone}`}
                        className="flex items-center justify-center gap-1 py-2 rounded-lg bg-slate-100 text-slate-800"
                      >
                        <Phone className="w-3.5 h-3.5" /> কল
                      </a>
                      <a
                        href={`https://wa.me/${item.whatsapp}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-1 py-2 rounded-lg bg-emerald-600 text-white"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                      <a
                        href={item.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-1 py-2 rounded-lg bg-sky-600 text-white"
                      >
                        <MapPin className="w-3.5 h-3.5" /> ম্যাপ
                      </a>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 text-xs">
                    <button
                      onClick={() => {
                        setManageTarget({ id: item.id, action: 'toggle' });
                        setPinInput('');
                        setPinError('');
                      }}
                      className="inline-flex items-center gap-1 text-slate-600 px-2 py-1 rounded hover:bg-slate-100"
                    >
                      {item.isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {item.isHidden ? 'চালু করুন' : 'গোপন করুন'}
                    </button>
                    <button
                      onClick={() => {
                        setManageTarget({ id: item.id, action: 'delete' });
                        setPinInput('');
                        setPinError('');
                      }}
                      className="inline-flex items-center gap-1 text-rose-600 px-2 py-1 rounded hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> মুছুন
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>

      {showAddModal && (
        <div className="fixed inset-0 z-30 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateListing}
            className="bg-white w-full max-w-lg rounded-2xl p-5 space-y-3 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg">নতুন বিজ্ঞাপন দিন</h2>
              <button type="button" onClick={() => setShowAddModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="শিরোনাম (যেমন: সদর বাজারে দোকান ভাড়া বা জমি বিক্রয়)"
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />

            <div className="grid grid-cols-3 gap-2">
              <select
                value={listingType}
                onChange={(e) => setListingType(e.target.value as ListingType)}
                className="border rounded-lg px-3 py-2 text-sm"
              >
                <option value="Rent">ভাড়া</option>
                <option value="Sale">বিক্রয়</option>
              </select>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="border rounded-lg px-3 py-2 text-sm"
              >
                <option value="Shop">দোকান</option>
                <option value="Office">অফিস</option>
                <option value="House">বাসা</option>
                <option value="Land">জমি</option>
              </select>

              <select
                value={upazila}
                onChange={(e) => setUpazila(e.target.value as Upazila)}
                className="border rounded-lg px-3 py-2 text-sm"
              >
                {MUNSHIGANJ_UPAZILAS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <input
              value={priceText}
              onChange={(e) => setPriceText(e.target.value)}
              placeholder={
                listingType === 'Sale'
                  ? 'দাম (যেমন: ২৫ লক্ষ টাকা বা ৪ লাখ/শতাংশ)'
                  : 'ভাড়া (যেমন: ১৫,০০০ টাকা/মাস)'
              }
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />

            <div className="flex gap-2">
              <input
                value={areaText}
                onChange={(e) => setAreaText(e.target.value)}
                placeholder="নির্দিষ্ট এলাকা/বাজার/ইউনিয়ন (যেমন: মিরকাদিম)"
                className="flex-1 border rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleUseGPS}
                className="px-3 py-2 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-medium"
              >
                GPS ম্যাপ
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="ফোন নম্বর *"
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="WhatsApp (ঐচ্ছিক)"
                className="border rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <input
              value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              placeholder="Google Maps লিংক (ঐচ্ছিক)"
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="বিস্তারিত বিবরণ..."
              rows={3}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />

            <div className="space-y-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer bg-slate-100 px-3 py-2 rounded-lg">
                <Upload className="w-4 h-4" />
                ছবি যুক্ত করুন (সর্বোচ্চ ৩টি)
                <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
              </label>
              <p className="text-[11px] text-slate-500">নির্বাচিত ছবি: {images.length}/3</p>
            </div>

            <input
              required
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="বিজ্ঞাপন নিয়ন্ত্রণের ৪ সংখ্যার পিন *"
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />

            <button
              type="submit"
              className="w-full bg-emerald-700 text-white font-semibold py-2.5 rounded-lg text-sm"
            >
              প্রকাশ করুন
            </button>
          </form>
        </div>
      )}

      {manageTarget && (
        <div className="fixed inset-0 z-30 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-3">
            <h3 className="font-bold text-base">পিন যাচাই করুন</h3>
            <p className="text-xs text-slate-600">
              {manageTarget.action === 'delete'
                ? 'বিজ্ঞাপনটি স্থায়ীভাবে মুছতে পিন দিন।'
                : 'অবস্থা বদলাতে পিন দিন।'}
            </p>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="৪ সংখ্যার পিন (নমুনা: 1234)"
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            {pinError && <p className="text-xs text-rose-600">{pinError}</p>}
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setManageTarget(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs"
              >
                বাতিল
              </button>
              <button
                onClick={handlePinConfirm}
                className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-medium"
              >
                নিশ্চিত করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
