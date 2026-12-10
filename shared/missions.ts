import type { BotFlow, BotExecutionResult } from './bot.js';

export interface MissionProgressSnapshot {
  testedCount: number;
  openedUnderTheHood: boolean;
  triggeredUncertainBranch: boolean;
  usedRealApi: boolean;
  clickedA2UIButton: boolean;
  lastExecution: BotExecutionResult | null;
}

/**
 * Définit exactement quels éléments de l'interface du Studio sont activés
 * pour la mission en cours (déblocage progressif afin d'éviter la surcharge visuelle).
 */
export interface MissionCapabilities {
  allowedBlockTypes: Array<'decision' | 'api' | 'llm' | 'text' | 'a2ui'>;
  a2uiComponents: Array<'card' | 'carousel' | 'gauge' | 'actionButtons'>;
  allowA2UIDataSourceSwitch: boolean;
  allowLlmThinkingSwitch: boolean;
  showUnderTheHood: boolean;
  hoodTabs: Array<'path' | 'decision' | 'api' | 'a2ui' | 'metrics'>;
  showArchitectScore: boolean;
  showShareButton: boolean;
}

/** Capacités complètes (Mission 5 et Mode Démo / Crash-test Animateur). */
export const FULL_CAPABILITIES: MissionCapabilities = {
  allowedBlockTypes: ['decision', 'api', 'llm', 'text', 'a2ui'],
  a2uiComponents: ['card', 'carousel', 'gauge', 'actionButtons'],
  allowA2UIDataSourceSwitch: true,
  allowLlmThinkingSwitch: true,
  showUnderTheHood: true,
  hoodTabs: ['path', 'decision', 'api', 'a2ui', 'metrics'],
  showArchitectScore: true,
  showShareButton: true,
};

export interface MissionDefinition {
  id: number;
  title: string;
  subtitle: string;
  badge: string;
  goal: string;
  hint: string;
  unlockedSummary: string;
  capabilities: MissionCapabilities;
  checklist: {
    id: string;
    label: string;
    check: (flow: BotFlow, progress: MissionProgressSnapshot) => boolean;
  }[];
  /** Point de départ propre utilisé quand l'élève clique sur « Recommencer l'étape » */
  starterFlow: BotFlow;
  solutionFlow: BotFlow;
}

function getAllLeafBlocks(flow: BotFlow) {
  return [
    ...flow.rootBlocks,
    ...(flow.decision ? flow.decision.branches.flatMap((b) => b.blocks) : []),
  ];
}

function branchHasResponse(blocks: BotFlow['rootBlocks']): boolean {
  return blocks.some(
    (b) =>
      b.type === 'a2ui' ||
      (b.type === 'text' &&
        (b.mode === 'generated' ||
          b.template.trim().length > 0 ||
          (b.suggestions?.length ?? 0) > 0)),
  );
}

export const DEFAULT_BOT_NAME = 'Mon Bot';
export const DEFAULT_WELCOME_PROMPT = 'Écris un message ci-dessous pour tester ton bot.';

/**
 * Bot de départ VIERGE pour la Mission 1 (aucun bloc pré-rempli).
 */
export const STARTER_BOT_FLOW: BotFlow = {
  id: 'starter-bot',
  name: DEFAULT_BOT_NAME,
  author: 'Élève',
  input: {
    id: 'input-1',
    type: 'input',
    welcomePrompt: DEFAULT_WELCOME_PROMPT,
    sampleMessages: ['Bonjour !'],
  },
  rootBlocks: [],
  decision: null,
};

/**
 * Les 5 Missions progressives de l'atelier BotLab (classe de 3ème) :
 * 1. Nom + accueil + Réponse Texte avec {{name}} et suggestions cliquables
 * 2. Routeur de décision (gemini-decision-1) + seuil + Sous le capot
 * 3. Appel API réelle (Météo, Séries, Pokémon, Nutrition)
 * 4. Cerveau LLM (texte généré) puis Interface A2UI
 * 5. Projet Architecte Solution complet + Score + Partager au tableau
 */
