import React, { useState } from 'react';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TaqwaLogo } from './TaqwaLogo';
import { DEFAULT_FILTERS } from '../utils/propertyFilters';
import { isValidEmail } from '../utils/validation';

export const Footer: React.FC = () => {
  const { currentPath, navigate, siteContent, setFilters, pushToast } = useApp();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  if (currentPath.startsWith('/admin')) return null;

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(newsletterEmail)) {
      pushToast('Please enter a valid email address for the briefing.', 'error');
      return;
    }
    setSubscribed(true);
    setNewsletterEmail('');
    pushToast('Subscribed to Taqwa Realtor Dhaka market briefings.', 'success');
  };

  return (
    <footer className="bg-[#101812] text-[#F5F3ED] border-t border-white/10">
      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Intro */}
          <div className="space-y-4">
            <TaqwaLogo variant="light" showTagline />
            <p className="text-sm leading-relaxed text-[#C5D0C4]">
              Verified homes, flats, commercial floors, and land plots across Dhaka, Bangladesh.
            </p>
            <div className="space-y-2 pt-2 text-xs text-[#C5D0C4]">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B99B65]" />
                <span>{siteContent.officeAddress}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#B99B65]" />
                <span>{siteContent.phone}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#B99B65]" />
                <span>{siteContent.email}</span>
              </p>
            </div>
          </div>

          {/* Quick Navigation */}
          <div>
            <h3 className="font-serif text-lg font-medium text-[#B99B65]">Navigation</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F5F3ED]/80">
              {[
                { label: 'Home', path: '/' },
                { label: 'All Properties', path: '/properties' },
                { label: 'Post an Ad', path: '/advertise' },
                { label: 'About Us', path: '/about' },
                { label: 'Contact Us', path: '/contact' },
                { label: 'My Account', path: '/account' },
              ].map((link) => (
                <li key={link.path}>
                  <button
                    type="button"
                    onClick={() => navigate(link.path)}
                    className="hover:text-[#B99B65] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Property Categories */}
          <div>
            <h3 className="font-serif text-lg font-medium text-[#B99B65]">Categories</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F5F3ED]/80">
              {[
                { label: 'For Sale', patch: { listingType: 'Sale' as const }, path: '/properties?type=sale' },
                { label: 'For Rent', patch: { listingType: 'Rent' as const }, path: '/properties?type=rent' },
                { label: 'Commercial', patch: { category: 'Commercial' as const }, path: '/properties?type=commercial' },
                { label: 'Lands', patch: { category: 'Land' as const }, path: '/properties?type=lands' },
                { label: 'Penthouses', patch: { category: 'Penthouse' as const }, path: '/properties' },
                { label: 'Duplex Homes', patch: { category: 'Duplex' as const }, path: '/properties' },
              ].map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => {
                      setFilters({ ...DEFAULT_FILTERS, ...item.patch });
                      navigate(item.path);
                    }}
                    className="hover:text-[#B99B65] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter & Social */}
          <div>
            <h3 className="font-serif text-lg font-medium text-[#B99B65]">Email Updates</h3>
            <p className="mt-4 text-sm leading-relaxed text-[#F5F3ED]/75">
              Get new Dhaka property listings and updates in your inbox.
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Email address"
                aria-label="Newsletter email address"
                className="w-full rounded-lg border border-[#F5F3ED]/20 bg-white/8 px-3.5 py-2.5 text-sm text-[#F5F3ED] placeholder:text-[#F5F3ED]/45 focus:border-[#B99B65] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Subscribe to newsletter"
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#B99B65] px-3.5 py-2.5 text-[#102B2B] hover:bg-[#c8aa74] transition-colors"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
            {subscribed && (
              <p className="mt-2 text-xs text-[#B99B65]">Thank you for subscribing.</p>
            )}
            <div className="mt-6 flex items-center gap-4 text-xs text-[#F5F3ED]/70">
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#B99B65] transition-colors"
              >
                LinkedIn
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://www.instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#B99B65] transition-colors"
              >
                Instagram
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://www.facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#B99B65] transition-colors"
              >
                Facebook
              </a>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#F5F3ED]/12 pt-8 text-xs text-[#F5F3ED]/60 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Taqwa Realtor Ltd. All rights reserved. Dhaka, Bangladesh.</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('/privacy')}
              className="hover:text-[#F5F3ED] transition-colors"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => navigate('/terms')}
              className="hover:text-[#F5F3ED] transition-colors"
            >
              Terms & Conditions
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
