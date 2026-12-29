import { lazy, Suspense, type ComponentProps } from 'react';
import { PaperWait } from './PaperWait';

type Props = ComponentProps<typeof import('./AlbumLightbox').default>;

const AlbumLightbox = lazy(() => import('./AlbumLightbox').catch(() => ({
  default: ({ onClose }: Props) => <PaperWait label="预览暂未载入" close={onClose} failed />,
})));

export function LazyLightbox(props: Props) {
  return <Suspense fallback={<PaperWait label="正在取照片…" close={props.onClose} />}>
    <AlbumLightbox {...props} />
  </Suspense>;
}
