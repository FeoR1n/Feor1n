import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Images, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import { EmptyState, ErrorState, LoadingLine, PageIntro } from '../../components/editorial';
import type { AlbumCard, AlbumListData } from '../../lib/types';
import { AlbumEditor } from './AlbumEditor';
import './gallery.css';

export default function GalleryPage() {
  const { data: bootstrap } = useBootstrap();
  const isOwner = bootstrap?.me.isOwner;
  const [data, setData] = useState<AlbumListData | null>(null);
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState<AlbumCard | 'new' | null>(null);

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

  return (
    <div className="gallery-page shell">
      <PageIntro eyebrow="Gallery" title="相册"
        meta={data ? [`${data.albums.length} 本相册`, `${data.total} 张照片`] : []}
        actions={isOwner &&
          <button type="button" className="btn btn--solid" onClick={() => setEditing('new')}><Plus />新建相册</button>}
      />
      {error ? <ErrorState description="暂时无法读取相册。" onRetry={load} /> : !data ? <LoadingLine />
        : !data.albums.length ? <EmptyState icon={Images} title="还没有相册" description={isOwner ? '新建一本相册，就可以上传照片了。' : undefined} />
        : (
          <div className="album-grid">
            {data.albums.map((album, index) => (
              <article className="album-cell" key={album.id} data-reveal>
                <Link to={`/gallery/${album.id}`} className="album-cell__cover">
                  {album.cover ? <img src={album.cover} alt="" loading={index < 3 ? 'eager' : 'lazy'} decoding="async" />
                    : <Images aria-hidden="true" />}
                  <div className="album-cell__overlay">
                    <h2>{album.title}</h2>
                    <span>{album.photoCount} 张</span>
                  </div>
                </Link>
                <div className="album-cell__foot">
                  <p>{album.description}</p>
                  {isOwner && (
                    <div>
                      <button type="button" aria-label={`编辑相册「${album.title}」`} onClick={() => setEditing(album)}><Pencil /></button>
                      <button type="button" aria-label={`删除相册「${album.title}」`} onClick={() => void remove(album)}><Trash2 /></button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      {isOwner && editing && <AlbumEditor album={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSave={load} />}
    </div>
  );
}
