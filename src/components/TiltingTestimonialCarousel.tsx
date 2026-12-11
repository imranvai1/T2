import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Quote } from 'lucide-react';
import type { TestimonialItem } from '../types/realEstate';

interface TiltingCardProps {
  item: TestimonialItem;
}

const TiltingTestimonialCard: React.FC<TiltingCardProps> = ({ item }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 8, ry: px * 10 });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className="flex h-full flex-col justify-between rounded-xl border border-[#102B2B]/12 bg-white p-7 shadow-xs"
    >
      <div>
        <Quote className="h-6 w-6 text-[#B99B65]" aria-hidden="true" />
        <p className="mt-4 font-serif text-xl leading-relaxed text-[#102B2B]">
          “{item.quote}”
        </p>
      </div>

      <div className="mt-6 border-t border-[#102B2B]/10 pt-4">
        <p className="text-xs font-semibold text-[#B99B65]">{item.outcome}</p>
        <p className="mt-1.5 text-sm font-semibold text-[#102B2B]">{item.name}</p>
        <p className="text-xs text-[#87958D]">
          {item.role} · {item.organization} · {item.location}
        </p>
      </div>
    </div>
  );
};

export const TiltingTestimonialCarousel: React.FC<{ testimonials: TestimonialItem[] }> = ({
  testimonials,
}) => {
  const [offset, setOffset] = useState(0);
  if (testimonials.length === 0) return null;

  const prev = () => setOffset((o) => (o - 1 + testimonials.length) % testimonials.length);
  const next = () => setOffset((o) => (o + 1) % testimonials.length);

  const ordered = [
    ...testimonials.slice(offset),
    ...testimonials.slice(0, offset),
  ].slice(0, 3);

  return (
    <div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {ordered.map((t) => (
          <TiltingTestimonialCard key={t.id} item={t} />
        ))}
      </div>
      {testimonials.length > 1 && (
        <div className="mt-8 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous client review"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#102B2B]/20 bg-white text-[#102B2B] hover:border-[#B99B65] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next client review"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#102B2B]/20 bg-white text-[#102B2B] hover:border-[#B99B65] transition-colors"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