export const MISSIONS: MissionDefinition[] = [
  {
    id: 1,
    title: 'Premier contact (Texte)',
    subtitle: 'Mission 1 · Nom, accueil et suggestions',
    badge: 'Étape 1',
    goal: 'Donne un nom et un message d’accueil à ton bot, ajoute un bloc Réponse Texte avec « Bonjour {{name}} » et au moins une suggestion cliquable, puis teste-le.',
    hint: '1) Clique sur le bloc Entrée pour renommer ton bot et écrire son accueil. 2) Clique sur « + Réponse Texte », utilise « Bonjour {{name}} ! » et ajoute une suggestion. 3) Envoie un message à droite.',
    unlockedSummary: 'Entrée Utilisateur · Réponse Texte + Suggestions',
    capabilities: {
      allowedBlockTypes: ['text'],
      a2uiComponents: [],
      allowA2UIDataSourceSwitch: false,
      allowLlmThinkingSwitch: false,
      showUnderTheHood: false,
      hoodTabs: ['path'],
      showArchitectScore: false,
      showShareButton: false,
    },
    checklist: [
      {
        id: 'm1-identity',
        label: 'Donner un nom et un message d’accueil personnalisés au bot',
        check: (flow) =>
          flow.name.trim().length >= 2 &&
          flow.name.trim() !== DEFAULT_BOT_NAME &&
          flow.input.welcomePrompt.trim().length >= 4 &&
          flow.input.welcomePrompt.trim() !== DEFAULT_WELCOME_PROMPT,
      },
      {
        id: 'm1-text-block',
        label: 'Placer un bloc Réponse Texte utilisant {{name}} avec au moins 1 suggestion',
        check: (flow) => {
          const textBlocks = getAllLeafBlocks(flow).filter((b) => b.type === 'text');
          const hasNameVar = textBlocks.some((b) =>
            /\{\{(name|prenom)\}\}/i.test(b.template),
          );
          const hasSuggestions = textBlocks.some(
            (b) => (b.suggestions?.length ?? 0) >= 1,
          );
          return hasNameVar && hasSuggestions;
        },
      },
      {
        id: 'm1-test',
        label: 'Tester le bot dans le simulateur de chat',
        check: (flow, progress) =>
          getAllLeafBlocks(flow).some((b) => b.type === 'text') &&
          progress.testedCount >= 1,
      },
    ],
    starterFlow: structuredClone(STARTER_BOT_FLOW),
    solutionFlow: {
      id: 'mission-1-solution',
      name: 'NovaBot',
      author: 'Exemple corrigé',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Bienvenue ! Pose ta première question ou clique sur une suggestion.',
        sampleMessages: ['Bonjour !', 'Qui es-tu ?'],
      },
      rootBlocks: [
        {
          id: 'text-1',
          type: 'text',
          mode: 'static',
          template: 'Bonjour {{name}} ! Je suis NovaBot, ton assistant créé pendant l’atelier.',
          suggestions: ['Qui es-tu ?', 'Que sais-tu faire ?'],
        },
      ],
      decision: null,
    },
  },
  {
    id: 2,
    title: 'Le routeur de décision',
    subtitle: 'Mission 2 · Aiguillage et seuil de confiance',
    badge: 'Étape 2',
    goal: 'Ajoute le Routeur Décision (gemini-decision-1) avec 2 branches, place une Réponse Texte dans chaque branche, règle le seuil de confiance pour détecter une phrase ambiguë, puis ouvre « Voir sous le capot ».',
    hint: 'Ajoute « + Routeur Décision », règle le seuil vers 75 %, place un bloc Texte rempli dans chaque branche, envoie « Ça va ? » et clique sur « Voir sous le capot ».',
    unlockedSummary: '+ Routeur Décision (0 token sortie) · + Voir sous le capot',
    capabilities: {
      allowedBlockTypes: ['decision', 'text'],
      a2uiComponents: [],
      allowA2UIDataSourceSwitch: false,
      allowLlmThinkingSwitch: false,
      showUnderTheHood: true,
      hoodTabs: ['path', 'decision', 'metrics'],
      showArchitectScore: false,
      showShareButton: false,
    },
    checklist: [
      {
        id: 'm2-router',
        label: 'Ajouter un Routeur Décision avec au moins 2 branches',
        check: (flow) =>
          flow.decision !== null && flow.decision.branches.length >= 2,
      },
      {
        id: 'm2-branch-blocks',
        label: 'Placer une réponse non vide dans chaque branche du routeur',
        check: (flow) =>
          flow.decision !== null &&
          flow.decision.branches.length >= 2 &&
          flow.decision.branches.every((br) => branchHasResponse(br.blocks)),
      },
      {
        id: 'm2-uncertain',
        label: 'Tester une phrase ambiguë qui déclenche la voie « Pas sûr »',
        check: (flow, progress) =>
          flow.decision !== null && progress.triggeredUncertainBranch,
      },
      {
        id: 'm2-hood',
        label: 'Ouvrir « Voir sous le capot » pour observer les probabilités',
        check: (flow, progress) =>
          flow.decision !== null && progress.openedUnderTheHood,
      },
    ],
    starterFlow: {
      id: 'mission-2-starter',
      name: 'Bot Routeur',
      author: 'Élève',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Teste une question précise ou une phrase ambiguë (« Ça va ? »).',
        sampleMessages: ['Il pleut à Brest ?', 'Parle-moi de Stranger Things', 'Ça va ?'],
      },
      rootBlocks: [],
      decision: null,
    },
    solutionFlow: {
      id: 'mission-2-solution',
      name: 'Bot Routeur de Décision',
      author: 'Exemple corrigé',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Teste une question précise ou une phrase ambiguë (« Ça va ? »).',
        sampleMessages: ['Il pleut à Brest ?', 'Parle-moi de Stranger Things', 'Ça va ?'],
      },
      rootBlocks: [],
      decision: {
        id: 'decision-1',
        type: 'decision',
        confidenceThreshold: 0.75,
        uncertainMessage:
          'Ta demande est trop vague pour être orientée sans erreur. Cherches-tu la météo ou une série TV ?',
        branches: [
          {
            id: 'branch-meteo',
            name: 'Météo',
            description: 'Questions sur le temps, la pluie, la température ou le vent dans une ville',
            blocks: [
              {
                id: 'text-meteo',
                type: 'text',
                mode: 'static',
                template: 'Demande orientée vers la branche Météo. Étape suivante : connecter l’API Open-Meteo.',
                suggestions: ['Parle-moi de Stranger Things', 'Ça va ?'],
              },
            ],
          },
          {
            id: 'branch-series',
            name: 'Séries TV',
            description: 'Questions sur un film, une série TV, un épisode ou une note',
            blocks: [
              {
                id: 'text-series',
                type: 'text',
                mode: 'static',
                template: 'Demande orientée vers la branche Séries TV. Étape suivante : connecter l’API TVMaze.',
                suggestions: ['Il pleut à Brest ?', 'Ça va ?'],
              },
            ],
          },
        ],
      },
    },
  },
  {
    id: 3,
    title: 'Connecté au monde réel (API)',
    subtitle: 'Mission 3 · Données vérifiées en direct',
    badge: 'Étape 3',
    goal: 'Branche une API publique réelle (Météo, Séries TV, Pokémon ou Nutrition) dans une branche et exécute une vraie requête.',
    hint: 'Sélectionne une branche du Routeur, clique sur « + Appel API », choisis un service (ex. Météo ou Pokémon) puis ajoute un bloc « Réponse Texte » (mode Résultat de l’API).',
    unlockedSummary: '+ Appel API (Météo, Séries, Pokémon, Nutrition)',
    capabilities: {
      allowedBlockTypes: ['decision', 'api', 'text'],
      a2uiComponents: [],
      allowA2UIDataSourceSwitch: false,
      allowLlmThinkingSwitch: false,
      showUnderTheHood: true,
      hoodTabs: ['path', 'decision', 'api', 'metrics'],
      showArchitectScore: false,
      showShareButton: false,
    },
    checklist: [
      {
        id: 'm3-api-block',
        label: 'Ajouter un bloc Appel API et une réponse dans une branche',
        check: (flow) => {
          const scopes = flow.decision
            ? flow.decision.branches.map((br) => br.blocks)
            : [flow.rootBlocks];
          return scopes.some(
            (blocks) =>
              blocks.some((b) => b.type === 'api') && branchHasResponse(blocks),
          );
        },
      },
      {
        id: 'm3-api-test',
        label: 'Tester une requête réelle qui interroge l’API',
        check: (flow, progress) =>
          getAllLeafBlocks(flow).some((b) => b.type === 'api') &&
          progress.usedRealApi,
      },
    ],
    starterFlow: {
      id: 'mission-3-starter',
      name: 'Bot Connecté API',
      author: 'Élève',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Demande la météo d’une ville ou les statistiques d’un Pokémon.',
        sampleMessages: ['Il pleut à Brest ?', 'Donne-moi les stats de Pikachu'],
      },
      rootBlocks: [],
      decision: {
        id: 'decision-1',
        type: 'decision',
        confidenceThreshold: 0.72,
        uncertainMessage:
          'Je ne sais pas si tu souhaites la météo ou une fiche Pokémon. Peux-tu préciser ?',
        branches: [
          {
            id: 'branch-meteo',
            name: 'Météo',
            description: 'Température, pluie, soleil ou vent dans une ville',
            blocks: [],
          },
          {
            id: 'branch-pokemon',
            name: 'Pokémon',
            description: 'Informations, stats, PV, attaque ou types d’un Pokémon',
            blocks: [],
          },
        ],
      },
    },
    solutionFlow: {
      id: 'mission-3-solution',
      name: 'Bot Connecté API',
      author: 'Exemple corrigé',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Demande la météo d’une ville ou les statistiques d’un Pokémon.',
        sampleMessages: ['Il pleut à Brest ?', 'Donne-moi les stats de Pikachu', 'Quel temps à Lyon ?'],
      },
      rootBlocks: [],
      decision: {
        id: 'decision-1',
        type: 'decision',
        confidenceThreshold: 0.72,
        uncertainMessage:
          'Je ne sais pas si tu souhaites la météo ou une fiche Pokémon. Peux-tu préciser ?',
        branches: [
          {
            id: 'branch-meteo',
            name: 'Météo',
            description: 'Température, pluie, soleil ou vent dans une ville',
            blocks: [
              {
                id: 'api-meteo',
                type: 'api',
                provider: 'weather',
                fallbackParam: 'Brest',
              },
              {
                id: 'text-meteo',
                type: 'text',
                mode: 'generated',
                template: '',
                suggestions: ['Quel temps à Lyon ?', 'Donne-moi les stats de Pikachu'],
              },
            ],
          },
          {
            id: 'branch-pokemon',
            name: 'Pokémon',
            description: 'Informations, stats, PV, attaque ou types d’un Pokémon',
            blocks: [
              {
                id: 'api-pokemon',
                type: 'api',
                provider: 'pokemon',
                fallbackParam: 'Pikachu',
              },
              {
                id: 'text-pokemon',
                type: 'text',
                mode: 'generated',
                template: '',
                suggestions: ['Stats de Dracaufeu', 'Il pleut à Brest ?'],
              },
            ],
          },
        ],
      },
    },
  },
  {
    id: 4,
    title: 'Cerveau LLM puis Interface A2UI',
    subtitle: 'Mission 4 · Synthèse IA et composants A2UI',
    badge: 'Étape 4',
    goal: 'Ajoute d’abord un bloc Cerveau LLM pour rédiger un court commentaire, puis découvre A2UI en remplaçant le texte brut par des composants visuels (Carte + Jauge ou Carrousel + Boutons).',
    hint: 'Dans ta branche API, ajoute « + Cerveau LLM » (choisis un rôle), puis ajoute « + Interface A2UI » avec au moins 2 composants cochés.',
    unlockedSummary: '+ Cerveau LLM (gemini-3.5-flash-lite) · + Interface A2UI complète',
    capabilities: {
      allowedBlockTypes: ['decision', 'api', 'llm', 'a2ui', 'text'],
      a2uiComponents: ['card', 'carousel', 'gauge', 'actionButtons'],
      allowA2UIDataSourceSwitch: true,
      allowLlmThinkingSwitch: true,
      showUnderTheHood: true,
      hoodTabs: ['path', 'decision', 'api', 'a2ui', 'metrics'],
      showArchitectScore: false,
      showShareButton: false,
    },
    checklist: [
      {
        id: 'm4-llm',
        label: 'Ajouter un bloc Cerveau LLM (gemini-3.5-flash-lite)',
        check: (flow) => getAllLeafBlocks(flow).some((b) => b.type === 'llm'),
      },
      {
        id: 'm4-a2ui-rich',
        label: 'Remplacer le texte brut par une Interface A2UI (au moins 2 composants)',
        check: (flow) =>
          getAllLeafBlocks(flow).some(
            (b) =>
              b.type === 'a2ui' &&
              Number(b.components.card) +
                Number(b.components.carousel) +
                Number(b.components.gauge) +
                Number(b.components.actionButtons) >=
                2,
          ),
      },
      {
        id: 'm4-click-button',
        label: 'Tester l’affichage A2UI et cliquer sur un bouton d’action',
        check: (flow, progress) =>
          getAllLeafBlocks(flow).some((b) => b.type === 'a2ui') &&
          (progress.clickedA2UIButton ||
            (progress.lastExecution?.a2ui !== null && progress.usedRealApi)),
      },
    ],
    starterFlow: {
      id: 'mission-4-starter',
      name: 'Agent Séries & Pokémon',
      author: 'Élève',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Ajoute un Cerveau LLM puis une Interface A2UI dans une branche.',
        sampleMessages: ['Parle-moi de Stranger Things', 'Stats de Dracaufeu'],
      },
      rootBlocks: [],
      decision: {
        id: 'decision-1',
        type: 'decision',
        confidenceThreshold: 0.72,
        uncertainMessage:
          'Je traite les demandes sur les séries TV et les Pokémon. Laquelle veux-tu tester ?',
        branches: [
          {
            id: 'branch-tv',
            name: 'Séries TV',
            description: 'Recherche de séries TV, notes, résumés et affiches',
            blocks: [
              {
                id: 'api-tv',
                type: 'api',
                provider: 'tv',
                fallbackParam: 'Stranger Things',
              },
            ],
          },
          {
            id: 'branch-poke',
            name: 'Pokémon',
            description: 'Stats, types et fiche d’un Pokémon',
            blocks: [
              {
                id: 'api-poke',
                type: 'api',
                provider: 'pokemon',
                fallbackParam: 'Pikachu',
              },
            ],
          },
        ],
      },
    },
    solutionFlow: {
      id: 'mission-4-solution',
      name: 'Agent Séries & Pokémon A2UI',
      author: 'Exemple corrigé',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Demande une série TV ou un Pokémon pour tester le rendu A2UI.',
        sampleMessages: ['Parle-moi de Stranger Things', 'Stats de Dracaufeu'],
      },
      rootBlocks: [],
      decision: {
        id: 'decision-1',
        type: 'decision',
        confidenceThreshold: 0.72,
        uncertainMessage:
          'Je traite les demandes sur les séries TV et les Pokémon. Laquelle veux-tu tester ?',
        branches: [
          {
            id: 'branch-tv',
            name: 'Séries TV',
            description: 'Recherche de séries TV, notes, résumés et affiches',
            blocks: [
              {
                id: 'api-tv',
                type: 'api',
                provider: 'tv',
                fallbackParam: 'Stranger Things',
              },
              {
                id: 'llm-tv',
                type: 'llm',
                persona: 'Critique cinéma direct et précis',
                thinkingLevel: 'minimal',
              },
              {
                id: 'a2ui-tv',
                type: 'a2ui',
                dataSource: 'auto',
                components: {
                  card: true,
                  carousel: true,
                  gauge: true,
                  actionButtons: true,
                },
                customTitle: '',
                customSubtitle: '',
                customDescription: '',
                customBadge: '',
                customGaugeLabel: '',
                customGaugeValue: 80,
                customButtons: [],
              },
            ],
          },
          {
            id: 'branch-poke',
            name: 'Pokémon',
            description: 'Stats, types et fiche d’un Pokémon',
            blocks: [
              {
                id: 'api-poke',
                type: 'api',
                provider: 'pokemon',
                fallbackParam: 'Pikachu',
              },
              {
                id: 'llm-poke',
                type: 'llm',
                persona: 'Analyste stratégique concis',
                thinkingLevel: 'minimal',
              },
              {
                id: 'a2ui-poke',
                type: 'a2ui',
                dataSource: 'auto',
                components: {
                  card: true,
                  carousel: false,
                  gauge: true,
                  actionButtons: true,
                },
                customTitle: '',
                customSubtitle: '',
                customDescription: '',
                customBadge: '',
                customGaugeLabel: '',
                customGaugeValue: 80,
                customButtons: [],
              },
            ],
          },
        ],
      },
    },
  },
  {
    id: 5,
    title: 'Projet Architecte Solution',
    subtitle: 'Mission 5 · Architecture complète & partage',
    badge: 'Étape finale',
    goal: 'Combine au moins 2 API différentes, un routeur calibré avec gestion du doute et une interface A2UI, puis partage ton agent au tableau.',
    hint: 'Assemble 2 à 4 branches (Météo, Séries, Pokémon, Nutrition), vérifie ton Score Architecte et clique sur « Partager au tableau ».',
    unlockedSummary: '+ Score d’Architecte (/20) · + Export JSON · + Partager au tableau',
    capabilities: FULL_CAPABILITIES,
    checklist: [
      {
        id: 'm5-two-apis',
        label: 'Combiner au moins 2 API différentes',
        check: (flow) => {
          const providers = new Set(
            getAllLeafBlocks(flow)
              .filter((b) => b.type === 'api')
              .map((b) => b.provider),
          );
          return providers.size >= 2;
        },
      },
      {
        id: 'm5-router-calibrated',
        label: 'Configurer un routeur calibré (seuil entre 65 % et 90 %)',
        check: (flow) =>
          flow.decision !== null &&
          flow.decision.confidenceThreshold >= 0.65 &&
          flow.decision.confidenceThreshold <= 0.9,
      },
      {
        id: 'm5-a2ui',
        label: 'Inclure une interface A2UI complète (Carte/Carrousel + Jauge + Boutons)',
        check: (flow) =>
          getAllLeafBlocks(flow).some(
            (b) =>
              b.type === 'a2ui' &&
              b.components.actionButtons &&
              (b.components.card || b.components.carousel) &&
              b.components.gauge,
          ),
      },
    ],
    starterFlow: {
      id: 'mission-5-starter',
      name: 'Mon Projet Architecte',
      author: 'Élève',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Construis ton agent complet à partir de zéro.',
        sampleMessages: ['Quel temps fait-il à Paris ?', 'Montre-moi Dracaufeu'],
      },
      rootBlocks: [],
      decision: null,
    },
    solutionFlow: {
      id: 'mission-5-solution',
      name: 'Agent Multi-Services',
      author: 'Exemple corrigé',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Teste les 3 services : Météo, Pokémon ou Nutrition (ou une question hors sujet).',
        sampleMessages: [
          'Quel temps fait-il à Paris ?',
          'Montre-moi Dracaufeu',
          'Nutri-Score du Nutella',
          'Quelle est la capitale de Mars ?',
        ],
      },
      rootBlocks: [],
      decision: {
        id: 'decision-1',
        type: 'decision',
        confidenceThreshold: 0.74,
        uncertainMessage:
          'Cette question sort de mes domaines configurés. Je peux vérifier la météo, consulter PokéAPI ou analyser un Nutri-Score.',
        branches: [
          {
            id: 'branch-weather',
            name: 'Météo',
            description: 'Température, météo, vent ou pluie dans une ville',
            blocks: [
              {
                id: 'api-w',
                type: 'api',
                provider: 'weather',
                fallbackParam: 'Paris',
              },
              {
                id: 'llm-w',
                type: 'llm',
                persona: 'Présentateur météo clair et factuel',
                thinkingLevel: 'minimal',
              },
              {
                id: 'a2ui-w',
                type: 'a2ui',
                dataSource: 'auto',
                components: {
                  card: true,
                  carousel: false,
                  gauge: true,
                  actionButtons: true,
                },
                customTitle: '',
                customSubtitle: '',
                customDescription: '',
                customBadge: '',
                customGaugeLabel: '',
                customGaugeValue: 80,
                customButtons: [],
              },
            ],
          },
          {
            id: 'branch-pokemon',
            name: 'Pokémon',
            description: 'Stats, PV, attaque, vitesse ou types d’un Pokémon',
            blocks: [
              {
                id: 'api-p',
                type: 'api',
                provider: 'pokemon',
                fallbackParam: 'Dracaufeu',
              },
              {
                id: 'llm-p',
                type: 'llm',
                persona: 'Analyste stratégique concis',
                thinkingLevel: 'minimal',
              },
              {
                id: 'a2ui-p',
                type: 'a2ui',
                dataSource: 'auto',
                components: {
                  card: true,
                  carousel: false,
                  gauge: true,
                  actionButtons: true,
                },
                customTitle: '',
                customSubtitle: '',
                customDescription: '',
                customBadge: '',
                customGaugeLabel: '',
                customGaugeValue: 80,
                customButtons: [],
              },
            ],
          },
          {
            id: 'branch-nutrition',
            name: 'Nutrition',
            description: 'Nutri-Score, calories, sucres ou infos sur un produit alimentaire',
            blocks: [
              {
                id: 'api-n',
                type: 'api',
                provider: 'nutrition',
                fallbackParam: 'Nutella',
              },
              {
                id: 'llm-n',
                type: 'llm',
                persona: 'Coach sportif direct et pédagogue',
                thinkingLevel: 'minimal',
              },
              {
                id: 'a2ui-n',
                type: 'a2ui',
                dataSource: 'auto',
                components: {
                  card: true,
                  carousel: true,
                  gauge: true,
                  actionButtons: true,
                },
                customTitle: '',
                customSubtitle: '',
                customDescription: '',
                customBadge: '',
                customGaugeLabel: '',
                customGaugeValue: 80,
                customButtons: [],
              },
            ],
          },
        ],
      },
    },
  },
];
