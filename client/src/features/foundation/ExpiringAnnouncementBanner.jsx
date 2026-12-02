import React from 'react';

const GOLD = '#D4AF37';

/**
 * Time-limited announcement banner for the Angaza Hope Foundation site.
 *
 * Renders nothing once the current date passes `expiresAt` — no manual
 * cleanup needed later, it just disappears on its own after the deadline.
 *
 * Usage (Cohort 1 example):
 *   <ExpiringAnnouncementBanner
 *     expiresAt="2026-12-31T23:59:59+03:00"
 *     eyebrow="COHORT 1 · LEADERSHIP & IMPACT DEVELOPMENT PROGRAMME"
 *     title="Develop Leaders. Serve Communities. Inspire Change."
 *     description="An online program starting January 2027 — graduates will be honored at the Angaza Awards Ceremony."
 *     meta={[
 *       { label: 'Intake', value: 'January 2027' },
 *       { label: 'Application Deadline', value: '31st December 2026' },
 *     ]}
 *     ctaLabel="Apply Here"
 *     ctaHref="https://forms.gle/xqpkLLL4QpwRni7J6"
 *   />
 */
export default function ExpiringAnnouncementBanner({
  expiresAt,
  eyebrow,
  title,
  description,
  meta = [],
  ctaLabel = 'Learn More',
  ctaHref,
}) {
  const now = new Date();
  const expiry = new Date(expiresAt);

  // Once past the deadline, render nothing — the banner disappears on its
  // own with no code change needed later.
  if (Number.isNaN(expiry.getTime()) || now > expiry) {
    return null;
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#111112] via-[#0d0d0e] to-black p-6 sm:p-8">
      <div
        className="absolute -top-12 -right-12 w-48 h-48 rounded-full opacity-20 blur-3xl"
        style={{ backgroundColor: GOLD }}
      />

      <div className="relative flex flex-col gap-4">
        {eyebrow && (
          <span
            className="inline-block self-start text-[10px] font-mono uppercase tracking-widest px-3 py-1 rounded-full border"
            style={{ color: GOLD, borderColor: 'rgba(212,175,55,0.4)' }}
          >
            {eyebrow}
          </span>
        )}

        <h3 className="font-serif font-black text-xl sm:text-2xl text-white leading-snug">
          {title}
        </h3>

        {description && (
          <p className="text-sm text-gray-400 max-w-2xl">{description}</p>
        )}

        {meta.length > 0 && (
          <div className="flex flex-wrap gap-x-8 gap-y-2 mt-1">
            {meta.map((m) => (
              <div key={m.label} className="flex flex-col">
                <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500">{m.label}</span>
                <span className="text-sm text-white font-semibold">{m.value}</span>
              </div>
            ))}
          </div>
        )}

        {ctaHref && (
          <a
            href={ctaHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 self-start mt-2 px-5 py-2.5 rounded-lg text-black text-xs font-bold uppercase tracking-widest font-mono transition-transform hover:scale-[1.02]"
            style={{ backgroundColor: GOLD }}
          >
            {ctaLabel} →
          </a>
        )}
      </div>
    </div>
  );
}
