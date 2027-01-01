export type ListingType = 'sale' | 'rent';

export interface Listing {
  id: string;
  title: string;
  listing_type: ListingType;
  upazila: string;
  location_detail: string;
  price: number;
  phone: string;
  description: string;
  images: string[];
  is_visible: boolean;
  created_at: string;
}

export interface ReportItem {
  id: string;
  listing_id: string | null;
  listing_title?: string;
  reason: string;
  contact_info: string;
  created_at: string;
}

export const MUNSHIGANJ_UPAZILAS = [
  'মুন্সীগঞ্জ সদর',
  'টঙ্গীবাড়ী',
  'লৌহজং',
  'সিরাজদিখান',
  'গজারিয়া',
  'শ্রীনগর',
] as const;
