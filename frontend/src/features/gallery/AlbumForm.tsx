import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { LoaderCircle, X } from 'lucide-react';
import { api } from '../../lib/api';
import type { AlbumCard } from '../../lib/types';
import './form.css';

export interface EditorProps {
  album?: AlbumCard;
  onClose: () => void;
  onSave: () => void;
}

export default function AlbumForm({ album, onClose, onSave }: EditorProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    node.querySelector('input')?.focus();
    return () => node.close();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title') ?? '').trim();
    if (!title) {
      setError('请填写相册名称。');
      return;
    }
    const values = { title, description: String(form.get('description') ?? '').trim() };
    setBusy(true);
    setError('');
    try {
      if (album) await api.updateAlbum(album.id, values);
      else await api.createAlbum(values);
      onSave();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请稍后重试。');
      setBusy(false);
    }
  }

  return (
    <dialog className="album-editor" ref={dialog} aria-labelledby="edit-title" onCancel={e => {
      e.preventDefault();
      if (!busy) onClose();
    }}>
      <form onSubmit={save}>
        <header>
          <h2 id="edit-title" className="display-sm">{album ? '编辑相册' : '新建相册'}</h2>
          <button type="button" className="chrome-btn" onClick={onClose} disabled={busy} aria-label="关闭"><X /></button>
        </header>
        <label className="field">
          <span>相册名称</span>
          <input name="title" defaultValue={album?.title} maxLength={60} placeholder="比如，周末在海边" required />
        </label>
        <label className="field">
          <span>简介</span>
          <textarea name="description" rows={3} maxLength={200} defaultValue={album?.description ?? ''} placeholder="选填" />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="btn-row">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>取消</button>
          <button className="btn btn--solid" disabled={busy}>
            {busy && <LoaderCircle className="album-busy" aria-hidden="true" />}
            {busy ? '保存中…' : album ? '保存' : '创建相册'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
