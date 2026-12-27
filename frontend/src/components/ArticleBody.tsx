// 正文渲染 + 图片 Lightbox：正文 HTML 由后端 ArticleMedia 生成，
// 图片以 button[data-lightbox] 形式存在，点击进入全屏查看器（支持左右切换与滑动）。

import { memo, useState } from 'react';
import AlbumLightbox from './AlbumLightbox';

interface LightboxImage {
  url: string;
  thumbnail: HTMLImageElement | null;
  caption?: string;
}

const Markup = memo(function Markup({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
});

export default function ArticleBody({ html, group, title }: { html: string; group: string; title: string }) {
  const [viewer, setViewer] = useState<{ images: LightboxImage[]; index: number } | null>(null);

  const onClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest?.('[data-lightbox]') as HTMLElement | null;
    if (!target || target.dataset.lightbox !== group) return;
    event.preventDefault();

    const container = event.currentTarget;
    const buttons = Array.from(container.querySelectorAll<HTMLElement>(`[data-lightbox="${group}"]`));
    const images = buttons.map((button) => ({
      url: button.dataset.full ?? '',
      thumbnail: button.querySelector('img'),
      caption: button.dataset.caption,
    }));
    const index = buttons.indexOf(target);

    setViewer({ images, index: Math.max(0, index) });
  };

  return (
    <div className="article-body" onClick={onClick}>
      <Markup html={html} />
      {viewer ? (
        <AlbumLightbox
          photos={viewer.images}
          index={viewer.index}
          title={title}
          thumbnail={item => item.thumbnail}
          onClose={() => setViewer(null)}
          onIndex={(index) => setViewer((state) => (state ? { ...state, index } : state))}
        />
      ) : null}
    </div>
  );
}
