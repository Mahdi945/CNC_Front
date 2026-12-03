import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { I18n } from './i18n/i18n.service';
import { LANGS, PageKey, SERVICE_AREA, SITE } from './site';

/**
 * Sets title, description, canonical URL, hreflang alternates, Open Graph tags
 * and structured data (JSON-LD) for every page. Runs during prerendering so
 * search engines get complete HTML.
 */
@Injectable({ providedIn: 'root' })
export class Seo {
  private readonly doc = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly i18n = inject(I18n);

  update(page: PageKey, path: string, options: { noindex?: boolean } = {}): void {
    const t = this.i18n.t();
    const lang = this.i18n.lang();
    const texts = t.seo[page];
    const url = (l: string) => `${SITE.url}/${l}${path ? '/' + path : ''}`;
    const image = `${SITE.url}/og-image.jpg`;

    this.title.setTitle(texts.title);
    this.setMeta('name', 'description', texts.description);
    this.setMeta('name', 'robots', options.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
    this.setMeta('property', 'og:type', 'website');
    this.setMeta('property', 'og:site_name', SITE.name);
    this.setMeta('property', 'og:title', texts.title);
    this.setMeta('property', 'og:description', texts.description);
    this.setMeta('property', 'og:url', url(lang));
    this.setMeta('property', 'og:image', image);
    this.setMeta('property', 'og:image:width', '1200');
    this.setMeta('property', 'og:image:height', '630');
    this.setMeta('property', 'og:locale', t.meta.locale);
    this.setMeta('name', 'twitter:card', 'summary_large_image');
    this.setMeta('name', 'twitter:title', texts.title);
    this.setMeta('name', 'twitter:description', texts.description);
    this.setMeta('name', 'twitter:image', image);

    this.doc.head.querySelectorAll('link[data-seo]').forEach((el) => el.remove());
    if (!options.noindex) {
      this.addLink('canonical', url(lang));
      for (const l of LANGS) this.addLink('alternate', url(l), l);
      this.addLink('alternate', url('fr'), 'x-default');
    }
  }

  /** Replaces the JSON-LD block with the given id (or removes it with null). */
  setJsonLd(id: string, data: object | null): void {
    this.doc.getElementById(`ld-${id}`)?.remove();
    if (!data) return;
    const script = this.doc.createElement('script');
    script.type = 'application/ld+json';
    script.id = `ld-${id}`;
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    this.doc.head.appendChild(script);
  }

  /** Structured data describing the business, for Google local results. */
  localBusiness(): object {
    const t = this.i18n.t();
    return {
      '@context': 'https://schema.org',
      '@type': ['LocalBusiness', 'ProfessionalService'],
      '@id': `${SITE.url}/#business`,
      name: SITE.name,
      alternateName: `${SITE.name} — ${SITE.owner}`,
      description: t.seo.home.description,
      url: `${SITE.url}/${this.i18n.lang()}`,
      logo: `${SITE.url}/icons/icon-512.png`,
      image: [`${SITE.url}/og-image.jpg`, `${SITE.url}/images/mongi-bey-portrait-800.webp`],
      telephone: SITE.phone,
      email: SITE.email,
      founder: { '@type': 'Person', name: SITE.owner, image: `${SITE.url}/images/mongi-bey-portrait-800.webp` },
      address: {
        '@type': 'PostalAddress',
        streetAddress: SITE.address.street,
        addressLocality: SITE.address.locality,
        addressRegion: SITE.address.region,
        addressCountry: SITE.address.country,
      },
      geo: { '@type': 'GeoCoordinates', latitude: SITE.address.geo.lat, longitude: SITE.address.geo.lng },
      hasMap: `https://www.google.com/maps/search/?api=1&query=${SITE.address.geo.lat},${SITE.address.geo.lng}`,
      areaServed: [
        { '@type': 'Country', name: 'Tunisia' },
        ...SERVICE_AREA.map((name) => ({ '@type': 'City', name })),
      ],
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: SITE.hours.days.map((d) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d]),
          opens: SITE.hours.opens,
          closes: SITE.hours.closes,
        },
      ],
      knowsLanguage: ['fr', 'ar', 'en'],
      sameAs: [SITE.social.linkedin, SITE.social.facebook],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: t.servicesSection.eyebrow,
        itemListElement: Object.values(t.services).map((s) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: s.title, description: s.short },
        })),
      },
    };
  }

  faq(): object {
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: this.i18n.t().faqSection.items.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    };
  }

  private setMeta(attr: 'name' | 'property', key: string, content: string): void {
    this.meta.updateTag({ [attr]: key, content }, `${attr}="${key}"`);
  }

  private addLink(rel: string, href: string, hreflang?: string): void {
    const link = this.doc.createElement('link');
    link.rel = rel;
    link.href = href;
    if (hreflang) link.hreflang = hreflang;
    link.setAttribute('data-seo', '');
    this.doc.head.appendChild(link);
  }
}
