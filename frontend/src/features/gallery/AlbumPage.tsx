// 相册详情：按年月分组的照片墙、上传、编辑、删除与全屏灯箱。
// 权限判断、上传/删除接口与灯箱索引语义全部沿用原实现。

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlbumEditor } from './AlbumEditor';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Pencil, Trash2 } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import AlbumLightbox from '../../components/AlbumLightbox';
import { EmptyState, ErrorState, LoadingLine } from '../../components/editorial';
import type { AlbumDetailData, AlbumPhoto } from '../../lib/types';
import './gallery.css';

export default function AlbumPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: bootstrap } = useBootstrap();
  const isOwner = bootstrap?.me.isOwner ?? false;
  const [data, setData] = useState<AlbumDetailData | null>(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [viewer, setViewer] = useState<{ index: number } | null>(null);
  const [editing, setEditing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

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

  const months = useMemo(() => {
    if (!data) return [];
    const buckets = new Map<string, AlbumPhoto[]>();
    for (const photo of data.photos) {
      const month = photo.uploadedOn.slice(0, 7);
      const bucket = buckets.get(month) ?? [];
      bucket.push(photo);
      buckets.set(month, bucket);
    }
    return Array.from(buckets.entries());
  }, [data]);

  const indexById = useMemo(() => {
    const map = new Map<number, number>();
    (data?.photos ?? []).forEach((photo, index) => map.set(photo.id, index));
    return map;
  }, [data]);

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
    if (list.length === 0) return;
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
    if (failures.length > 0) {
      window.alert(`有 ${failures.length} 张上传失败：\n${failures.join('\n')}`);
    }
    setUploadProgress(null);
    if (uploadRef.current) uploadRef.current.value = '';
    load();
  };

  const onDeleteAlbum = async () => {
    if (!window.confirm(`删除相册「${album.title}」和其中的 ${album.photoCount} 张照片？删除后无法恢复。`)) return;
    try {
      await api.deleteAlbum(album.id);
      navigate('/gallery');
    } catch (err) {
      window.alert(err instanceof Error ? err.message : '删除失败，稍后再试。');
    }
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
        <Link to="/gallery" className="text-link album-detail__back">
          <ArrowLeft aria-hidden="true" /> 相册
        </Link>

        {editing && <AlbumEditor album={album} onClose={() => setEditing(false)} onSave={load} />}
        <header className="album-detail__head">
          <p className="eyebrow">ALBUM</p>
          <h1 className="display-xl">{album.title}</h1>
          {album.description ? <p className="album-detail__desc">{album.description}</p> : null}
          <p className="meta-line">
            <span>{data.photos.length} 张照片</span>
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
              <ImagePlus aria-hidden="true" />
              {uploadProgress ? `上传中 ${uploadProgress.done}/${uploadProgress.total}` : '上传照片'}
            </button>
            <button type="button" className="btn" onClick={() => setEditing(true)}>
              <Pencil aria-hidden="true" /> 编辑
            </button>
            <button type="button" className="btn btn--danger" aria-label="删除相册" onClick={() => void onDeleteAlbum()}>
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

      <div className="shell album-months">
        {failed && <ErrorState description="刷新相册失败。" onRetry={load} />}
        {data.photos.length === 0 ? (
          <EmptyState icon={ImagePlus}
            title="还没有照片"
            description={isOwner ? '点「上传照片」，可以一次选多张。' : undefined}
          />
        ) : (
          months.map(([month, photos]) => {
            const [year, monthNumber] = month.split('-');
            return (
              <section key={month} className="album-month" aria-label={`${year} 年 ${Number(monthNumber)} 月`}>
                <div className="album-month__head" data-reveal>
                  <span className="album-month__year">{year} 年</span>
                  <span className="album-month__name">{Number(monthNumber)} 月</span>
                  <span className="rule" />
                  <span className="meta">{photos.length} 张</span>
                </div>
                <div className="album-masonry">
                  {photos.map((photo) => (
                    <button
                      type="button"
                      key={photo.id}
                      className="album-photo"
                      data-reveal
                      onClick={() => setViewer({ index: indexById.get(photo.id) ?? 0 })}
                      aria-label={`查看照片：${photo.caption ?? photo.uploadedOn}`}
                    >
                      <span className="album-photo__frame">
                        <img
                          src={photo.thumb}
                          alt={photo.caption ?? photo.uploadedOn}
                          loading="lazy"
                          decoding="async"
                          onError={(event) => {
                            event.currentTarget.style.visibility = 'hidden';
                            event.currentTarget.parentElement?.classList.add('img-frame--fallback');
                          }}
                        />
                      </span>
                      {photo.caption ? <span className="album-photo__cap">{photo.caption}</span> : null}
                    </button>
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>

      {viewer ? (
        <AlbumLightbox
          photos={data.photos}
          index={viewer.index}
          onClose={() => setViewer(null)}
          onIndex={(index) => setViewer({ index })}
          onDelete={isOwner ? onDeletePhoto : undefined}
        />
      ) : null}
    </div>
  );
}
