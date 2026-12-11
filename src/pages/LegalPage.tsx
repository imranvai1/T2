import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const LegalPage: React.FC<{ mode: 'privacy' | 'terms' }> = ({ mode }) => {
  const { navigate, siteContent } = useApp();

  return (
    <div className="min-h-screen bg-[#F5F3ED] pt-[142px] sm:pt-[152px] lg:pt-[116px] pb-20 text-[#102B2B]">
      <div className="mx-auto max-w-3xl px-4 sm:px-8">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#102B2B] hover:text-[#B99B65]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </button>

        <div className="mt-6 rounded-xl border border-[#102B2B]/12 bg-white p-8 sm:p-10 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B99B65]">
              {siteContent.companyName}
            </p>
            <h1 className="mt-2 font-serif text-4xl font-medium">
              {mode === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
            </h1>
          </div>

          {mode === 'privacy' ? (
            <div className="space-y-4 text-sm leading-relaxed text-[#14243D]/80">
              <p>
                {siteContent.companyName} respects your privacy across all residential, commercial,
                and property advertising interactions in Dhaka, Bangladesh.
              </p>
              <p>
                <strong>Information Collected:</strong> When you sign in, save wishlist
                properties, submit an inquiry, or advertise a property, we store your name,
                Bangladesh phone number, email address, and submission records securely in Firebase
                Authentication and Cloud Firestore.
              </p>
              <p>
                <strong>Data Access & Protection:</strong> Private inquiries, ownership documents,
                and user profiles are restricted to the submitting user and authorized Taqwa Realtor
                staff roles enforced by server-side Firestore security rules.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm leading-relaxed text-[#14243D]/80">
              <p>
                <strong>Property Listings & Pricing:</strong> All property prices are quoted in
                Bangladeshi Taka (BDT). Availability status (Available, Sold, Rented) is updated by
                authorized Taqwa Realtor property managers.
              </p>
              <p>
                <strong>Advertise With Us Moderation:</strong> Submitted listings remain in Pending
                review until verified for ownership authorization, accurate photography, and package
                activation. {siteContent.companyName} reserves the right to request corrections or
                decline incomplete submissions.
              </p>
              <p>
                <strong>Sample Directory Notice:</strong> Properties labeled as Sample Showcase
                illustrate architectural capabilities until live inventory is populated.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
