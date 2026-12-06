import { useEffect, useState } from 'react';
import { LogoEmblem } from './Logo';

export function InitialSplashLoader() {
  const [fading, setFading] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 620);
    const hideTimer = setTimeout(() => setVisible(false), 960);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Loading RJ Shoes"
      className={`fixed inset-0 z-[100] bg-[#0B0B0E] flex flex-col items-center justify-center px-6 transition-all duration-300 ease-out no-print ${
        fading ? 'opacity-0 scale-[1.015] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <div
        aria-hidden="true"
        className="absolute w-72 h-72 rounded-full bg-[#C49A3A]/12 blur-3xl pointer-events-none"
      />

      <div className="relative w-24 h-24 flex items-center justify-center">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-[#C49A3A]/20 border-t-[#C49A3A] animate-rj-spin"
        />
        <div
          aria-hidden="true"
          className="absolute inset-2 rounded-full border border-dashed border-[#F3DF98]/25 border-b-[#C49A3A] animate-rj-spin-reverse"
        />
        <LogoEmblem className="w-14 h-14 animate-rj-float" />
      </div>

      <div className="mt-5 text-center space-y-1">
        <p className="font-display text-2xl font-bold tracking-wider rj-gold-text">
          RJ SHOES
        </p>
        <p className="text-[11px] tracking-[0.26em] uppercase text-[#E7CFA0]/80 font-medium">
          Fashion bhi, Aaram bhi
        </p>
      </div>

      <div className="mt-6 w-44 h-[3px] rounded-full bg-zinc-800 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-[#C49A3A] via-[#F3DF98] to-[#C49A3A] animate-rj-bar" />
      </div>
    </div>
  );
}

export function PageLoader({
  label = 'Loading...',
  dark = false,
}: {
  label?: string;
  dark?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center py-16 px-4 ${
        dark ? 'min-h-screen bg-[#0B0B0E] text-white' : 'min-h-[260px] text-zinc-700'
      }`}
    >
      <div className="relative w-18 h-18 flex items-center justify-center">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-[#C49A3A]/25 border-t-[#C49A3A] animate-rj-spin"
        />
        <LogoEmblem className="w-10 h-10" />
      </div>
      <p className={`mt-4 text-[11px] font-bold tracking-[0.2em] uppercase ${dark ? 'text-[#E7CFA0]' : 'text-zinc-500'}`}>
        {label}
      </p>
    </div>
  );
}

export function CategoryCardSkeleton() {
  return (
    <div className="space-y-2.5">
      <div className="w-full aspect-[4/3] rounded-2xl rj-shimmer" />
      <div className="h-4 w-2/3 rounded rj-shimmer" />
      <div className="h-3 w-1/2 rounded rj-shimmer" />
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col space-y-3">
      <div className="aspect-[4/3] rounded-2xl rj-shimmer" />
      <div className="space-y-2">
        <div className="h-3 w-1/3 rounded rj-shimmer" />
        <div className="h-4 w-4/5 rounded rj-shimmer" />
        <div className="h-4 w-1/2 rounded rj-shimmer" />
      </div>
    </div>
  );
}
