import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import SiteLayout from './components/layout/SiteLayout';
import HomePage from './features/home/HomePage';
import MomentsPage from './features/moments/MomentsPage';
import GalleryPage from './features/gallery/GalleryPage';
import AnniversariesPage from './features/anniversaries/AnniversariesPage';
import NotFoundPage from './pages/NotFoundPage';

const ReplayPage = lazy(() => import('./features/home/ReplayPage'));
const TicketPage = lazy(() => import('./features/home/Keepsake').then(m => ({ default: m.TicketPage })));
const MomentDetailPage = lazy(() => import('./features/moments/MomentDetailPage'));
const AlbumPage = lazy(() => import('./features/gallery/AlbumPage'));
const AnniversaryDetailPage = lazy(() => import('./features/anniversaries/AnniversaryDetailPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/replay" element={<ReplayPage />} />
        <Route path="/t/:date/:code" element={<TicketPage />} />
        <Route path="/moments" element={<MomentsPage />} />
        <Route path="/moments/:slug" element={<MomentDetailPage />} />
        <Route path="/anniversaries" element={<AnniversariesPage />} />
        <Route path="/anniversaries/:id" element={<AnniversaryDetailPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/gallery/:id" element={<AlbumPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
