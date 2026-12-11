import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitPropertyInquiry } from '../services/firestoreService';
import { buildWhatsAppHref } from '../utils/formatters';
import { validateInquiryInput } from '../utils/validation';

export const ContactPage: React.FC = () => {
  const { siteContent, firebaseUser, userProfile, pushToast } = useApp();

  const [inquiryType, setInquiryType] = useState<'Consultation' | 'Valuation' | 'General'>(
    'Consultation',
  );
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setName((prev) => prev || userProfile.displayName || '');
      setEmail((prev) => prev || userProfile.email || '');
      setPhone((prev) => prev || userProfile.phone || '');
    }
  }, [userProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateInquiryInput({ name, phone, email, message });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await submitPropertyInquiry({
        inquiryType,
        submitterUid: firebaseUser?.uid,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      setSent(true);
      setMessage('');
      pushToast('Consultation request sent to Taqwa Realtor Ltd.', 'success');
    } catch {
      pushToast('Unable to send message right now. Please contact us via WhatsApp.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F3ED] pt-[142px] sm:pt-[152px] lg:pt-[116px] pb-20 text-[#18221B]">
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#B99B65]">
            Private Advisory Desk
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium sm:text-5xl">
            Contact {siteContent.companyName}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#14243D]/75">
            Connect with our Dhaka advisory specialists for residential acquisitions, corporate
            leasing, property valuation, or advertising guidance.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Office Directory */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-xl bg-[#102B2B] p-7 text-[#F5F3ED]">
              <p className="text-xs uppercase tracking-[0.2em] text-[#B99B65]">Dhaka Office</p>
              <h2 className="mt-1 font-serif text-2xl font-medium">Gulshan Advisory Suite</h2>

              <div className="mt-6 space-y-4 text-sm text-[#F5F3ED]/85">
                <p className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B99B65]" />
                  <span>{siteContent.officeAddress}</span>
                </p>
                <p className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-[#B99B65]" />
                  <span>{siteContent.phone}</span>
                </p>
                <p className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-[#B99B65]" />
                  <span>{siteContent.email}</span>
                </p>
                <p className="flex items-center gap-3">
                  <Clock className="h-4 w-4 shrink-0 text-[#B99B65]" />
                  <span>Saturday – Thursday · 9:30 AM – 7:00 PM (Asia/Dhaka)</span>
                </p>
              </div>

              <div className="mt-7 pt-5 border-t border-white/12">
                <a
                  href={buildWhatsAppHref(
                    siteContent.whatsapp,
                    'Hello Taqwa Realtor Ltd., I would like to schedule a property consultation in Dhaka.',
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#B99B65] py-3 text-xs font-semibold text-[#102B2B] hover:bg-[#c8aa74] transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Message on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          {/* Consultation Form */}
          <div className="lg:col-span-7 rounded-xl border border-[#102B2B]/12 bg-white p-7 sm:p-9">
            {sent ? (
              <div className="py-12 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-[#102B2B]" />
                <h2 className="mt-3 font-serif text-3xl font-medium">Consultation Scheduled</h2>
                <p className="mt-2 text-sm text-[#14243D]/75">
                  Thank you for contacting Taqwa Realtor Ltd. An advisor will respond shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-6 rounded-lg bg-[#102B2B] px-5 py-2.5 text-xs font-semibold text-[#F5F3ED]"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="flex flex-wrap gap-2">
                  {(['Consultation', 'Valuation', 'General'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setInquiryType(t)}
                      className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                        inquiryType === t
                          ? 'bg-[#102B2B] text-[#F5F3ED]'
                          : 'border border-[#102B2B]/15 text-[#102B2B]'
                      }`}
                    >
                      {t === 'Valuation' ? 'Property Valuation' : `${t} Inquiry`}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="c-name" className="block text-xs font-medium mb-1">
                      Full Name *
                    </label>
                    <input
                      id="c-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                    />
                    {errors.name && <p className="mt-1 text-xs text-red-700">{errors.name}</p>}
                  </div>
                  <div>
                    <label htmlFor="c-phone" className="block text-xs font-medium mb-1">
                      Phone / WhatsApp *
                    </label>
                    <input
                      id="c-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880 1711-000000"
                      className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                    />
                    {errors.phone && <p className="mt-1 text-xs text-red-700">{errors.phone}</p>}
                  </div>
                </div>

                <div>
                  <label htmlFor="c-email" className="block text-xs font-medium mb-1">
                    Email Address *
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                  />
                  {errors.email && <p className="mt-1 text-xs text-red-700">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="c-msg" className="block text-xs font-medium mb-1">
                    How can we assist you? *
                  </label>
                  <textarea
                    id="c-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share preferred Dhaka neighborhoods, target BDT budget, or property details..."
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                  />
                  {errors.message && <p className="mt-1 text-xs text-red-700">{errors.message}</p>}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#102B2B] px-6 py-3 text-xs font-semibold text-[#F5F3ED] hover:bg-[#14243D] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Send Consultation Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
