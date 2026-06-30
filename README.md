# goodvest-support-dashboard

Dashboard de référence **raisons de contact & performance de l'agent IA (Fin)**, construit sur les conversations Intercom enrichies (catégorie, sous-sujets, état de résolution, résumé). C'est la référence à reproduire dans Goodoffice : il encode les **définitions de métriques** (lib de calcul) et le **contrat de données** (le type d'entrée `DashboardData`).

Ce repo tourne sur un **jeu de données d'exemple** synthétique (`public/sample-data.json`) : aucune donnée client n'y est versionnée.

> **Démo sur données réelles (figées)** : le même dashboard branché sur le jeu figé de ~3 500 conversations est visible sur la démo interne protégée par mot de passe (voir l'issue Linear AI-185). Ce repo public, lui, n'est jamais branché sur des données client.

## Démarrer

```bash
npm install
npm run gen:sample   # (re)génère public/sample-data.json
npm run dev          # http://localhost:5173
```

Node >= 20. Stack : Vite + React 19 + TypeScript + Tailwind v4. Graphiques en SVG/CSS (aucune librairie de charting).

## Ce que montre le dashboard

- **Rangée KPI** : volume total (+ split chat/email), taux d'escalade, taux de résolution autonome de Fin (jauge), part de résolutions confirmées par le client.
- **Raisons de contact** : arbre catégorie -> sous-sujets, volume et part %, option d'inclusion des sujets secondaires, définitions de la taxonomie.
- **Volume dans le temps** : histogramme hebdomadaire empilé par état de résolution.
- **Performance de Fin par sujet** : matrice de priorité (volume vs taux de résolution) + table triable, et encart « priorités d'amélioration » (fort volume, faible résolution).
- **Détail conversation** : panneau drill-down avec lien d'ouverture dans Intercom.
- **Filtres** : canal (tous / chat / email), période (7 / 14 / 30 / 90 jours / tout), support uniquement, recherche.

## Sémantique Fin & formules (dans `src/lib`)

États de résolution : `fin_confirmed`, `fin_assumed`, `fin_escalated`, `human_only`. Fin n'intervient que sur le **chat** ; les emails sont `human_only`.

- `resolvedRate = (fin_confirmed + fin_assumed) / total`
- `escalatedRate = fin_escalated / total`
- `finResolvedRate = fin_resolved / finScopeTotal` (périmètre = chat, ou filtré)
- `confirmedShare = fin_confirmed / (fin_confirmed + fin_assumed)`
- `priorityScore = volume × (1 - resolvedRate)`

Calculs : `src/lib/metrics.ts`, `src/lib/resolution.ts`. Couleurs par catégorie : `src/lib/categories.ts`.

## Contrat de données

Le dashboard consomme un objet `DashboardData` (voir `src/types.ts`) :

```ts
interface DashboardData {
  meta: {
    generatedAt: string
    count: number
    dateMin: string
    dateMax: string
    intercomWorkspaceId: string          // pour les deep links Intercom
    categories: string[]
    topicsByCategory: Record<string, string[]>
    topicOrder: string[]
  }
  conversations: Conversation[]
}

interface Conversation {
  id: string
  medium: 'chat' | 'email' | 'sms' | 'whatsapp' | 'other'
  resolution: 'fin_confirmed' | 'fin_assumed' | 'fin_escalated' | 'human_only'
  createdAt: string
  lastMessageAt: string
  title?: string
  summary?: string
  topic: string
  topicCategory: string
  secondaryTopics?: string[]
  topicConfidence?: 'high' | 'medium' | 'low'
  isSupportTicket: boolean
  language?: string
}
```

## Intégration Goodoffice

Pour brancher des données réelles : remplacer le chargement dans `src/lib/useData.ts` (qui lit `sample-data.json`) par un appel à l'API interne renvoyant le même objet `DashboardData`. Tout le reste (calculs, composants, filtres) est réutilisable tel quel.

## Scripts

```bash
npm run dev          # serveur de dev
npm run build        # typecheck + build de production
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run gen:sample   # régénère le jeu d'exemple
```

## Licence

MIT.
