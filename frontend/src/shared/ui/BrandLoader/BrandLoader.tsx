import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';

interface BrandLoaderProps {
  /** The whole window while the application starts, or the place of one section under the header. */
  area: 'page' | 'section';
}

/** How long the bars of index.html have been moving, in ms; read here, just before React replaces them. */
const alreadyPlayed = Number(
  document.querySelector('.brand-loader__bar')?.getAnimations?.()[0]?.currentTime ?? 0,
);

/** The bars of the logo growing in turn while the data is on its way. The styles are in brand-loader.css. */
export function BrandLoader({ area }: BrandLoaderProps) {
  const { t } = useTranslation();
  // The page loader goes on from where index.html stopped, instead of jumping back to the first bar.
  const bar = {
    className: 'brand-loader__bar',
    style: area === 'page' ? { animationDelay: `${-alreadyPlayed}ms` } : undefined,
  };

  return (
    <div
      className={cn('brand-loader', `brand-loader--${area}`)}
      role="status"
      aria-label={t('common.loading')}
    >
      <div className="brand-loader__bars" aria-hidden="true">
        <span {...bar} />
        <span {...bar} />
        <span {...bar} />
      </div>
    </div>
  );
}
