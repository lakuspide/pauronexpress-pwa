import { Injectable, signal } from '@angular/core';
import type { RoutePlace } from '../../core/domain/trip.models';
import {
  isCanariasText,
  normalizeEs,
  resolvePlaceFromText,
  searchLocalPlaces,
} from './catalog.data';

const CATALOG_URL = '/assets/data/spain-places.json';
const DEFAULT_RESULT_LIMIT = 20;
const CATALOG_MAX_BYTES = 1024 * 1024;

type RawPlaceRow = readonly [string, string, string, number, number, string];

interface RawPlaceCatalog {
  readonly provinces: Readonly<Record<string, string>>;
  readonly places: readonly RawPlaceRow[];
}

interface CatalogEntry {
  readonly place: RoutePlace;
  readonly nameKey: string;
  readonly labelKey: string;
  readonly provinceParts: readonly string[];
  readonly provinceKey: string;
  readonly aliasKeys: readonly string[];
  readonly priority: number;
}

const PROVINCE_DISPLAY: Readonly<Record<string, string>> = {
  '01': 'Álava',
  '03': 'Alicante',
  '12': 'Castellón',
  '46': 'Valencia',
};

const PROVINCE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  '07': ['Baleares', 'Islas Baleares'],
  '20': ['Guipúzcoa'],
  '48': ['Vizcaya'],
};

const PLACE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  '01059': ['Vitoria', 'Gasteiz'],
  '03014': ['Alacant'],
  '07026': ['Eivissa'],
  '07032': ['Maó', 'Mahón', 'Menorca'],
  '07040': ['Palma'],
  '15030': ['La Coruña'],
  '17079': ['Gerona'],
  '20069': ['Donostia'],
  '25120': ['Lérida'],
  '32054': ['Orense'],
};

const PRIORITY_IDS: readonly string[] = [
  '08019',
  '28079',
  '46250',
  '50297',
  '41091',
  '29067',
  '48020',
  '07040',
  '07026',
  '07032',
  '15078',
  '36057',
  '03014',
  '30030',
  '17079',
  '43148',
  '25120',
  '20069',
  '18087',
  '47186',
];

const PRIORITY_BY_ID: ReadonlyMap<string, number> = new Map(
  PRIORITY_IDS.map((id, index) => [id, index])
);

const LEADING_ARTICLE = /^(?:l\s+|(?:el|la|los|las|a|o|os|as)\s+)/;
const EXCLUDED_PROVINCE_CODES: ReadonlySet<string> = new Set(['35', '38']);

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function projectToMap(
  lat: number,
  lon: number,
  region: RoutePlace['region']
): { readonly x: number; readonly y: number } {
  let x = 162 + (lon + 3.7038) * 19.2;
  let y = 152 + (40.4168 - lat) * 27.4;
  if (region === 'baleares') {
    x += 38;
    y -= 10;
  }
  return {
    x: Math.round(clamp(x, 42, 366)),
    y: Math.round(clamp(y, 32, 304)),
  };
}

