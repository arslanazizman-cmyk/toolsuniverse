import { useState } from 'react';
import { AlertCircle, CheckCircle2, Mail, Send } from 'lucide-react';

interface FormErrors {
  fullName?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export function ContactPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (!fullName.trim()) next.fullName = 'Please enter your full name.';
    if (!email.trim()) next.email = 'Please enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!subject.trim()) next.subject = 'Please enter a subject.';
    if (!message.trim() || message.trim().length < 10) {
      next.message = 'Please enter a message of at least 10 characters.';
    }
    return next;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setSubmitted(true);
  }

  const inputClass = (hasErr: boolean) =>
    `w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#1A1A1A] transition-colors focus:outline-none focus:ring-2 focus:ring-[#D71920]/15 ${
      hasErr ? 'border-[#D71920]' : 'border-[#DCDCDC] focus:border-[#D71920]'
    }`;

  return (
    <div className="bg-white">
      <section className="border-b border-[#E5E5E5] bg-[#FAFAFA]">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#1A1A1A] sm:text-4xl">
            Get in Touch
          </h1>
          <p className="mt-3 max-w-2xl text-base text-[#595959]">
            Have a question, suggestion or technical issue? We would love to hear from you.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl bg-[#F5F5F5] p-6">
            <div className="flex items-center gap-2.5 text-[#D71920]">
              <Mail className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-[#1A1A1A]">Contact Email</h2>
            </div>
            <p className="mt-2 text-sm text-[#595959]">support@toolsuniverse.example</p>
            <p className="mt-3 text-xs leading-relaxed text-[#595959]">
              Replace this placeholder with your published support email before launching publicly.
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 text-sm text-[#595959]">
            <h3 className="font-semibold text-[#1A1A1A]">Reporting a Tool Issue</h3>
            <p className="mt-2 leading-relaxed">
              Mention the tool name, file format, and browser you are using so we can reproduce and fix the issue quickly.
            </p>
          </div>
        </div>

        <div className="lg:col-span-8">
          {submitted ? (
            <div
              role="status"
              className="rounded-2xl border border-[#16A34A]/30 bg-[#F0FDF4] p-8"
            >
              <div className="flex items-center gap-2.5 text-[#166534]">
                <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold">Message Received</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#166534]/90">
                Thank you, <strong>{fullName}</strong>. Your inquiry regarding “{subject}” has been recorded in this session. Note: connect a mail relay or form endpoint when deploying to deliver submissions to your inbox.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setFullName('');
                  setEmail('');
                  setSubject('');
                  setMessage('');
                  setErrors({});
                }}
                className="mt-5 min-h-[42px] rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white hover:bg-[#A50F17]"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-2xl border border-[#E5E5E5] bg-white p-6 sm:p-8">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Morgan"
                    className={inputClass(Boolean(errors.fullName))}
                  />
                  {errors.fullName && (
                    <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-[#A50F17]">
                      <AlertCircle className="h-3.5 w-3.5" /> {errors.fullName}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="contact-email" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={inputClass(Boolean(errors.email))}
                  />
                  {errors.email && (
                    <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-[#A50F17]">
                      <AlertCircle className="h-3.5 w-3.5" /> {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Feature request or technical issue"
                  className={inputClass(Boolean(errors.subject))}
                />
                {errors.subject && (
                  <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-[#A50F17]">
                    <AlertCircle className="h-3.5 w-3.5" /> {errors.subject}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="contact-message" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">
                  Your Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us how we can help..."
                  className={inputClass(Boolean(errors.message))}
                />
                {errors.message && (
                  <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-[#A50F17]">
                    <AlertCircle className="h-3.5 w-3.5" /> {errors.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#D71920] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Submit Message
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
