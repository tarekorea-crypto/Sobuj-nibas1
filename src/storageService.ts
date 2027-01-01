import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Listing, ListingType, ReportItem } from './types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

const LOCAL_LISTINGS_KEY = 'sobuj_nibash_listings_v1';
const LOCAL_PINS_KEY = 'sobuj_nibash_pins_v1';
const LOCAL_REPORTS_KEY = 'sobuj_nibash_reports_v1';

function readLocalListings(): Listing[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_LISTINGS_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeLocalListings(items: Listing[]) {
  localStorage.setItem(LOCAL_LISTINGS_KEY, JSON.stringify(items));
}

function readLocalPins(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_PINS_KEY) || '{}');
  } catch {
    return {};
  }
}

function readLocalReports(): ReportItem[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_REPORTS_KEY) || '[]');
  } catch {
    return [];
  }
}

// ১. পাবলিক দৃশ্যমান বিজ্ঞাপন আনা
export async function fetchVisibleListings(): Promise<Listing[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('listings')
      .select('id, title, listing_type, upazila, location_detail, price, phone, description, images, is_visible, created_at')
      .eq('is_visible', true)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []) as Listing[];
  }

  return readLocalListings()
    .filter((item) => item.is_visible)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

// ২. নতুন বিজ্ঞাপন তৈরি (ডিরেক্ট লাইভ মোড)
export async function createListing(payload: {
  title: string;
  listing_type: ListingType;
  upazila: string;
  location_detail: string;
  price: number;
  phone: string;
  description: string;
  images: string[];
  pin: string;
}): Promise<void> {
  if (supabase) {
    const uploadedUrls: string[] = [];

    for (const dataUrl of payload.images) {
      if (dataUrl.startsWith('http')) {
        uploadedUrls.push(dataUrl);
        continue;
      }
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const filePath = `${crypto.randomUUID()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('listing-images')
        .upload(filePath, blob, { contentType: 'image/jpeg' });

      if (uploadError) throw uploadError;

      const { data: pub } = supabase.storage.from('listing-images').getPublicUrl(filePath);
      uploadedUrls.push(pub.publicUrl);
    }

    const { error } = await supabase.rpc('create_listing_with_pin', {
      p_title: payload.title,
      p_listing_type: payload.listing_type,
      p_upazila: payload.upazila,
      p_location_detail: payload.location_detail,
      p_price: payload.price,
      p_phone: payload.phone,
      p_description: payload.description,
      p_images: uploadedUrls,
      p_pin: payload.pin,
    });

    if (error) throw error;
    return;
  }

  // লোকাল স্টোরেজ মোড
  const id = crypto.randomUUID();
  const newItem: Listing = {
    id,
    title: payload.title.trim(),
    listing_type: payload.listing_type,
    upazila: payload.upazila,
    location_detail: payload.location_detail.trim(),
    price: payload.price,
    phone: payload.phone.trim(),
    description: payload.description.trim(),
    images: payload.images,
    is_visible: true, // ডিরেক্ট লাইভ মোড
    created_at: new Date().toISOString(),
  };

  const existing = readLocalListings();
  writeLocalListings([newItem, ...existing]);

  const pins = readLocalPins();
  pins[id] = payload.pin;
  localStorage.setItem(LOCAL_PINS_KEY, JSON.stringify(pins));
}

// ৩. কাস্টমারের পিন দিয়ে নিজের বিজ্ঞাপন ডিলিট
export async function deleteListingByPin(id: string, pin: string): Promise<boolean> {
  if (supabase) {
    const { data, error } = await supabase.rpc('delete_listing_by_pin', {
      p_listing_id: id,
      p_pin: pin,
    });
    if (error) throw error;
    return Boolean(data);
  }

  const pins = readLocalPins();
  if (pins[id] !== pin) return false;

  const updated = readLocalListings().filter((item) => item.id !== id);
  writeLocalListings(updated);
  delete pins[id];
  localStorage.setItem(LOCAL_PINS_KEY, JSON.stringify(pins));
  return true;
}

// ৪. অভিযোগ পাঠানো
export async function submitReport(payload: {
  listing_id: string | null;
  listing_title?: string;
  reason: string;
  contact_info: string;
}): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('reports').insert({
      listing_id: payload.listing_id,
      reason: payload.reason.trim(),
      contact_info: payload.contact_info.trim(),
    });
    if (error) throw error;
    return;
  }

  const existing = readLocalReports();
  const report: ReportItem = {
    id: crypto.randomUUID(),
    listing_id: payload.listing_id,
    listing_title: payload.listing_title,
    reason: payload.reason.trim(),
    contact_info: payload.contact_info.trim(),
    created_at: new Date().toISOString(),
  };
  localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify([report, ...existing]));
}

// ৫. অ্যাডমিন ফাংশনসমূহ (লোকাল + Supabase Edge Function রেডি)
export async function adminFetchAllListings(): Promise<Listing[]> {
  return readLocalListings().sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function adminToggleVisibility(id: string): Promise<void> {
  const updated = readLocalListings().map((item) =>
    item.id === id ? { ...item, is_visible: !item.is_visible } : item
  );
  writeLocalListings(updated);
}

export async function adminDeleteListing(id: string): Promise<void> {
  const updated = readLocalListings().filter((item) => item.id !== id);
  writeLocalListings(updated);
  const pins = readLocalPins();
  delete pins[id];
  localStorage.setItem(LOCAL_PINS_KEY, JSON.stringify(pins));
}

export async function adminFetchReports(): Promise<ReportItem[]> {
  return readLocalReports();
}
