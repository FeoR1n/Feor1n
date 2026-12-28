// 相册详情：按年月分组的照片墙、上传、编辑、删除与全屏灯箱。
// 权限判断、上传/删除接口与灯箱索引语义全部沿用原实现。

import { StudioButton } from '../studio/StudioEntry';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlbumEditor } from './AlbumEditor';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, LayoutGrid, CalendarDays, Check, ImagePlus, Play, LoaderCircle, Pencil, Trash2, X } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import AlbumLightbox from '../../components/AlbumLightbox';
import { EmptyState, ErrorState, LoadingLine } from '../../components/editorial';
import type { AlbumDetailData, AlbumPhoto } from '../../lib/types';
import './gallery.css';
import './album.css';

export default function AlbumPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const { data: bootstrap } = useBootstrap();
  const isOwner = bootstrap?.me.isOwner ?? false;
  const [data, setData] = useState<AlbumDetailData | null>(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [byMonth, setByMonth] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const previews = useRef(new Map<number, HTMLImageElement>());
  const [editing, setEditing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const [uploadResult, setUploadResult] = useState<{ saved: number; failures: string[] } | null>(null);

  // Keep AlbumPhotos memoized while the viewer moves between prints. An
  // inline callback would re-render and reattach every thumbnail each time.
  const openPhoto = useCallback((photoId: number) => {
    setAutoplay(false);
    setViewer(photoId);
  }, []);

  useEffect(() => {
    if (!uploadResult || uploadResult.failures.length) return;
    const timer = window.setTimeout(() => setUploadResult(null), 2600);
    return () => window.clearTimeout(timer);
  }, [uploadResult]);

  const albumId = Number(id);

  const load = useCallback(() => {
    if (!Number.isFinite(albumId) || albumId <= 0) {
      setMissing(true);
      return;
    }
    api
      .album(albumId)
      .then((payload) => {
        setData(payload);
        setFailed(false);
      })
      .catch(err => {
        if (err instanceof ApiError && err.status === 404) setMissing(true);
        else setFailed(true);
      });
  }, [albumId]);

  useEffect(() => {
    load();
  }, [load]);

  const indexById = useMemo(() => {
    const map = new Map<number, number>();
    data?.photos.forEach((photo, index) => map.set(photo.id, index));
    return map;
  }, [data]);
  const viewerIndex = viewer === null ? undefined : indexById.get(viewer);

  if (missing) {
    return (
      <div className="shell album-detail status-page">
        <EmptyState icon={ImagePlus}
          title="找不到这本相册"
          action={{ to: '/gallery', label: '返回相册' }}
        />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="shell album-detail status-page">
        {failed ? (
          <ErrorState description="暂时无法读取相册。" onRetry={load} />
        ) : (
          <LoadingLine label="正在加载照片…" />
        )}
      </div>
    );
  }

  const album = data.album;
  const dateRange =
    data.photos.length > 1 && data.photos[0].uploadedOn !== data.photos[data.photos.length - 1].uploadedOn
      ? `${data.photos[data.photos.length - 1].uploadedOn} 至 ${data.photos[0].uploadedOn}`
      : data.photos[0]?.uploadedOn;

  const onUpload = async (files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (list.length === 0 || uploadProgress) return;
    setUploadResult(null);
    setUploadProgress({ done: 0, total: list.length });
    const failures: string[] = [];
    for (const file of list) {
      try {
        await api.uploadPhoto(album.id, file);
      } catch (err) {
        failures.push(`${file.name}：${err instanceof Error ? err.message : '上传失败'}`);
      }
      setUploadProgress((prev) => (prev ? { ...prev, done: prev.done + 1 } : prev));
    }
    setUploadResult({ saved: list.length - failures.length, failures });
    setUploadProgress(null);
    if (uploadRef.current) uploadRef.current.value = '';
    if (failures.length < list.length) load();
  };

  const onDeleteAlbum = async () => {
    if (!window.confirm(`删除相册「${album.title}」和其中的 ${album.photoCount} 张照片？删除后无法恢复。`)) return;
    try {
      await api.deleteAlbum(album.id);
      navigate('/gallery', { replace: true });
    } catch (err) {
      window.alert(err instanceof Error ? err.message : '删除失败，稍后再试。');
    }
  };

  const onCaption = async (photo: AlbumPhoto, value: string) => {
    const { caption } = await api.updateCaption(album.id, photo.id, value, photo.caption);
    setData(current => current && ({
      ...current,
      photos: current.photos.map(p => p.id === photo.id ? { ...p, caption } : p),
    }));
  };

  const onDeletePhoto = async (photo: AlbumPhoto) => {
    if (!window.confirm('删除这张照片？')) return;
    try {
      await api.deletePhoto(album.id, photo.id);
      load();
      setViewer(null);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : '删除失败，稍后再试。');
    }
  };

  return (
    <div className="album-detail">
      <div className="shell">
        <div className="album-location">
          {state?.fromGallery ? (
            <button type="button" className="text-link album-detail__back" onClick={() => navigate(-1)}>
              <ArrowLeft aria-hidden="true" /> 相册
            </button>
          ) : (
            <Link to={`/gallery?album=${album.id}`} replace className="text-link album-detail__back">
              <ArrowLeft aria-hidden="true" /> 相册
            </Link>
          )}

        {data.photos.length > 0 && <div className="film-controls">
          <StudioButton photos={data.photos} />
          <button type="button" onClick={() => setByMonth(!byMonth)}>
            {byMonth ? <LayoutGrid /> : <CalendarDays />}{byMonth ? '照片墙' : '按月看'}
          </button>
        </div>}
        </div>
        {editing && <AlbumEditor album={album} onClose={() => setEditing(false)} onSave={load} />}
        <header className="album-detail__head">
          {data.photos.length > 1 && <button type="button" className="album-play"
            aria-label="从第一张开始放映" onClick={() => {
              setAutoplay(true);
              setViewer(data.photos[0].id);
            }}>
            <span className="album-sleeves" aria-hidden="true">
              {data.photos.slice(0, 3).reverse().map(photo => <img key={photo.id}
                src={photo.thumb || photo.url} loading="lazy" decoding="async" alt="" />)}
              <i><Play /></i>
            </span>
            放映
          </button>}
          <p className="film-kicker" lang="en">CONTACT SHEET</p>
          <h1 className="display-xl" data-long={album.title.length > 16}>{album.title}</h1>
          {album.description ? <p className="album-detail__desc">{album.description}</p> : null}
          <p className="meta-line">
            <span>{data.photos.length} 帧</span>
            {dateRange ? <span>{dateRange}</span> : null}
          </p>
        </header>

        {isOwner && !editing ? (
          <div className="album-toolbar">
            <button
              type="button"
              className="btn btn--solid"
              disabled={uploadProgress !== null}
              onClick={() => uploadRef.current?.click()}
            >
              {uploadProgress ? <LoaderCircle className="album-busy" aria-hidden="true" /> : <ImagePlus aria-hidden="true" />}
              {uploadProgress ? `上传中 ${uploadProgress.done}/${uploadProgress.total}` : '上传照片'}
            </button>
            <button type="button" className="btn" onClick={() => setEditing(true)}>
              <Pencil aria-hidden="true" /> 编辑
            </button>
            <button type="button" className="btn btn--danger" disabled={!!uploadProgress} aria-label="删除相册" onClick={() => void onDeleteAlbum()}>
              <Trash2 />
            </button>
            <input
              ref={uploadRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => void onUpload(event.target.files)}
            />
          </div>
        ) : null}
      </div>

      {uploadResult && (uploadResult.failures.length ? (
        <div className="shell album-upload-error" role="alert">
          <details className="form-error">
            <summary>已添加 {uploadResult.saved} 张，{uploadResult.failures.length} 张上传失败</summary>
            {uploadResult.failures.map((reason, index) => <p key={index}>{reason}</p>)}
          </details>
          <button type="button" className="chrome-btn" aria-label="关闭提示" onClick={() => setUploadResult(null)}><X /></button>
        </div>
      ) : (
        <p className="album-upload-result" role="status"><Check aria-hidden="true" />已添加 {uploadResult.saved} 张照片</p>
      ))}

      <div className="shell album-months">
        {failed && <ErrorState description="刷新相册失败。" onRetry={load} />}
        {data.photos.length === 0 ? (
          <EmptyState icon={ImagePlus}
            title="还没有照片"
            description={isOwner ? '点「上传照片」，可以一次选多张。' : undefined}
          />
        ) : (
          <AlbumPhotos byMonth={byMonth} photos={data.photos} previews={previews.current} onOpen={openPhoto} />
        )}
      </div>

      {viewerIndex !== undefined ? (
        <AlbumLightbox
          photos={data.photos}
          title={album.title}
          autoplay={autoplay}
          index={viewerIndex}
          thumbnail={photo => previews.current.get(photo.id)}
          onClose={() => setViewer(null)}
          onIndex={index => setViewer(data.photos[index].id)}
          onCaption={isOwner ? onCaption : undefined}
          onDelete={isOwner ? onDeletePhoto : undefined}
        />
      ) : null}
    </div>
  );
}

