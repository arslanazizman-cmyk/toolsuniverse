export function LegalPage({ type }: { type: 'privacy' | 'terms' | 'disclaimer' }) {
  const content = {
    privacy: {
      title: 'Privacy Policy',
      paragraphs: [
        'Tools Universe respects user privacy. We aim to collect only the information necessary to operate our services, improve website performance and respond to user requests.',
        'Uploaded files must be handled securely and deleted according to the relevant tool’s retention policy.',
        'In this browser-based application, supported file conversions, image edits, text utilities, calculators, and developer tools execute directly inside your local browser memory. Closing or refreshing the browser tab discards processed files from memory.',
        'We do not claim that uploaded files are automatically deleted from external servers unless server-side deletion functionality has been implemented.',
      ],
    },
    terms: {
      title: 'Terms and Conditions',
      paragraphs: [
        'By accessing Tools Universe, you agree to use the website responsibly and legally.',
        'Users must not upload illegal, harmful or unauthorized content. Tools Universe may update, modify or discontinue features when necessary.',
        'Users are responsible for maintaining copies of important original files.',
      ],
    },
    disclaimer: {
      title: 'Disclaimer',
      paragraphs: [
        'Tools Universe provides online utilities for general productivity purposes. Although we aim to provide accurate results, users should verify important calculations, conversions and generated documents before relying on them.',
        'Currency reference rates, grammar suggestions, and similarity percentages are provided as informational helpers and should not replace official financial, legal, academic, or editorial review.',
      ],
    },
  }[type];

  return (
    <div className="bg-white">
      <section className="border-b border-[#E5E5E5] bg-[#FAFAFA]">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#1A1A1A] sm:text-4xl">
            {content.title}
          </h1>
          <p className="mt-2 text-sm text-[#595959]">Tools Universe · Effective 2026</p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl space-y-5 px-4 py-14 text-base leading-relaxed text-[#333333] sm:px-6 lg:px-8">
        {content.paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </section>
    </div>
  );
}
