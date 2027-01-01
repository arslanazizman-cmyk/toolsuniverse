import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { WHY_CHOOSE_ITEMS } from '../data/toolsCatalog';
import { ToolIcon } from '../components/ToolIcons';
import { navigateTo } from '../utils/router';
import aboutStudioImg from '../assets/images/about_studio_minimal.webp';

export function AboutPage() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="bg-white">
      <section className="border-b border-[#E5E5E5] bg-[#FAFAFA]">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#1A1A1A] sm:text-4xl">
            About Tools Universe – Free Online Digital Tools
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#595959]">
            Tools Universe brings free online PDF converters, image compressors, editable document tools, text utilities, calculators, and developer tools together in one fast, privacy-focused browser platform.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-4 text-sm leading-relaxed text-[#595959] sm:text-base">
            <p>
              Our mission is to help students, professionals, creators, and businesses convert PDF to Word, edit Excel and PowerPoint files, resize images, check word counts, and run accurate online calculations without installing desktop software.
            </p>
            <p>
              Every supported file tool processes your documents directly inside your web browser session, giving you quick downloads, live post-conversion editing, and reliable privacy on both mobile and desktop.
            </p>
          </div>
          <div className="lg:col-span-6">
            {imgFailed ? (
              <div className="flex aspect-video items-center justify-center rounded-2xl bg-[#F5F5F5] text-sm text-[#595959]">
                Tools Universe Studio
              </div>
            ) : (
              <img
                src={aboutStudioImg}
                alt="Bright minimalist desk showcasing Tools Universe online PDF, image, and document utilities"
                width={880}
                height={491}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="aspect-video w-full rounded-2xl border border-[#E5E5E5] object-cover"
              />
            )}
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="rounded-xl bg-[#F5F5F5] p-6">
            <h2 className="font-display text-lg font-bold text-[#D71920]">Our Mission</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#333333]">
              To simplify digital work by providing accessible, efficient and easy-to-use online tools.
            </p>
          </div>
          <div className="rounded-xl bg-[#F5F5F5] p-6">
            <h2 className="font-display text-lg font-bold text-[#D71920]">Our Vision</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#333333]">
              To become a trusted destination for digital utilities worldwide.
            </p>
          </div>
        </div>

        <div className="mt-14 border-t border-[#E5E5E5] pt-10">
          <h2 className="font-display text-2xl font-bold text-[#1A1A1A]">Why Choose Tools Universe?</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_CHOOSE_ITEMS.map((item) => (
              <div key={item.title} className="space-y-2">
                <div className="flex items-center gap-2 text-[#D71920]">
                  <ToolIcon name={item.icon} className="h-5 w-5" />
                  <h3 className="font-display text-base font-bold text-[#1A1A1A]">{item.title}</h3>
                </div>
                <p className="text-sm leading-relaxed text-[#595959]">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigateTo('/tools')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D71920] px-6 text-sm font-semibold text-white hover:bg-[#A50F17]"
          >
            Explore All Tools
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navigateTo('/contact')}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#DCDCDC] bg-white px-6 text-sm font-semibold text-[#1A1A1A] hover:border-[#D71920]"
          >
            Contact Us
          </button>
        </div>
      </section>
    </div>
  );
}
