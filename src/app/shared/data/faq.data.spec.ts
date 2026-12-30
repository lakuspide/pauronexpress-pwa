import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TRANSLATIONS } from '../../core/i18n/translations';
import { FAQ_ENTRIES } from './faq.data';

const indexHtml = readFileSync('src/index.html', 'utf8');

interface JsonLdQuestion {
  readonly '@type': string;
  readonly name: string;
  readonly acceptedAnswer: { readonly '@type': string; readonly text: string };
}

interface JsonLdOffer {
  readonly name: string;
  readonly description?: string;
  readonly price?: string;
  readonly priceSpecification?: { readonly price?: string };
}

interface JsonLdAggregateRating {
  readonly ratingValue?: string;
  readonly reviewCount?: number;
}

interface JsonLdNode {
  readonly '@type': string;
  readonly areaServed?: readonly { readonly name?: string }[];
  readonly offers?: readonly JsonLdOffer[];
  readonly mainEntity?: readonly JsonLdQuestion[];
  readonly aggregateRating?: JsonLdAggregateRating;
  readonly review?: readonly { readonly reviewBody?: string }[];
}

function readJsonLdGraph(): readonly JsonLdNode[] {
  const match = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(indexHtml);
  expect(match).not.toBeNull();
  const parsed = JSON.parse(match?.[1] ?? '{}') as { '@graph'?: readonly JsonLdNode[] };
  return parsed['@graph'] ?? [];
}

describe('Help FAQ and index.html structured data coherence', () => {
  it('provides every FAQ entry in ES, CA and EN', () => {
    for (const entry of FAQ_ENTRIES) {
      expect(TRANSLATIONS.es[entry.questionKey]).toBeTruthy();
      expect(TRANSLATIONS.ca[entry.questionKey]).toBeTruthy();
      expect(TRANSLATIONS.en[entry.questionKey]).toBeTruthy();
      expect(TRANSLATIONS.ca[entry.answerKey]).toBeTruthy();
      expect(TRANSLATIONS.en[entry.answerKey]).toBeTruthy();
    }
  });

  it('keeps FAQPage JSON-LD questions and answers identical to Help ES copy', () => {
    const faqPage = readJsonLdGraph().find((node) => node['@type'] === 'FAQPage');
    expect(faqPage).toBeTruthy();
    const questions = faqPage?.mainEntity ?? [];
    expect(questions).toHaveLength(FAQ_ENTRIES.length);
    FAQ_ENTRIES.forEach((entry, index) => {
      expect(questions[index]?.name).toBe(TRANSLATIONS.es[entry.questionKey]);
      expect(questions[index]?.acceptedAnswer.text).toBe(TRANSLATIONS.es[entry.answerKey]);
    });
  });

  it('clarifies pet and plant transport with special treatment in every language', () => {
    expect(TRANSLATIONS.es['help.faq.q7']).toContain('mascotas y plantas');
    expect(TRANSLATIONS.es['help.faq.a7']).toContain('tratamiento especial');
    expect(TRANSLATIONS.ca['help.faq.a7']).toContain('tractament especial');
    expect(TRANSLATIONS.en['help.faq.a7']).toContain('special treatment');
  });

  it('publishes MovingCompany, Service by zone without Canarias, and real 3-review AggregateRating', () => {
    const graph = readJsonLdGraph();
    const company = graph.find((node) => node['@type'] === 'MovingCompany');
    const service = graph.find((node) => node['@type'] === 'Service');
    expect(company).toBeTruthy();
    expect(service).toBeTruthy();

    expect(company?.aggregateRating?.ratingValue).toBe('5.0');
    expect(company?.aggregateRating?.reviewCount).toBe(3);
    expect(company?.review).toHaveLength(3);

    const serviceAreas = (service?.areaServed ?? []).map((area) => area.name ?? '');
    expect(serviceAreas.join(' ')).toContain('Catalunya');
    expect(serviceAreas.join(' ')).toContain('Península');
    expect(serviceAreas.join(' ')).toContain('Balears');
    expect(serviceAreas.join(' ')).not.toMatch(/canarias/i);

    const offerTexts = (service?.offers ?? [])
      .map((offer) => [offer.name, offer.description ?? '', offer.price ?? '', offer.priceSpecification?.price ?? ''].join(' '))
      .join(' | ');
    expect(offerTexts).toContain('1,13');
    expect(offerTexts).toContain('0,79');
    expect(offerTexts).toContain('0,69');
    expect(offerTexts).toContain('Baleares con ferry');
    expect(offerTexts).toContain('contacto directo');
    expect(offerTexts).toContain('Plataforma elevadora');
    expect(indexHtml).not.toContain('1.090');
    expect(indexHtml).not.toContain('€170');
    expect(indexHtml).not.toMatch(/"price":\s*"170"|"price":\s*"1090"/);

    expect(indexHtml).toContain('aggregateRating');
    expect(indexHtml).not.toMatch(/\bIVA\b|\bVAT\b/);
  });

  it('keeps the required SEO/GEO copy in the document head', () => {
    const headText = indexHtml.toLowerCase();
    expect(headText).toContain('mudanzas en catalunya');
    expect(headText).toContain('transporte exclusivo y exprés desde barcelona');
    expect(headText).toContain('zona 1');
    expect(headText).toContain('zona 2');
    expect(headText).toContain('baleares con ferry (cp 07xxx)');
    expect(headText).toContain('plataforma elevadora opcional');
    expect(headText).not.toContain('1.090');
    expect(headText).not.toContain('desde 170 €');
  });
});
