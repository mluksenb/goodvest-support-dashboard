// Génère un jeu de données d'EXEMPLE (synthétique, aucune donnée client) au
// format DashboardData attendu par le dashboard. Sortie : public/sample-data.json
// Usage : node scripts/gen-sample-data.mjs
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(__dirname, '..', 'public', 'sample-data.json')

const topicsByCategory = {
  'Souscription & KYC': [
    'Ouverture de compte / contrat',
    'Transfert contrat vers Goodvest',
    'Validation de documents / KYC',
    'Éligibilité & résidence fiscale',
    'Choix de produit',
    "Modification d'infos de souscription",
  ],
  'Information & Conseil': [
    'Questions produit & Fonds',
    'Fiscalité & documents fiscaux',
    'Allocation & stratégie',
    'Frais & tarification',
    'Gestion des risques / évolutions marchés',
    'Demande de RDV',
    'Partenariat Helios',
  ],
  'Gestion de compte': [
    'Suppression de compte',
    "Changement d'email",
    'Mot de passe / connexion / accès',
    'RGPD / données personnelles',
    'Sécurité',
  ],
  'Gestion de contrat actif': [
    'Suivi portefeuille',
    'Bénéficiaires',
    'RIB / compte bancaire',
    'Arbitrage / profil de risque',
  ],
  Transactions: ['Versements et prélèvements', 'Retrait & rachat'],
  'Promotions & Offres': [
    'Code promo / parrainage',
    'Offres commerciales',
    'Préférences communication / désabonnement',
  ],
  'Problèmes techniques': [
    "Message d'erreur",
    'Actualisation des données / données non à jour',
    'Signature impossible',
  ],
  Divers: ['Prospection / partenariat non sollicité', 'Recrutement', 'Autre / non classifié'],
}

const categories = Object.keys(topicsByCategory)
const topicOrder = categories.flatMap((c) => topicsByCategory[c])
const topicToCategory = new Map()
for (const c of categories) for (const t of topicsByCategory[c]) topicToCategory.set(t, c)

const NON_SUPPORT = new Set(['Prospection / partenariat non sollicité', 'Recrutement'])

// RNG déterministe (mulberry32) pour un fichier reproductible.
function mulberry32(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20260531)
const pick = (arr) => arr[Math.floor(rand() * arr.length)]
const weighted = (pairs) => {
  const total = pairs.reduce((s, [, w]) => s + w, 0)
  let r = rand() * total
  for (const [v, w] of pairs) {
    if ((r -= w) <= 0) return v
  }
  return pairs[0][0]
}

const COUNT = 280
const BASE = new Date('2026-05-31T18:00:00.000Z').getTime()
const WINDOW_DAYS = 84
const DAY = 86_400_000

const conversations = []
for (let i = 0; i < COUNT; i++) {
  const category = weighted([
    ['Souscription & KYC', 24],
    ['Information & Conseil', 20],
    ['Gestion de compte', 12],
    ['Gestion de contrat actif', 12],
    ['Transactions', 10],
    ['Promotions & Offres', 6],
    ['Problèmes techniques', 10],
    ['Divers', 6],
  ])
  const topic = pick(topicsByCategory[category])
  const medium = weighted([
    ['chat', 60],
    ['email', 38],
    ['other', 2],
  ])
  const resolution =
    medium === 'chat'
      ? weighted([
          ['fin_confirmed', 34],
          ['fin_assumed', 30],
          ['fin_escalated', 21],
          ['human_only', 15],
        ])
      : 'human_only'

  const createdMs = BASE - Math.floor(rand() * WINDOW_DAYS * DAY)
  const createdAt = new Date(createdMs).toISOString()
  const lastMessageAt = new Date(createdMs + Math.floor(rand() * 6 * 3600_000)).toISOString()

  const isSupportTicket = !NON_SUPPORT.has(topic)

  const secondaryTopics = []
  if (isSupportTicket && rand() < 0.15) {
    const other = pick(topicOrder.filter((t) => t !== topic && !NON_SUPPORT.has(t)))
    secondaryTopics.push(other)
  }

  conversations.push({
    id: `sample-${String(i + 1).padStart(4, '0')}`,
    medium,
    resolution,
    createdAt,
    lastMessageAt,
    title: topic,
    summary: `Conversation d'exemple concernant : ${topic.toLowerCase()}.`,
    topic,
    topicCategory: category,
    ...(secondaryTopics.length ? { secondaryTopics } : {}),
    topicConfidence: weighted([
      ['high', 60],
      ['medium', 30],
      ['low', 10],
    ]),
    isSupportTicket,
    language: 'French',
  })
}

conversations.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
const dateMin = conversations[0].createdAt
const dateMax = conversations[conversations.length - 1].createdAt

const data = {
  meta: {
    generatedAt: new Date(BASE).toISOString(),
    count: conversations.length,
    dateMin,
    dateMax,
    intercomWorkspaceId: 'example-workspace',
    categories,
    topicsByCategory,
    topicOrder,
  },
  conversations,
}

mkdirSync(path.dirname(OUT), { recursive: true })
writeFileSync(OUT, `${JSON.stringify(data, null, 2)}\n`)
console.log(`Wrote ${conversations.length} sample conversations to ${OUT}`)
