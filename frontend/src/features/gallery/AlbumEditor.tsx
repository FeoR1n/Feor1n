import { lazy, Suspense } from 'react';
import type { EditorProps } from './AlbumForm';

const AlbumForm = lazy(() => import('./AlbumForm').catch(() => ({
  default: ({ onClose }: EditorProps) => <button type="button" className="ticket-status" onClick={onClose}>
    未能载入编辑器，请刷新后重试
  </button>,
})));

export function AlbumEditor(props: EditorProps) {
  return <Suspense fallback={<button type="button" className="ticket-status" onClick={props.onClose}>正在打开，轻点取消</button>}>
    <AlbumForm {...props} />
  </Suspense>;
}
