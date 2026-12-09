import type { ApiProvider } from '../../../shared/bot.js';
import { config } from '../config.js';
import { MemoryCache } from './cache.js';

const apiCache = new MemoryCache(config.apiCacheTtlMs);
const FETCH_TIMEOUT_MS = 6500;

export interface WeatherResult {
  provider: 'weather';
  city: string;
  country: string;
  temperatureC: number;
  windKmh: number;
  rainProbabilityPct: number;
  conditionLabel: string;
  weatherCode: number;
  summaryText: string;
}

export interface TvShowItem {
  id: number;
  name: string;
  rating: number | null;
  genres: string[];
  summary: string;
  imageUrl?: string;
  premiered?: string;
  status?: string;
}

export interface TvResult {
  provider: 'tv';
  query: string;
  topShow: TvShowItem;
  shows: TvShowItem[];
  summaryText: string;
}

export interface PokemonResult {
  provider: 'pokemon';
  name: string;
  frenchName: string;
  id: number;
  imageUrl?: string;
  types: string[];
  stats: {
    hp: number;
    attack: number;
    defense: number;
    speed: number;
    total: number;
  };
  summaryText: string;
}

export interface NutritionProduct {
  name: string;
  brand: string;
  imageUrl?: string;
  nutriScore: 'A' | 'B' | 'C' | 'D' | 'E' | '?';
  caloriesKcal: number | null;
  sugarsG: number | null;
}

export interface NutritionResult {
  provider: 'nutrition';
  query: string;
  topProduct: NutritionProduct;
  products: NutritionProduct[];
  summaryText: string;
}

export type ExternalApiData =
  | WeatherResult
  | TvResult
  | PokemonResult
  | NutritionResult;

export interface ExternalApiCallOutput {
  data: ExternalApiData;
  rawData: unknown;
  source: 'live' | 'cache' | 'fallback';
  latencyMs: number;
  query: string;
}

/**
 * Dictionnaire des Pokémon les plus recherchés en français -> identifiant anglais PokéAPI.
 */
const FRENCH_POKEMON_MAP: Record<string, { en: string; fr: string }> = {
  pikachu: { en: 'pikachu', fr: 'Pikachu' },
  dracaufeu: { en: 'charizard', fr: 'Dracaufeu' },
  charizard: { en: 'charizard', fr: 'Dracaufeu' },
  salameche: { en: 'charmander', fr: 'Salamèche' },
  charmander: { en: 'charmander', fr: 'Salamèche' },
  bulbizarre: { en: 'bulbasaur', fr: 'Bulbizarre' },
  bulbasaur: { en: 'bulbasaur', fr: 'Bulbizarre' },
  florizarre: { en: 'venusaur', fr: 'Florizarre' },
  carapuce: { en: 'squirtle', fr: 'Carapuce' },
  squirtle: { en: 'squirtle', fr: 'Carapuce' },
  tortank: { en: 'blastoise', fr: 'Tortank' },
  evoli: { en: 'eevee', fr: 'Évoli' },
  eevee: { en: 'eevee', fr: 'Évoli' },
  ronflex: { en: 'snorlax', fr: 'Ronflex' },
  snorlax: { en: 'snorlax', fr: 'Ronflex' },
  ectoplasma: { en: 'gengar', fr: 'Ectoplasma' },
  gengar: { en: 'gengar', fr: 'Ectoplasma' },
  mewtwo: { en: 'mewtwo', fr: 'Mewtwo' },
  mew: { en: 'mew', fr: 'Mew' },
  lucario: { en: 'lucario', fr: 'Lucario' },
  amphinobi: { en: 'greninja', fr: 'Amphinobi' },
  greninja: { en: 'greninja', fr: 'Amphinobi' },
  rayquaza: { en: 'rayquaza', fr: 'Rayquaza' },
  gardevoir: { en: 'gardevoir', fr: 'Gardevoir' },
  carchacrok: { en: 'garchomp', fr: 'Carchacrok' },
  rondoudou: { en: 'jigglypuff', fr: 'Rondoudou' },
  miaouss: { en: 'meowth', fr: 'Miaouss' },
  psykokwak: { en: 'psyduck', fr: 'Psykokwak' },
  leviator: { en: 'gyarados', fr: 'Léviator' },
  dracolosse: { en: 'dragonite', fr: 'Dracolosse' },
  noctali: { en: 'umbreon', fr: 'Noctali' },
  mentali: { en: 'espeon', fr: 'Mentali' },
  tiplouf: { en: 'piplup', fr: 'Tiplouf' },
  ouisticram: { en: 'chimchar', fr: 'Ouisticram' },
};

