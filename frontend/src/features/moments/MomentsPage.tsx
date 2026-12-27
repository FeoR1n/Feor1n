import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PenLine, Play } from 'lucide-react';
import { api } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import { Edition } from '../../components/editorial/Edition';
import { EmptyState, ErrorState, LoadingLine, PageIntro } from '../../components/editorial';
import { MomentList } from './MomentList';
import type { MomentsPageData } from '../../lib/types';
import './moments.css';

export default function MomentsPage() {
  const { data } = useBootstrap();
  const [pageData, setPageData] = useState<MomentsPageData | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = async (page: number) => {
    setLoading(true);
    setFailed(false);
    try {
      const next = await api.moments(page);
      setPageData(prev => (page > 1 && prev ? { ...next, items: [...prev.items, ...next.items] } : next));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(1); }, []);

  return (
    <div className="moments-page shell">
      <PageIntro art={<Edition motif="tide" />} title="点滴"
        meta={pageData ? [`共 ${pageData.totalCount} 篇`, pageData.loveDays > 0 && `相恋 ${pageData.loveDays} 天`] : []}
        actions={<>
          {!!pageData?.totalCount && <Link to="/replay" className="btn"><Play />照片漫游</Link>}
          {data?.me.isOwner && <a className="btn btn--solid" href="/admin/moments/edit"><PenLine />写点滴</a>}
        </>} />
      {pageData && (pageData.items.length
        ? <MomentList moments={pageData.items} />
        : <EmptyState title="还没有发布的点滴" description={data?.me.isOwner ? '第一页，留给今天。' : undefined} />)}
      {failed ? <ErrorState description="暂时无法读取点滴。" onRetry={() => void load((pageData?.page ?? 0) + 1)} />
        : !pageData ? <LoadingLine /> : pageData.hasNext && (
          <div className="archive-more">
            <button type="button" className="btn" disabled={loading} onClick={() => void load(pageData.page + 1)}>
              {loading ? '正在加载…' : '更早的点滴'}
            </button>
          </div>
        )}
    </div>
  );
}
