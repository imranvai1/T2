import React, { useState } from 'react';
import { ArrowRight, ChevronDown, Compass, MapPin, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IMG_BARIDHARA } from '../data/seedData';

export const AboutPage: React.FC = () => {
  const { siteContent, navigate } = useApp();
  const [openFaq, setOpenFaq] = useState<string | null>(siteContent.faqs[0]?.id || null);

  return (
    <div className="min-h-screen bg-[#F5F3ED] pt-[142px] sm:pt-[152px] lg:pt-[116px] pb-20 text-[#18221B]">
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#B99B65]">
              About {siteContent.companyName}
            </p>
            <h1 className="font-serif text-4xl font-medium leading-tight sm:text-5xl">
              {siteContent.tagline}
            </h1>
            <p className="text-base leading-relaxed text-[#18221B]/80">
              Headquartered in Dhaka, Bangladesh, Taqwa Realtor Ltd. bridges architectural
              curation, verified transaction governance, and interactive neighborhood mapping for
              private homeowners, corporate tenants, and international investors.
            </p>
            <p className="text-sm leading-relaxed text-[#14243D]/75">
              Every residence and commercial floor presented through our platform undergoes
              structured vetting—combining neighborhood price intelligence in BDT, deed
              verification checks, and personalized advisory support from initial inquiry to handover.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/properties')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#102B2B] px-5 py-3 text-xs font-semibold text-[#F5F3ED] hover:bg-[#14243D]"
              >
                <span>Explore Portfolio</span>
                <ArrowRight className="h-4 w-4 text-[#B99B65]" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#102B2B]/20 bg-white px-5 py-3 text-xs font-semibold text-[#102B2B] hover:border-[#B99B65]"
              >
                <span>Schedule Consultation</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-[#102B2B]/15 bg-[#102B2B]">
              <img
                src={IMG_BARIDHARA}
                alt="Architectural interior curated by Taqwa Realtor Ltd."
                referrerPolicy="no-referrer"
                className="h-[420px] w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Governance Pillars */}
        <div className="mt-20 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: 'Verified Listing Governance',
              desc: 'User-submitted property advertisements pass through mandatory administrative verification before appearing in public search results.',
            },
            {
              icon: Compass,
              title: 'Dhaka Micro-Market Mastery',
              desc: 'Deep neighborhood intelligence spanning Gulshan, Banani, Baridhara, Bashundhara, Dhanmondi, Uttara, Mirpur, Mohammadpur, and Niketon.',
            },
            {
              icon: MapPin,
              title: 'Interactive Dhaka Mapping',
              desc: 'Live Google Maps pinpointing, scaled floor-plan schematics, and architectural photography empower local and overseas buyers to inspect neighborhoods with clarity.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-xl border border-[#102B2B]/12 bg-white p-7"
              >
                <Icon className="h-6 w-6 text-[#B99B65]" />
                <h2 className="mt-4 font-serif text-2xl font-medium">{card.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#14243D]/75">{card.desc}</p>
              </div>
            );
          })}
        </div>

        {/* FAQs */}
        <div className="mt-20 mx-auto max-w-3xl">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B99B65]">
              Client Questions
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {siteContent.faqs.map((faq) => {
              const isOpen = openFaq === faq.id;
              return (
                <div
                  key={faq.id}
                  className="rounded-xl border border-[#102B2B]/12 bg-white overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-serif text-lg font-medium text-[#102B2B] cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#B99B65] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#102B2B]/8 px-6 py-4 text-sm leading-relaxed text-[#14243D]/80">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
