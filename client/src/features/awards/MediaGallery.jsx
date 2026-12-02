import React, { useState } from 'react';

const GOLD = '#D4AF37';

/**
 * Modern media gallery for the Angaza Awards public site.
 *
 * Usage:
 *   <MediaGallery
 *     items={[
 *       { src: '/media/gala-2026-01.jpg', caption: 'Gala Night — Red Carpet', category: 'Gala' },
 *       { src: '/media/gala-2026-02.jpg', caption: 'Winners on Stage', category: 'Gala' },
 *     ]}
 *   />
 *
 * Until real photos are wired in, pass items with no `src` (or omit items
 * entirely) and it falls back to a tasteful placeholder card instead of a
 * broken image icon.
 */
export default function MediaGallery({
  items = [],
  title = 'Media Highlights Showcase',
  subtitle = 'Archived documentation and presentation captures.',
}) {
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [filter, setFilter] = useState('');

  const categories = Array.from(
    new Set(items.map((i) => i.category).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));

  const visibleItems = filter ? items.filter((i) => i.category === filter) : items;

  const openLightbox = (i) => setLightboxIndex(i);
  const closeLightbox = () => setLightboxIndex(null);
  const showPrev = (e) => {
    e.stopPropagation();
    setLightboxIndex((i) => (i - 1 + visibleItems.length) % visibleItems.length);
  };
  const showNext = (e) => {
    e.stopPropagation();
    setLightboxIndex((i) => (i + 1) % visibleItems.length);
  };

  return (
    <section className="rounded-2xl border border-gray-800 bg-black/40 p-6 sm:p-8">
      <div className="flex flex-col gap-1 mb-6">
        <h2 className="font-serif font-black text-2xl text-white uppercase tracking-wide">
          {title}
        </h2>
        <p className="text-sm text-gray-400">{subtitle}</p>
      </div>

      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setFilter('')}
            className={`text-[10px] font-mono uppercase tracking-wider px-3 py-1.5 rounded-full border transition-colors ${
              filter === ''
                ? 'bg-[#D4AF37] text-black border-transparent'
                : 'bg-transparent text-gray-400 border-gray-800 hover:border-gray-600'
            }`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={`text-[10px] font-mono uppercase tracking-wider px-3 py-1.5 rounded-full border transition-colors ${
                filter === c
                  ? 'bg-[#D4AF37] text-black border-transparent'
                  : 'bg-transparent text-gray-400 border-gray-800 hover:border-gray-600'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {visibleItems.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {visibleItems.map((item, i) => (
            <GalleryTile key={item.src || i} item={item} onClick={() => openLightbox(i)} />
          ))}
        </div>
      )}

      {lightboxIndex !== null && visibleItems[lightboxIndex] && (
        <Lightbox
          item={visibleItems[lightboxIndex]}
          onClose={closeLightbox}
          onPrev={showPrev}
          onNext={showNext}
          hasMultiple={visibleItems.length > 1}
        />
      )}
    </section>
  );
}

function GalleryTile({ item, onClick }) {
  const [errored, setErrored] = useState(false);
  const hasImage = Boolean(item.src) && !errored;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative aspect-square rounded-xl overflow-hidden border border-gray-800 bg-[#0d0d0e] text-left focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/60"
    >
      {hasImage ? (
        <img
          src={item.src}
          alt={item.caption || 'Angaza Awards media'}
          loading="lazy"
          onError={() => setErrored(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <PlaceholderTile label={item.caption} />
      )}

      {item.caption && hasImage && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-3 translate-y-1 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
          <span className="text-[11px] text-white font-medium line-clamp-2">{item.caption}</span>
        </div>
      )}

      {hasImage && (
        <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 border border-white/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <ZoomIcon />
        </div>
      )}
    </button>
  );
}

function PlaceholderTile({ label }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-gray-600">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="8.5" cy="10" r="1.5" fill="currentColor" stroke="none" />
        <path d="M21 16l-5.5-5.5a2 2 0 0 0-2.8 0L5 18" />
      </svg>
      <span className="text-[10px] font-mono uppercase tracking-wider text-gray-600 text-center px-2">
        {label || 'Photo coming soon'}
      </span>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 border border-dashed border-gray-800 rounded-xl">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="1.3">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="8.5" cy="10" r="1.5" fill={GOLD} stroke="none" />
        <path d="M21 16l-5.5-5.5a2 2 0 0 0-2.8 0L5 18" />
      </svg>
      <p className="text-sm text-gray-400">No media uploaded yet.</p>
      <p className="text-xs text-gray-600">Gala and event photos will appear here once added.</p>
    </div>
  );
}

function ZoomIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
      <path d="M11 8v6M8 11h6" />
    </svg>
  );
}

function Lightbox({ item, onClose, onPrev, onNext, hasMultiple }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-gray-300 hover:text-white text-xs font-mono uppercase tracking-wider"
      >
        Close ✕
      </button>

      {hasMultiple && (
        <>
          <button
            onClick={onPrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 border border-white/10 text-white flex items-center justify-center hover:bg-black/80"
          >
            ‹
          </button>
          <button
            onClick={onNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 border border-white/10 text-white flex items-center justify-center hover:bg-black/80"
          >
            ›
          </button>
        </>
      )}

      <div className="max-w-4xl max-h-[85vh] flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
        <img
          src={item.src}
          alt={item.caption || 'Angaza Awards media'}
          className="max-h-[75vh] max-w-full rounded-lg border border-gray-800 object-contain"
        />
        {item.caption && (
          <p className="text-sm text-gray-300 text-center">{item.caption}</p>
        )}
      </div>
    </div>
  );
}
