// Semua deck di-load otomatis dari src/data/*.json
const modules = import.meta.glob('./*.json', { eager: true, import: 'default' })

const ORDER = [
  'animals',
  'food-drinks',
  'movies',
  'superheroes',
  'famous-people',
  'countries-cities',
  'negara-asia-tenggara',
  'negara-asia-timur',
  'negara-asia-selatan',
  'negara-asia-tengah',
  'negara-asia-barat',
  'negara-eropa',
  'negara-afrika',
  'negara-amerika-utara',
  'negara-amerika-selatan',
  'negara-oseania',
  'provinsi-indonesia',
  'kota-indonesia',
  'jobs',
  'sports',
  'brands',
  'video-games',
  'cartoons',
  'songs-singers',
  'at-home',
  'actions',
  'accents',
  'emotions',
  'vehicles',
  'instruments',
  'fruits-veg',
  'body-parts',
  'kitchen',
  'halloween',
  'christmas',
  'internet-memes',
  'science',
  'mythology',
  'fairy-tales',
  'school',
  'hard-mode',
  'kids-mode',
]

const rank = (id) => {
  const i = ORDER.indexOf(id)
  return i === -1 ? 999 : i
}

export const CATEGORIES = Object.values(modules)
  .map((d) => ({ ...d, count: d.words.length }))
  .sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name))

export const TOTAL_WORDS = CATEGORIES.reduce((n, c) => n + c.count, 0)

export const CUSTOM_DECK = {
  id: 'custom',
  name: 'Custom',
  emoji: '✍️',
  color: '#f97316',
  words: [],
  count: 0,
}