const POKEMON_TYPE_FR: Record<string, string> = {
  electric: 'Électrik',
  fire: 'Feu',
  water: 'Eau',
  grass: 'Plante',
  poison: 'Poison',
  flying: 'Vol',
  normal: 'Normal',
  psychic: 'Psy',
  ghost: 'Spectre',
  dark: 'Ténèbres',
  dragon: 'Dragon',
  fighting: 'Combat',
  steel: 'Acier',
  fairy: 'Fée',
  ground: 'Sol',
  rock: 'Roche',
  ice: 'Glace',
  bug: 'Insecte',
};

function normalizeKey(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function toSafeHttpsUrl(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().replace(/^http:\/\//i, 'https://');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

function stripHtml(html?: string | null): string {
  if (!html) return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function weatherCodeToFrench(code: number): string {
  if (code === 0) return 'Ciel dégagé';
  if (code <= 3) return 'Partiellement nuageux';
  if (code <= 48) return 'Brouillard';
  if (code <= 57) return 'Bruine légère';
  if (code <= 67) return 'Pluie';
  if (code <= 77) return 'Neige';
  if (code <= 82) return 'Averses de pluie';
  if (code <= 86) return 'Averses de neige';
  if (code >= 95) return 'Orage';
  return 'Temps variable';
}

async function fetchJsonWithTimeout(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'BotLab-Atelier-3eme/1.0 (outil pedagogique)',
        Accept: 'application/json',
      },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} sur ${url}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * 1. API Météo : Open-Meteo (géocodage + prévision temps réel, sans clé API).
 */
async function fetchWeather(cityQuery: string): Promise<{ data: WeatherResult; rawData: unknown }> {
  const cleanCity = cityQuery.trim() || 'Brest';
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    cleanCity,
  )}&count=1&language=fr&format=json`;
  const geoJson = (await fetchJsonWithTimeout(geoUrl)) as {
    results?: Array<{
      name: string;
      country?: string;
      latitude: number;
      longitude: number;
    }>;
  };

  const place = geoJson.results?.[0];
  if (!place) {
    throw new Error(`Ville introuvable sur Open-Meteo : ${cleanCity}`);
  }

  const meteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code,wind_speed_10m&hourly=precipitation_probability&forecast_days=1&timezone=auto`;
  const meteoJson = (await fetchJsonWithTimeout(meteoUrl)) as {
    current?: {
      temperature_2m?: number;
      weather_code?: number;
      wind_speed_10m?: number;
    };
    hourly?: {
      precipitation_probability?: number[];
    };
  };

  const temp = Math.round((meteoJson.current?.temperature_2m ?? 15) * 10) / 10;
  const wind = Math.round(meteoJson.current?.wind_speed_10m ?? 12);
  const code = meteoJson.current?.weather_code ?? 2;
  const probs = meteoJson.hourly?.precipitation_probability?.slice(0, 6) ?? [20];
  const rainProb = Math.max(...probs.map((v) => Number(v) || 0));
  const conditionLabel = weatherCodeToFrench(code);

  const data: WeatherResult = {
    provider: 'weather',
    city: place.name,
    country: place.country || 'France',
    temperatureC: temp,
    windKmh: wind,
    rainProbabilityPct: Math.min(100, Math.max(0, Math.round(rainProb))),
    conditionLabel,
    weatherCode: code,
    summaryText: `À ${place.name} (${place.country || 'France'}), il fait ${temp} °C (${conditionLabel}), vent à ${wind} km/h, risque de pluie ${Math.round(rainProb)} %.`,
  };

  return {
    data,
    rawData: { geocoding: place, forecast: meteoJson.current, rainProbabilityPct: data.rainProbabilityPct },
  };
}

/**
 * 2. API Séries TV : TVMaze (sans clé API).
 */
async function fetchTv(query: string): Promise<{ data: TvResult; rawData: unknown }> {
  const cleanQuery = query.trim() || 'Stranger Things';
  const url = `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(cleanQuery)}`;
  const rawList = (await fetchJsonWithTimeout(url)) as Array<{
    score: number;
    show: {
      id: number;
      name: string;
      rating?: { average?: number | null };
      genres?: string[];
      summary?: string | null;
      image?: { medium?: string; original?: string } | null;
      premiered?: string | null;
      status?: string | null;
    };
  }>;

  if (!Array.isArray(rawList) || rawList.length === 0) {
    throw new Error(`Aucune série trouvée sur TVMaze pour : ${cleanQuery}`);
  }

  const shows: TvShowItem[] = rawList.slice(0, 5).map(({ show }) => ({
    id: show.id,
    name: show.name,
    rating: show.rating?.average ?? null,
    genres: Array.isArray(show.genres) ? show.genres.slice(0, 3) : [],
    summary:
      stripHtml(show.summary).slice(0, 260) ||
      'Série référencée sur TVMaze (résumé non renseigné).',
    imageUrl: toSafeHttpsUrl(show.image?.medium || show.image?.original),
    premiered: show.premiered ?? undefined,
    status: show.status ?? undefined,
  }));

  const topShow = shows[0];
  const ratingStr = topShow.rating ? `${topShow.rating}/10` : 'non notée';
  const data: TvResult = {
    provider: 'tv',
    query: cleanQuery,
    topShow,
    shows,
    summaryText: `Série « ${topShow.name} » (${topShow.genres.join(', ') || 'TV'}) — note moyenne ${ratingStr}. ${topShow.summary.slice(0, 140)}`,
  };

  return { data, rawData: rawList.slice(0, 3) };
}

/**
 * 3. API Pokémon : PokéAPI (sans clé API, avec traduction FR -> EN des noms courants).
 */
async function fetchPokemon(query: string): Promise<{ data: PokemonResult; rawData: unknown }> {
  const cleanQuery = query.trim() || 'Pikachu';
  const norm = normalizeKey(cleanQuery).replace(/[^a-z0-9-]/g, '');
  const mapped = FRENCH_POKEMON_MAP[norm];
  const slug = mapped?.en || norm || 'pikachu';

  const url = `https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(slug)}`;
  const json = (await fetchJsonWithTimeout(url)) as {
    id: number;
    name: string;
    sprites?: {
      front_default?: string | null;
      other?: {
        'official-artwork'?: { front_default?: string | null };
      };
    };
    types?: Array<{ type: { name: string } }>;
    stats?: Array<{ base_stat: number; stat: { name: string } }>;
  };

  const statMap = new Map<string, number>();
  for (const s of json.stats ?? []) {
    statMap.set(s.stat.name, s.base_stat);
  }

  const hp = statMap.get('hp') ?? 50;
  const attack = statMap.get('attack') ?? 55;
  const defense = statMap.get('defense') ?? 50;
  const speed = statMap.get('speed') ?? 60;
  const total = hp + attack + defense + speed;

  const types = (json.types ?? []).map(
    (t) => POKEMON_TYPE_FR[t.type.name] || t.type.name,
  );
  const frenchName =
    mapped?.fr || json.name.charAt(0).toUpperCase() + json.name.slice(1);
  const imageUrl = toSafeHttpsUrl(
    json.sprites?.other?.['official-artwork']?.front_default ||
      json.sprites?.front_default,
  );

  const data: PokemonResult = {
    provider: 'pokemon',
    name: json.name,
    frenchName,
    id: json.id,
    imageUrl,
    types: types.length > 0 ? types : ['Normal'],
    stats: { hp, attack, defense, speed, total },
    summaryText: `${frenchName} (#${json.id}, type ${types.join('/')}) : PV ${hp}, Attaque ${attack}, Défense ${defense}, Vitesse ${speed}.`,
  };

  return {
    data,
    rawData: {
      id: json.id,
      name: json.name,
      types: json.types?.map((t) => t.type.name),
      stats: data.stats,
      artwork: imageUrl,
    },
  };
}

/**
 * 4. API Nutrition : Open Food Facts (sans clé API).
 */
async function fetchNutrition(query: string): Promise<{ data: NutritionResult; rawData: unknown }> {
  const cleanQuery = query.trim() || 'Nutella';
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    cleanQuery,
  )}&json=1&page_size=5&fields=product_name,brands,image_front_small_url,image_url,nutriscore_grade,nutriments`;

  const json = (await fetchJsonWithTimeout(url)) as {
    products?: Array<{
      product_name?: string;
      brands?: string;
      image_front_small_url?: string;
      image_url?: string;
      nutriscore_grade?: string;
      nutriments?: {
        'energy-kcal_100g'?: number;
        sugars_100g?: number;
      };
    }>;
  };

  const validRaw = (json.products ?? []).filter(
    (p) => p.product_name && p.product_name.trim().length > 0,
  );
  if (validRaw.length === 0) {
    throw new Error(`Aucun produit trouvé sur Open Food Facts pour : ${cleanQuery}`);
  }

  const products: NutritionProduct[] = validRaw.slice(0, 5).map((p) => {
    const rawGrade = (p.nutriscore_grade || '').toUpperCase();
    const nutriScore: NutritionProduct['nutriScore'] = ['A', 'B', 'C', 'D', 'E'].includes(
      rawGrade,
    )
      ? (rawGrade as 'A' | 'B' | 'C' | 'D' | 'E')
      : '?';

    const kcal =
      typeof p.nutriments?.['energy-kcal_100g'] === 'number'
        ? Math.round(p.nutriments['energy-kcal_100g'])
        : null;
    const sugars =
      typeof p.nutriments?.sugars_100g === 'number'
        ? Math.round(p.nutriments.sugars_100g * 10) / 10
        : null;

    return {
      name: p.product_name!.trim().slice(0, 90),
      brand: (p.brands || 'Marque inconnue').split(',')[0].trim().slice(0, 50),
      imageUrl: toSafeHttpsUrl(p.image_front_small_url || p.image_url),
      nutriScore,
      caloriesKcal: kcal,
      sugarsG: sugars,
    };
  });

  const topProduct = products[0];
  const data: NutritionResult = {
    provider: 'nutrition',
    query: cleanQuery,
    topProduct,
    products,
    summaryText: `${topProduct.name} (${topProduct.brand}) : Nutri-Score ${topProduct.nutriScore}, ${
      topProduct.caloriesKcal !== null ? `${topProduct.caloriesKcal} kcal/100g` : 'calories NC'
    }, ${topProduct.sugarsG !== null ? `${topProduct.sugarsG} g de sucres/100g` : 'sucres NC'}.`,
  };

  return { data, rawData: validRaw.slice(0, 3) };
}

/**
 * Données locales de secours si une API externe ne répond pas pendant l'atelier.
 */
function buildFallbackData(provider: ApiProvider, query: string): ExternalApiData {
  const clean = query.trim();
  switch (provider) {
    case 'weather': {
      const city = clean || 'Brest';
      const isBrest = normalizeKey(city).includes('brest');
      return {
        provider: 'weather',
        city,
        country: 'France',
        temperatureC: isBrest ? 14.5 : 18.2,
        windKmh: isBrest ? 26 : 14,
        rainProbabilityPct: isBrest ? 72 : 25,
        conditionLabel: isBrest ? 'Averses de pluie' : 'Partiellement nuageux',
        weatherCode: isBrest ? 80 : 2,
        summaryText: `À ${city} (mode secours), il fait ${isBrest ? '14.5' : '18.2'} °C, risque de pluie ${
          isBrest ? 72 : 25
        } %.`,
      };
    }
    case 'tv': {
      const title = clean || 'Stranger Things';
      const topShow: TvShowItem = {
        id: 2993,
        name: title,
        rating: 8.6,
        genres: ['Science-Fiction', 'Drame', 'Mystère'],
        summary:
          'Dans une petite ville de l’Indiana, la disparition mystérieuse d’un garçon révèle des expériences secrètes et un monde parallèle.',
        premiered: '2016-07-15',
        status: 'Running',
      };
      return {
        provider: 'tv',
        query: title,
        topShow,
        shows: [
          topShow,
          {
            id: 431,
            name: 'Wednesday',
            rating: 8.1,
            genres: ['Fantastique', 'Comédie'],
            summary: 'Mercredi Addams enquête sur une série de mystères à l’académie Nevermore.',
          },
          {
            id: 179,
            name: 'The Mandalorian',
            rating: 8.4,
            genres: ['Aventure', 'Sci-Fi'],
            summary: 'Un chasseur de primes solitaire protège un enfant mystérieux aux confins de la galaxie.',
          },
        ],
        summaryText: `Série « ${topShow.name} » — note 8.6/10 (${topShow.genres.join(', ')}).`,
      };
    }
    case 'pokemon': {
      const norm = normalizeKey(clean);
      const isCharizard = norm.includes('dracau') || norm.includes('charizard');
      return {
        provider: 'pokemon',
        name: isCharizard ? 'charizard' : 'pikachu',
        frenchName: isCharizard ? 'Dracaufeu' : 'Pikachu',
        id: isCharizard ? 6 : 25,
        imageUrl: isCharizard
          ? 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/6.png'
          : 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png',
        types: isCharizard ? ['Feu', 'Vol'] : ['Électrik'],
        stats: isCharizard
          ? { hp: 78, attack: 84, defense: 78, speed: 100, total: 340 }
          : { hp: 35, attack: 55, defense: 40, speed: 90, total: 220 },
        summaryText: isCharizard
          ? 'Dracaufeu (#6, Feu/Vol) : PV 78, Attaque 84, Défense 78, Vitesse 100.'
          : 'Pikachu (#25, Électrik) : PV 35, Attaque 55, Défense 40, Vitesse 90.',
      };
    }
    case 'nutrition': {
      const name = clean || 'Nutella';
      const topProduct: NutritionProduct = {
        name,
        brand: 'Ferrero',
        nutriScore: 'E',
        caloriesKcal: 539,
        sugarsG: 56.3,
      };
      return {
        provider: 'nutrition',
        query: name,
        topProduct,
        products: [
          topProduct,
          {
            name: 'Flocons d’avoine complets',
            brand: 'Bio Village',
            nutriScore: 'A',
            caloriesKcal: 368,
            sugarsG: 1.2,
          },
        ],
        summaryText: `${topProduct.name} : Nutri-Score ${topProduct.nutriScore}, 539 kcal/100g, 56.3 g de sucres/100g.`,
      };
    }
  }
}

/**
 * Point d'entrée unique pour interroger les 4 API publiques proxifiées,
 * avec cache mémoire 5 minutes et fallback résilient.
 */
export async function callExternalApi(
  provider: ApiProvider,
  rawQuery: string,
): Promise<ExternalApiCallOutput> {
  const started = Date.now();
  const query = rawQuery.trim() || (provider === 'weather' ? 'Brest' : provider === 'tv' ? 'Stranger Things' : provider === 'pokemon' ? 'Pikachu' : 'Nutella');
  const cacheKey = `${provider}:${normalizeKey(query)}`;

  const cached = apiCache.get<{ data: ExternalApiData; rawData: unknown }>(cacheKey);
  if (cached) {
    return {
      data: cached.data,
      rawData: cached.rawData,
      source: 'cache',
      latencyMs: Math.max(2, Date.now() - started),
      query,
    };
  }

  try {
    let result: { data: ExternalApiData; rawData: unknown };
    switch (provider) {
      case 'weather':
        result = await fetchWeather(query);
        break;
      case 'tv':
        result = await fetchTv(query);
        break;
      case 'pokemon':
        result = await fetchPokemon(query);
        break;
      case 'nutrition':
        result = await fetchNutrition(query);
        break;
    }

    apiCache.set(cacheKey, result);
    return {
      data: result.data,
      rawData: result.rawData,
      source: 'live',
      latencyMs: Date.now() - started,
      query,
    };
  } catch (err) {
    const fallbackData = buildFallbackData(provider, query);
    return {
      data: fallbackData,
      rawData: {
        fallbackReason: err instanceof Error ? err.message : 'Erreur API externe',
        data: fallbackData,
      },
      source: 'fallback',
      latencyMs: Date.now() - started,
      query,
    };
  }
}
