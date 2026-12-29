import { FAQ_ITEMS, getCategoryById, getToolBySlug, TOOLS } from '../data/toolsCatalog';
import type { RouteMatch } from './router';

export interface PageSeoMetadata {
  title: string;
  description: string;
  keywords: string;
  ogType: 'website' | 'article';
  jsonLd: Record<string, unknown>;
}

const SITE_NAME = 'Tools Universe';

export const DEFAULT_TITLE = 'Tools Universe – Free Online PDF, Image & File Converter';
export const DEFAULT_DESCRIPTION =
  'Convert PDF to Word, compress images, edit documents, calculate percentages, and format code free online with Tools Universe. Fast, private, no install.';

/** Keep meta descriptions cleanly within Google's 120–160 character sweet spot. */
export function fitMetaDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 160) return clean;
  const sliced = clean.slice(0, 157);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 100 ? sliced.slice(0, lastSpace) : sliced).replace(/[,.;:]+$/, '')}...`;
}

/** Keep page titles cleanly branded and within Google's 30–60 character sweet spot. */
export function fitPageTitle(primary: string): string {
  const branded = `${primary} | ${SITE_NAME}`;
  if (branded.length <= 60) return branded;
  const compact = `${primary} – ${SITE_NAME}`;
  if (compact.length <= 60) return compact;
  return `${primary.slice(0, 57).trim()}...`;
}

export function getPageSeo(route: RouteMatch): PageSeoMetadata {
  if (route.page === 'tool' && route.slug) {
    const tool = getToolBySlug(route.slug);
    if (tool) {
      const cat = getCategoryById(tool.category);
      const isDocEdit = [
        'pdf-to-word',
        'pdf-to-excel',
        'csv-to-excel',
        'pdf-to-powerpoint',
      ].includes(tool.slug);
      const editPhrase = isDocEdit ? ' Edit the result online before downloading.' : '';
      const rawDesc = `${tool.shortDescription}${editPhrase} Free online browser tool—fast, private, and no install required.`;
      return {
        title: fitPageTitle(`${tool.name} Online Free`),
        description: fitMetaDescription(rawDesc),
        keywords: `${tool.name}, free online ${tool.name}, ${tool.keywords.join(', ')}, ${cat?.name || 'online tools'}, Tools Universe`,
        ogType: 'website',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebApplication',
              name: `${tool.name} – ${SITE_NAME}`,
              applicationCategory: 'UtilitiesApplication',
              operatingSystem: 'All',
              description: fitMetaDescription(rawDesc),
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'USD',
              },
            },
            ...(tool.steps.length > 0
              ? [
                  {
                    '@type': 'HowTo',
                    name: `How to use ${tool.name} online`,
                    step: tool.steps.map((text, idx) => ({
                      '@type': 'HowToStep',
                      position: idx + 1,
                      text,
                    })),
                  },
                ]
              : []),
          ],
        },
      };
    }
  }

  if (route.page === 'tools') {
    const cat = route.category ? getCategoryById(route.category as Parameters<typeof getCategoryById>[0]) : undefined;
    if (cat) {
      return {
        title: fitPageTitle(`Free Online ${cat.name}`),
        description: fitMetaDescription(
          `Browse free online ${cat.name.toLowerCase()} on Tools Universe. ${cat.description} Works directly in your browser with no signup or installation.`,
        ),
        keywords: `${cat.name}, free online ${cat.name.toLowerCase()}, browser utilities, Tools Universe`,
        ogType: 'website',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `${cat.name} – ${SITE_NAME}`,
          description: cat.description,
        },
      };
    }
    return {
      title: fitPageTitle(`All ${TOOLS.length} Free Online Digital Tools`),
      description: fitMetaDescription(
        `Explore ${TOOLS.length} free online PDF converters, image editors, document tools, text utilities, calculators, and developer tools right inside your web browser.`,
      ),
      keywords:
        'free online tools, PDF converter, image compressor, document editor, word counter, online calculator, JSON formatter, QR code generator',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `All Digital Tools – ${SITE_NAME}`,
        description: DEFAULT_DESCRIPTION,
      },
    };
  }

  if (route.page === 'about') {
    return {
      title: fitPageTitle('About Tools Universe – Free Browser Tools'),
      description: fitMetaDescription(
        'Learn how Tools Universe brings fast, free, and privacy-focused PDF converters, image tools, document editors, calculators, and developer utilities together online.',
      ),
      keywords: 'about Tools Universe, free online utilities, privacy-focused file converter, browser tools',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: `About ${SITE_NAME}`,
        description: 'All-in-one platform for free, private, browser-based digital utilities.',
      },
    };
  }

  if (route.page === 'faq') {
    return {
      title: fitPageTitle('FAQ – Free Online Tools & File Privacy'),
      description: fitMetaDescription(
        'Find answers about Tools Universe: free online PDF and image conversion, browser-based file privacy, mobile compatibility, and editing converted documents.',
      ),
      keywords: 'Tools Universe FAQ, free PDF converter questions, online tool privacy, no software install',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    };
  }

  if (route.page === 'contact') {
    return {
      title: fitPageTitle('Contact Support & Feature Feedback'),
      description: fitMetaDescription(
        'Contact Tools Universe with questions, suggestions, or bug reports about our free online PDF converters, image editors, calculators, and web utilities.',
      ),
      keywords: 'contact Tools Universe, tool feedback, report issue, online tools support',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: `Contact ${SITE_NAME}`,
        description: 'Get in touch with Tools Universe support and product team.',
      },
    };
  }

  if (route.page === 'privacy') {
    return {
      title: fitPageTitle('Privacy Policy – Local Browser Processing'),
      description: fitMetaDescription(
        'Read the Tools Universe Privacy Policy. Learn how uploaded PDFs, images, and documents are processed locally in your browser session to protect your privacy.',
      ),
      keywords: 'Tools Universe privacy policy, secure file converter, local browser processing',
      ogType: 'article',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: `Privacy Policy – ${SITE_NAME}`,
      },
    };
  }

  if (route.page === 'terms') {
    return {
      title: fitPageTitle('Terms and Conditions'),
      description: fitMetaDescription(
        'Review the Terms and Conditions for using Tools Universe free online PDF converters, image editors, calculators, text utilities, and developer tools.',
      ),
      keywords: 'Tools Universe terms and conditions, online tools usage policy',
      ogType: 'article',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: `Terms and Conditions – ${SITE_NAME}`,
      },
    };
  }

  if (route.page === 'disclaimer') {
    return {
      title: fitPageTitle('Disclaimer'),
      description: fitMetaDescription(
        'Read the Tools Universe Disclaimer regarding online calculators, file conversions, document editing outputs, and general informational utility results.',
      ),
      keywords: 'Tools Universe disclaimer, online calculator disclaimer, file conversion notice',
      ogType: 'article',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: `Disclaimer – ${SITE_NAME}`,
      },
    };
  }

  // Homepage default
  return {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    keywords:
      'PDF to Word converter, Word to PDF, merge PDF, compress PDF, image compressor, JPG to PNG, free online calculator, JSON formatter, QR code generator, online tools',
    ogType: 'website',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          name: SITE_NAME,
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'All',
          description: DEFAULT_DESCRIPTION,
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
          },
        },
        {
          '@type': 'FAQPage',
          mainEntity: FAQ_ITEMS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
      ],
    },
  };
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyPageSeo(route: RouteMatch) {
  const seo = getPageSeo(route);
  const hashRoute = window.location.hash.startsWith('#/') ? window.location.hash : '';
  const canonicalUrl = `${window.location.origin}${window.location.pathname}${hashRoute}`;

  document.title = seo.title;
  setMetaTag('name', 'description', seo.description);
  setMetaTag('name', 'keywords', seo.keywords);
  setMetaTag('property', 'og:type', seo.ogType);
  setMetaTag('property', 'og:title', seo.title);
  setMetaTag('property', 'og:description', seo.description);
  setMetaTag('property', 'og:site_name', SITE_NAME);
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', seo.title);
  setMetaTag('name', 'twitter:description', seo.description);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);

  let ld = document.querySelector('script[data-tu-jsonld="true"]');
  if (!ld) {
    ld = document.createElement('script');
    ld.setAttribute('type', 'application/ld+json');
    ld.setAttribute('data-tu-jsonld', 'true');
    document.head.appendChild(ld);
  }
  ld.textContent = JSON.stringify(seo.jsonLd);
}
