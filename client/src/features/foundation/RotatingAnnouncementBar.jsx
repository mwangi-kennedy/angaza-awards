import React, { useState, useEffect, useMemo } from 'react';

const ORANGE = '#F2751A';
const ORANGE_LIGHT = '#FFA65C';

/**
 * Rotating announcement bar for the Foundation site header.
 *
 * Pass a list of announcements, each optionally with an `expiresAt` date.
 * Expired announcements drop out of rotation automatically — once Cohort 1
 * passes 31 Dec 2026, it stops appearing and the bar just shows whatever
 * is left (e.g. the gala announcement), with no code change needed.
 *
 * If only one announcement remains active, it displays statically with no
 * rotation. If none are active, the bar renders nothing.
 *
 * Usage:
 *   <RotatingAnnouncementBar
 *     intervalMs={6000}
 *     announcements={[
 *       {
 *         id: 'gala',
 *         badge: 'SAVE THE DATE',
 *         text: 'Angaza Hope Foundation Annual Gala — date to be announced.',
 *         ctaLabel: 'See Event Details',
 *         onCtaClick: goToEventsSection, // or ctaHref="/events"
 *       },
 *       {
 *         id: 'cohort1',
 *         badge: 'LIVE INTAKE',
 *         text: 'Cohort 1: Leadership & Impact Development Programme — applications closing soon.',
 *         ctaLabel: 'Apply Now',
 *         ctaHref: 'https://forms.gle/xqpkLLL4QpwRni7J6',
 *         expiresAt: '2026-12-31T23:59:59+03:00',
 *       },
 *     ]}
 *   />
 */
export default function RotatingAnnouncementBar({ announcements = [], intervalMs = 5000 }) {
  const activeAnnouncements = useMemo(() => {
    const now = new Date();
    return announcements.filter((a) => {
      if (!a.expiresAt) return true;
      const expiry = new Date(a.expiresAt);
      return Number.isNaN(expiry.getTime()) || now <= expiry;
    });
  }, [announcements]);

  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Reset to the first active item whenever the active set changes size
    // (e.g. an announcement just expired), so we never point past the end.
    setIndex(0);
    setVisible(true);
  }, [activeAnnouncements.length]);

  useEffect(() => {
    if (activeAnnouncements.length < 2) return;
    const FADE_MS = 500;
    const t = setInterval(() => {
      // Fade the current message out first, swap content once it's
      // invisible, then fade the next one in — a real crossfade instead
      // of an abrupt content swap.
      setVisible(false);
      setTimeout(() => {
        setIndex((i) => (i + 1) % activeAnnouncements.length);
        setVisible(true);
      }, FADE_MS);
    }, intervalMs);
    return () => clearInterval(t);
  }, [activeAnnouncements.length, intervalMs]);

  if (activeAnnouncements.length === 0) return null;

  const current = activeAnnouncements[index % activeAnnouncements.length];

  return (
    <div
      className="w-full flex items-center justify-center gap-3 px-4 py-2 sm:py-2.5 font-bold tracking-wider text-black text-xs sm:text-sm text-center overflow-hidden relative shadow-md"
      style={{ backgroundImage: `linear-gradient(90deg, ${ORANGE}, ${ORANGE_LIGHT}, ${ORANGE})` }}
    >
      <div
        className="flex items-center gap-2.5 flex-wrap justify-center transition-all ease-in-out"
        style={{
          transitionDuration: '500ms',
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(-4px)',
        }}
      >
        {current.badge && (
          <span className="inline-flex items-center gap-1.5 bg-black text-white px-3 py-1 rounded-lg uppercase text-[10px] sm:text-[11px] font-mono shadow-sm animate-badge-blink">
            <span className="w-1.5 h-1.5 rounded-full bg-white inline-block animate-badge-blink" />
            {current.badge}
          </span>
        )}
        <span className="uppercase">{current.text}</span>
        {current.ctaLabel && (current.ctaHref ? (
          <a
            href={current.ctaHref}
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-black whitespace-nowrap hover:opacity-70 transition-opacity"
          >
            {current.ctaLabel} →
          </a>
        ) : (
          <button
            type="button"
            onClick={current.onCtaClick}
            className="underline font-black whitespace-nowrap hover:opacity-70 transition-opacity"
          >
            {current.ctaLabel} →
          </button>
        ))}
      </div>

      {activeAnnouncements.length > 1 && (
        <div className="absolute right-4 bottom-0.5 flex gap-1.5">
          {activeAnnouncements.map((a, i) => (
            <span
              key={a.id}
              className="w-1.5 h-1.5 rounded-full transition-colors duration-300"
              style={{ backgroundColor: i === index ? '#000' : 'rgba(0,0,0,0.25)' }}
            />
          ))}
        </div>
      )}

      <style>{`
        @keyframes badgeBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        .animate-badge-blink { animation: badgeBlink 1.6s ease-in-out infinite; }
      `}</style>
    </div>
  );
}