/** Accent-, case- and punctuation-insensitive key used only for catalog matching. */
function normalizeSearchKey(value: string): string {
  return normalizeEs(value)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function stripLeadingArticle(value: string): string {
  return value.replace(LEADING_ARTICLE, '').trim();
}

function queryTerms(raw: string): readonly string[] {
  const key = normalizeSearchKey(raw);
  if (!key) return [];
  const stripped = stripLeadingArticle(key);
  return stripped && stripped !== key ? [key, stripped] : [key];
}

function buildLabel(
  name: string,
  nameKey: string,
  provinceDisplay: string,
  provinceParts: readonly string[]
): string {
  if (provinceParts.includes(nameKey)) return name;
  return `${name}, ${provinceDisplay}`;
}

function containsWholePhrase(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

function isRawPlaceCatalog(value: unknown): value is RawPlaceCatalog {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as { readonly provinces?: unknown; readonly places?: unknown };
  return (
    typeof record.provinces === 'object' &&
    record.provinces !== null &&
    Array.isArray(record.places)
  );
}

/**
 * Lazy catalog of Spanish municipalities and postal codes (Península + Baleares).
 * Data source: INE municipality/postal registry via codecruz/spain-postal-codes
 * (MIT) and ManuelCebreiro/spanish-cities-info coordinates (ISC). Canarias (35/38)
 * is excluded on purpose. The built-in reference list remains as fallback while
 * the asset loads or when it cannot be fetched.
 */
@Injectable({ providedIn: 'root' })
export class PlaceCatalogService {
  private readonly _loaded = signal(false);
  private readonly _entries = signal<readonly CatalogEntry[]>([]);
  private byPostal = new Map<string, RoutePlace[]>();
  private sortedPostalCodes: readonly string[] = [];
  private loadPromise: Promise<void> | null = null;

  readonly loaded = this._loaded.asReadonly();

  /**
   * Starts the one-time lazy load. Safe to call from focus/input handlers;
   * failures keep the local reference fallback active and allow retrying.
   */
  ensureLoaded(): Promise<void> {
    if (this._loaded()) return Promise.resolve();
    if (this.loadPromise) return this.loadPromise;
    if (typeof fetch !== 'function') return Promise.resolve();

    this.loadPromise = this.fetchCatalog()
      .then((payload) => {
        if (payload) this.hydrate(payload);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!this._loaded()) this.loadPromise = null;
      });
    return this.loadPromise;
  }

  search(query: string, limit = DEFAULT_RESULT_LIMIT): readonly RoutePlace[] {
    const raw = query.trim();
    if (raw.length < 2) return [];
    const safeLimit = Math.max(1, limit);
    if (!this._loaded()) return searchLocalPlaces(raw).slice(0, safeLimit);
    if (/^\d+$/.test(raw)) return this.searchPostal(raw, safeLimit);

    const terms = queryTerms(raw);
    if (terms.length === 0) return [];

    const ranked: { readonly entry: CatalogEntry; readonly rank: number }[] = [];
    for (const entry of this._entries()) {
      const rank = this.matchRank(entry, terms);
      if (rank !== Number.POSITIVE_INFINITY) ranked.push({ entry, rank });
    }

    ranked.sort(
      (a, b) =>
        a.rank - b.rank ||
        a.entry.priority - b.entry.priority ||
        a.entry.nameKey.length - b.entry.nameKey.length ||
        a.entry.nameKey.localeCompare(b.entry.nameKey, 'es') ||
        a.entry.place.id.localeCompare(b.entry.place.id)
    );
    return ranked.slice(0, safeLimit).map((item) => item.entry.place);
  }

  resolve(text: string): RoutePlace | null {
    const raw = text.trim();
    if (!raw) return null;
    if (!this._loaded()) return resolvePlaceFromText(raw);
    if (/^\d+$/.test(raw)) {
      return raw.length === 5 ? (this.byPostal.get(raw)?.[0] ?? null) : null;
    }
    if (isCanariasText(raw)) return null;

    const terms = queryTerms(raw);
    if (terms.length === 0) return null;
    const entries = this._entries();

    for (const entry of entries) {
      if (
        terms.includes(entry.nameKey) ||
        terms.includes(entry.labelKey) ||
        entry.aliasKeys.some((alias) => terms.includes(alias))
      ) {
        return entry.place;
      }
    }

    let best: CatalogEntry | null = null;
    for (const entry of entries) {
      if (entry.nameKey.length < 4) continue;
      if (terms.some((term) => containsWholePhrase(term, entry.nameKey))) {
        if (!best || entry.nameKey.length > best.nameKey.length) best = entry;
      }
    }
    return best?.place ?? null;
  }

  private matchRank(entry: CatalogEntry, terms: readonly string[]): number {
    let rank = Number.POSITIVE_INFINITY;
    for (const term of terms) {
      if (entry.nameKey === term || entry.labelKey === term) {
        rank = Math.min(rank, 0);
      } else if (
        entry.nameKey.startsWith(term) ||
        entry.aliasKeys.includes(term) ||
        entry.labelKey.startsWith(term)
      ) {
        rank = Math.min(rank, 1);
      } else if (
        entry.aliasKeys.some((alias) => alias.startsWith(term)) ||
        entry.nameKey.includes(term) ||
        entry.labelKey.includes(term)
      ) {
        rank = Math.min(rank, 2);
      } else if (entry.aliasKeys.some((alias) => alias.includes(term))) {
        rank = Math.min(rank, 3);
      } else if (entry.provinceParts.some((part) => part === term || part.startsWith(term))) {
        rank = Math.min(rank, 3);
      } else if (entry.provinceKey.includes(term)) {
        rank = Math.min(rank, 4);
      }
    }
    return rank;
  }

  private async fetchCatalog(): Promise<RawPlaceCatalog | null> {
    const response = await fetch(CATALOG_URL);
    if (!response.ok) return null;
    const text = await response.text();
    if (!text || text.length > CATALOG_MAX_BYTES) return null;
    const payload: unknown = JSON.parse(text);
    return isRawPlaceCatalog(payload) ? payload : null;
  }

  private hydrate(payload: RawPlaceCatalog): void {
    const entries: CatalogEntry[] = [];
    const byPostal = new Map<string, RoutePlace[]>();
    const provinceCache = new Map<
      string,
      { readonly display: string; readonly parts: readonly string[] }
    >();

    for (const row of payload.places) {
      if (!Array.isArray(row) || row.length < 6) continue;
      const [id, name, provinceCode, lat, lon, cpCsv] = row;
      if (
        typeof id !== 'string' ||
        typeof name !== 'string' ||
        typeof provinceCode !== 'string' ||
        typeof lat !== 'number' ||
        typeof lon !== 'number' ||
        typeof cpCsv !== 'string' ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        EXCLUDED_PROVINCE_CODES.has(provinceCode)
      ) {
        continue;
      }

      let provinceInfo = provinceCache.get(provinceCode);
      if (!provinceInfo) {
        const rawProvince = payload.provinces[provinceCode] ?? provinceCode;
        const parts = new Set<string>();
        for (const part of rawProvince.split('/')) {
          const key = normalizeSearchKey(part);
          if (key) parts.add(key);
        }
        for (const alias of PROVINCE_ALIASES[provinceCode] ?? []) {
          const key = normalizeSearchKey(alias);
          if (key) parts.add(key);
        }
        provinceInfo = {
          display:
            PROVINCE_DISPLAY[provinceCode] ?? rawProvince.split('/')[0]?.trim() ?? rawProvince,
          parts: [...parts],
        };
        provinceCache.set(provinceCode, provinceInfo);
      }

      const region: RoutePlace['region'] = provinceCode === '07' ? 'baleares' : 'peninsula';
      const point = projectToMap(lat, lon, region);
      const nameKey = normalizeSearchKey(name);
      const label = buildLabel(name, nameKey, provinceInfo.display, provinceInfo.parts);
      const place: RoutePlace = {
        id,
        name,
        label,
        province: provinceInfo.display,
        region,
        x: point.x,
        y: point.y,
        lat,
        lon,
      };

      const aliasKeys = new Set<string>();
      for (const segment of name.split('/')) {
        const key = normalizeSearchKey(segment);
        if (key && key !== nameKey) aliasKeys.add(key);
      }
      for (const alias of PLACE_ALIASES[id] ?? []) {
        const key = normalizeSearchKey(alias);
        if (key && key !== nameKey) aliasKeys.add(key);
      }

      entries.push({
        place,
        nameKey,
        labelKey: normalizeSearchKey(label),
        provinceParts: provinceInfo.parts,
        provinceKey: provinceInfo.parts.join(' '),
        aliasKeys: [...aliasKeys],
        priority: PRIORITY_BY_ID.get(id) ?? PRIORITY_IDS.length,
      });

      for (const cp of cpCsv.split(',')) {
        if (!/^\d{5}$/.test(cp)) continue;
        const list = byPostal.get(cp);
        if (list) list.push(place);
        else byPostal.set(cp, [place]);
      }
    }

    if (entries.length === 0) return;
    entries.sort(
      (a, b) =>
        a.nameKey.localeCompare(b.nameKey, 'es') || a.place.id.localeCompare(b.place.id)
    );
    this.byPostal = byPostal;
    this.sortedPostalCodes = [...byPostal.keys()].sort();
    this._entries.set(entries);
    this._loaded.set(true);
  }

  private searchPostal(raw: string, limit: number): readonly RoutePlace[] {
    if (raw.length < 2 || raw.length > 5) return [];
    if (raw.length === 5) return this.byPostal.get(raw)?.slice(0, limit) ?? [];

    const seen = new Set<string>();
    const results: RoutePlace[] = [];
    for (const cp of this.sortedPostalCodes) {
      if (!cp.startsWith(raw)) continue;
      for (const place of this.byPostal.get(cp) ?? []) {
        if (seen.has(place.id)) continue;
        seen.add(place.id);
        results.push(place);
        if (results.length >= limit) return results;
      }
    }
    return results;
  }
}
