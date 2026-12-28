import { StudioButton } from '../studio/StudioEntry';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { JournalCover } from '../../components/JournalCover';
import { Link, useSearchParams } from 'react-router-dom';
import { Images, Pencil, Plus, Trash2, List, GalleryHorizontalEnd, ArrowUpRight } from 'lucide-react';
import { api } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import { EmptyState, ErrorState, LoadingLine } from '../../components/editorial';
import type { AlbumCard, AlbumListData } from '../../lib/types';
import { AlbumEditor } from './AlbumEditor';
import { serial } from './serial';
import './gallery.css';

const AlbumStage = lazy(() => import('./AlbumStage').catch(() => ({
  default: () => <ErrorState description="相册展览暂时无法打开，可切换到索引。" onRetry={() => location.reload()} />,
})));

export default function GalleryPage() {
  const { data: bootstrap } = useBootstrap();
  const isOwner = bootstrap?.me.isOwner;
  const [data, setData] = useState<AlbumListData | null>(null);
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState<AlbumCard | 'new' | null>(null);

  // Replace the current history entry so returning from an album restores
  // the exhibition position without adding a browser back step per swipe.
  const [params, setParams] = useSearchParams();
  const list = params.get('view') === 'index';
  const selected = Number(params.get('album'));
  const index = Math.max(0, data?.albums.findIndex(album => album.id === selected) ?? 0);
  const setActive = (i: number) => {
    if (data) setParams({ album: String(data.albums[i].id) }, { replace: true });
  };
  const current = data?.albums[index];

  const load = useCallback(() => {
    setError(false);
    void api.albums().then(setData).catch(() => setError(true));
  }, []);

  useEffect(load, [load]);

  async function remove(album: AlbumCard) {
    if (!window.confirm(`删除相册「${album.title}」和其中的 ${album.photoCount} 张照片？删除后无法恢复。`)) return;
    try {
      await api.deleteAlbum(album.id);
      load();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : '删除失败，请稍后重试。');
    }
  }

  function actions(album: AlbumCard) {
    return isOwner && <div className="album-edit-buttons">
      <button type="button" aria-label={`编辑相册「${album.title}」`} onClick={() => setEditing(album)}><Pencil /></button>
      <button type="button" aria-label={`删除相册「${album.title}」`} onClick={() => void remove(album)}><Trash2 /></button>
    </div>;
  }

  return (
    <div className="gallery-page">
      <header className="film-heading">
        <div><span className="film-kicker" lang="en">STILL FRAMES</span><h1>相册<sup>{data && serial(data.albums.length)}</sup></h1></div>
        <div className="film-controls">
          <StudioButton albumId={current?.id} />
          {isOwner && <button type="button" className="add-album" aria-label="新建相册" onClick={() => setEditing('new')}><Plus /><span>新建相册</span></button>}
          {!!current && <button type="button" onClick={() => {
            const next = new URLSearchParams(params);
            if (list) next.delete('view');
            else next.set('view', 'index');
            setParams(next, { replace: true });
          }} aria-label={list ? '切换到展览' : '切换到索引'}>
            {list ? <GalleryHorizontalEnd /> : <List />}{list ? '展览' : '索引'}
          </button>}
        </div>
      </header>
      {error ? <ErrorState description="暂时无法读取相册。" onRetry={load} /> : list && !data ? <LoadingLine />
        : data && !current ? <EmptyState icon={Images} title="还没有相册" description={isOwner ? '新建一本相册，就可以上传照片了。' : undefined} />
        : list && data ? (
          <div className="album-index">
            {data.albums.map((album, i) => (
              <article key={album.id} data-reveal>
                <Link to={`/gallery/${album.id}`} state={{ fromGallery: true }}>
                  <span>{serial(i + 1)}</span>
                  <JournalCover id={album.id} src={album.cover} />
                  <div><h2>{album.title}</h2><p>{album.photoCount} 张{album.latestUpload && ' / ' + album.latestUpload.replaceAll('-', '.')}</p></div>
                  <ArrowUpRight />
                </Link>
                {actions(album)}
              </article>
            ))}
          </div>
        ) : (
          <>
            <Suspense fallback={<LoadingLine />}>
              <AlbumStage albums={data?.albums} index={index} onIndex={setActive} />
            </Suspense>
            {data && current && <div className="gallery-foot">
              <span>共 {data.total} 张照片</span><i />{actions(current)}
            </div>}
          </>
        )}
      {isOwner && editing && <AlbumEditor album={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSave={load} />}
    </div>
  );
}
