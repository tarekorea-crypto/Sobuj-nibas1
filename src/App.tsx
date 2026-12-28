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
    
