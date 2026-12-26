import { Camera, CalendarHeart, House, BookOpen } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', cn: '首页', icon: House, end: true },
  { to: '/moments', cn: '点滴', icon: BookOpen, end: false },
  { to: '/gallery', cn: '相册', icon: Camera, end: false },
  { to: '/anniversaries', cn: '纪念日', icon: CalendarHeart, end: false },
];