// 拖动、切换照片和上传进度都无需重新渲染整个照片墙。
const AlbumPhotos = memo(function AlbumPhotos({ photos, previews, onOpen, byMonth }: {
  byMonth: boolean;
  photos: AlbumPhoto[];
  previews: Map<number, HTMLImageElement>;
  onOpen: (id: number) => void;
}) {
  const first = photos[0];
  const months = useMemo(() => {
    if (!byMonth) return [['wall', photos]] as [string, AlbumPhoto[]][];
    const buckets = new Map<string, AlbumPhoto[]>();
    for (const photo of photos) {
      const month = photo.uploadedOn.slice(0, 7);
      const bucket = buckets.get(month) ?? [];
      bucket.push(photo);
      buckets.set(month, bucket);
    }
    return Array.from(buckets.entries());
  }, [photos, byMonth]);

  return months.map(([month, photos]) => {
    const [year, monthNumber] = month.split('-');
    return (
      <section key={month} className={byMonth ? 'album-month' : 'album-wall'} aria-label={byMonth ? `${year} 年 ${Number(monthNumber)} 月` : '照片墙'}>
        {byMonth && <div className="album-month__head" data-reveal>
          <span className="album-month__year">{year} 年</span>
          <span className="album-month__name">{Number(monthNumber)} 月</span>
          <span className="rule" />
          <span className="meta">{photos.length} 张</span>
        </div>}
        <div className="album-masonry">
          {photos.map((photo, i) => (
            <button
              type="button"
              key={photo.id}
              className="album-photo"
              data-reveal
              onClick={() => onOpen(photo.id)}
              aria-label={`查看照片：${photo.caption ?? photo.uploadedOn}`}
            >
              <span className="album-photo__frame">
                <img
                  src={photo.thumb}
                  alt={photo.caption ?? photo.uploadedOn}
                  loading={photo === first ? 'eager' : 'lazy'}
                  ref={node => {
                    if (node) previews.set(photo.id, node);
                    else previews.delete(photo.id);
                  }}
                  decoding="async"
                  onError={(event) => {
                    event.currentTarget.style.visibility = 'hidden';
                    event.currentTarget.parentElement?.classList.add('img-frame--fallback');
                  }}
                />
              </span>
              <span className="album-photo__cap">
                <span>{!byMonth && <small>{String(i + 1).padStart(2, '0')} / </small>}{photo.caption || photo.uploadedOn}</span>
                <ArrowUpRight />
              </span>
            </button>
          ))}
        </div>
      </section>
    );
  });
});
