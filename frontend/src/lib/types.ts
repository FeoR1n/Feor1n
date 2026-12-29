// 与后端 /api/* 返回结构一一对应的类型定义（camelCase）。

export interface SiteInfo {
  title: string;
  description: string;
  boyName: string;
  girlName: string;
  boySentence: string;
  girlSentence: string;
  homeSentence: string;
  dailyNote: string;
  loveStartedAt: string;
  metStartedAt: string;
  colorMode: 'auto' | 'light' | 'dark';
}

export interface MeInfo {
  isOwner: boolean;
  role: 'boy' | 'girl' | 'guest';
  displayName: string;
}

export interface BootstrapData {
  site: SiteInfo;
  me: MeInfo;
  antiforgeryToken: string;
  today: string;
}

export interface HomeDates {
  today: string;
  next: Pick<AnniversaryItem, 'id' | 'title' | 'isToday' | 'daysUntil' | 'nextDate' | 'originalDate'> | null;
}

export interface MomentCard {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  coverUrl: string;
  coverThumb: string;
  mood: string;
  location: string;
  momentDate: string;
  isLocked: boolean;
  isProtected: boolean;
  authorName: string;
  commentCount: number;
  loveDay: number;
  url: string;
}

export type AlbumFrame = { albumId: number; albumTitle: string; photo: AlbumPhoto };

export interface DayData {
  date: string;
  notes: Pick<MomentCard, 'id' | 'title' | 'slug' | 'coverThumb'>[];
  photos: AlbumFrame[];
  anniversaries: { id: number; title: string; originalDate: string; lunar: boolean }[];
  hasMore: boolean;
}

export interface HomeData {
  loveLetter: string;
  latestMoments: MomentCard[];
}

export interface MomentsPageData {
  items: MomentCard[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNext: boolean;
  loveDays: number;
}

export interface MomentMonth {
  year: number;
  month: number;
  count: number;
  id: number;
  coverThumb: string;
}

export interface MomentFilter {
  text: string;
  month: string;
  photosOnly: boolean;
  oldest: boolean;
}

export interface CommentNode {
  id: number;
  authorName: string;
  authorUrl: string | null;
  contentHtml: string;
  createdAt: string;
  isOwner: boolean;
  isAuthor: boolean;
  isAtmosphere: boolean;
  avatarUrl: string;
  avatarTone: number;
  replyToId: number | null;
  replyToName: string | null;
  replies: CommentNode[];
}

export interface MomentDetailData {
  detail: {
    id: number;
    title: string;
    slug: string;
    storyHtml: string;
    mood: string;
    location: string;
    momentDate: string;
    isLocked: boolean;
    isProtected: boolean;
    allowComment: boolean;
    authorName: string;
    loveDay: number;
    commentCount: number;
    previous: { title: string; slug: string; url: string } | null;
    next: { title: string; slug: string; url: string } | null;
  };
  comments: {
    totalCount: number;
    requireMail: boolean;
    allowGuestComments: boolean;
    isLoggedIn: boolean;
    displayName: string;
    nodes: CommentNode[];
  };
}

export interface AnniversaryItem {
  id: number;
  title: string;
  note: string;
  noteHtml: string;
  summary: string;
  authorName: string;
  coverUrl: string;
  coverThumb: string;
  kind: string;
  kindName: string;
  kindIcon: string;
  calendarType: 'solar' | 'lunar';
  calendarName: string;
  lunarDate: string;
  originalDate: string;
  nextDate: string | null;
  daysUntil: number | null;
  dayNumber: number;
  repeatYearly: boolean;
  isPrivate: boolean;
  isArchived: boolean;
  isToday: boolean;
  url: string;
}

export interface AnniversariesData {
  today: string;
  privateCount: number;
  items: AnniversaryItem[];
}

export interface TimelineData {
  items: AnniversaryItem[];
  hasMore: boolean;
}

export interface CalendarCell {
  solarDate: string;
  solarYear: number;
  solarMonth: number;
  lunarYear: number;
  lunarMonth: number;
  lunarLeap: boolean;
  primary: string;
  secondary: string;
  solarLabel: string;
  lunarLabel: string;
  weekday: string;
  weekend: boolean;
  outside: boolean;
  isToday: boolean;
  records: Array<{
    id: number;
    title: string;
    url: string;
    kind: string;
    kindName: string;
    kindIcon: string;
    repeatYearly: boolean;
    isPrivate: boolean;
    authorName: string;
    calendarName: string;
  }>;
}

export interface CalendarData {
  calendar: 'solar' | 'lunar';
  year: number;
  month: number;
  leap: boolean;
  monthKey: string;
  minimumYear: number;
  maximumYear: number;
  rows: number;
  months: Array<{ value: string; label: string }>;
  previous: { year: number; month: number; leap: boolean };
  next: { year: number; month: number; leap: boolean };
  cells: CalendarCell[];
}

export interface AnniversaryDetailData {
  item: AnniversaryItem;
  storyHtml: string;
  previous: { id: number; title: string; url: string } | null;
  next: { id: number; title: string; url: string } | null;
}

export interface AlbumCard {
  id: number;
  title: string;
  description: string | null;
  cover: string | null;
  photoCount: number;
  latestUpload: string | null;
}

export interface AlbumPhoto {
  id: number;
  url: string;
  thumb: string;
  caption: string | null;
  uploadedAt: string;
  uploadedOn: string;
}

export interface AlbumListData {
  total: number;
  albums: AlbumCard[];
}

export interface AlbumDetailData {
  album: AlbumCard;
  photos: AlbumPhoto[];
}

export interface AnniversaryCounts {
  totalCount: number;
  privateCount: number;
}

export interface AnniversaryList extends AnniversaryCounts {
  hasMore: boolean;
  items: Pick<AnniversaryItem, 'id' | 'title' | 'kindName' | 'lunarDate' | 'originalDate' |
    'nextDate' | 'daysUntil' | 'isToday' | 'repeatYearly' | 'isPrivate' | 'coverThumb'>[];
}

export interface AnniversaryMonth extends AnniversaryCounts, Omit<CalendarData, 'cells'> {
  cells: (Pick<CalendarCell, 'solarDate' | 'primary' | 'secondary' | 'solarLabel' | 'lunarLabel' |
    'outside' | 'isToday'> & { records: { id: number; title: string }[] })[];
}
