import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../data/toolsCatalog';
import { navigateTo } from '../utils/router';

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="bg-white">
      <section className="border-b border-[#E5E5E5] bg-[#FAFAFA]">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#1A1A1A] sm:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-3 text-base text-[#595959]">
            Answers about free online PDF and image conversion, editing converted Word and Excel files, mobile support, and browser-based file privacy.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="divide-y divide-[#E5E5E5] rounded-2xl border border-[#E5E5E5] bg-white">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-base font-semibold text-[#1A1A1A] hover:text-[#D71920]"
                >
                  <span>{idx + 1}. {item.question}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#D71920] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm leading-relaxed text-[#595959]">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-10 rounded-xl bg-[#F5F5F5] p-6 text-center">
          <p className="text-sm font-semibold text-[#1A1A1A]">Still have a question?</p>
          <p className="mt-1 text-sm text-[#595959]">
            Send us a note anytime through our Contact Us page.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('/contact')}
            className="mt-4 min-h-[42px] rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white hover:bg-[#A50F17]"
          >
            Contact Us
          </button>
        </div>
      </section>
    </div>
  );
}
