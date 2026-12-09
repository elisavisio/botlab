import type { BotFlow, BotExecutionResult } from './bot.js';

export interface MissionProgressSnapshot {
  testedCount: number;
  openedUnderTheHood: boolean;
  triggeredUncertainBranch: boolean;
  usedRealApi: boolean;
  clickedA2UIButton: boolean;
  lastExecution: BotExecutionResult | null;
}

export interface MissionDefinition {
  id: number;
  title: string;
  subtitle: string;
  badge: string;
  goal: string;
  hint: string;
  checklist: {
    id: string;
    label: string;
    check: (flow: BotFlow, progress: MissionProgressSnapshot) => boolean;
  }[];
  solutionFlow: BotFlow;
}

function getAllLeafBlocks(flow: BotFlow) {
  return [
    ...flow.rootBlocks,
    ...(flow.decision ? flow.decision.branches.flatMap((b) => b.blocks) : []),
  ];
}

/**
 * Les 5 Missions progressives de l'atelier BotLab (élèves de 3ème).
 * Chacune dispose de cases à cocher automatiques + un exemple corrigé chargeable en 1 clic.
 */
export const MISSIONS: MissionDefinition[] = [
  {
    id: 1,
    title: 'Bonjour le monde',
    subtitle: 'Mission 1 · Premiers composants A2UI',
    badge: 'Démarrage',
    goal: 'Crée un bot qui accueille l’utilisateur avec une Carte A2UI et au moins 2 Boutons d’action cliquables.',
    hint: 'Ajoute un bloc « Interface A2UI », coche « Carte » et « Boutons d’action », puis teste dans le chat à droite.',
    checklist: [
      {
        id: 'm1-a2ui-card',
        label: 'Ajouter un bloc Interface A2UI avec une Carte activée',
        check: (flow) =>
          getAllLeafBlocks(flow).some(
            (b) => b.type === 'a2ui' && b.components.card,
          ),
      },
      {
        id: 'm1-a2ui-buttons',
        label: 'Activer les Boutons d’action (au moins 2 boutons)',
        check: (flow) =>
          getAllLeafBlocks(flow).some(
            (b) =>
              b.type === 'a2ui' &&
              b.components.actionButtons &&
              (b.dataSource === 'auto' || b.customButtons.length >= 2),
          ),
      },
      {
        id: 'm1-test',
        label: 'Tester ton bot dans le simulateur de chat',
        check: (_flow, progress) => progress.testedCount >= 1,
      },
    ],
    solutionFlow: {
      id: 'mission-1-solution',
      name: 'Mon Premier Bot A2UI',
      author: 'Exemple corrigé',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Dis bonjour ou clique sur un bouton !',
        sampleMessages: ['Bonjour !', 'Qui es-tu ?'],
      },
      rootBlocks: [
        {
          id: 'a2ui-1',
          type: 'a2ui',
          dataSource: 'custom',
          components: {
            card: true,
            carousel: false,
            gauge: false,
            actionButtons: true,
          },
          customTitle: 'Salut ! Je suis AstroBot',
          customSubtitle: 'Ton assistant créé pendant l’atelier de 3ème',
          customDescription:
            'Au lieu d’écrire un long paragraphe, j’affiche une vraie carte interactive et des boutons cliquables.',
          customBadge: 'A2UI Actif',
          customGaugeLabel: 'Énergie',
          customGaugeValue: 95,
          customButtons: [
            { label: 'Découvrir mes pouvoirs', payload: 'Quels sont tes pouvoirs ?' },
            { label: 'Lancer un quiz express', payload: 'Fais-moi un quiz !' },
          ],
        },
      ],
      decision: null,
    },
  },
  {
    id: 2,
    title: 'L’aiguilleur malin',
    subtitle: 'Mission 2 · Routeur gemini-decision-1',
    badge: 'Décision 0-token',
    goal: 'Ajoute le Routeur Décision (gemini-decision-1) avec au moins 2 branches, règle le seuil de confiance pour attraper une phrase piège, puis ouvre « Voir sous le capot ».',
    hint: 'Ajoute un Routeur Décision, règle le curseur vers 75 %, envoie une phrase floue comme « Ça va ? » ou « Blabla » et clique sur « Voir sous le capot ».',
    checklist: [
      {
        id: 'm2-router',
        label: 'Ajouter un Routeur Décision avec au moins 2 branches',
        check: (flow) =>
          flow.decision !== null && flow.decision.branches.length >= 2,
      },
      {
        id: 'm2-uncertain',
        label: 'Tester une phrase piège qui déclenche la branche « Pas sûr »',
        check: (_flow, progress) => progress.triggeredUncertainBranch,
      },
      {
        id: 'm2-hood',
        label: 'Ouvrir « Voir sous le capot » pour observer les probabilités',
        check: (_flow, progress) => progress.openedUnderTheHood,
      },
    ],
    solutionFlow: {
      id: 'mission-2-solution',
      name: 'Bot Aiguilleur Malin',
      author: 'Exemple corrigé',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Teste une vraie question ou une phrase piège (« Ça va ? »)',
        sampleMessages: ['Il pleut à Brest ?', 'Parle-moi de Stranger Things', 'Ça va ?'],
      },
      rootBlocks: [],
      decision: {
        id: 'decision-1',
        type: 'decision',
        confidenceThreshold: 0.75,
        uncertainMessage:
          'Je hésite sur ta demande ! Tu veux plutôt la météo ou des infos sur une série TV ?',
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
                template: 'Branche Météo détectée ! Prochaine étape : connecter la vraie API Open-Meteo.',
              },
            ],
          },
          {
            id: 'branch-series',
            name: 'Séries TV',
            description: 'Questions sur un film, une série TV, un épisode, Netflix ou des acteurs',
            blocks: [
              {
                id: 'text-series',
                type: 'text',
                mode: 'static',
                template: 'Branche Séries TV détectée ! Prochaine étape : connecter la vraie API TVMaze.',
              },
            ],
          },
        ],
      },
    },
  },
  {
    id: 3,
    title: 'Connecté au monde réel',
    subtitle: 'Mission 3 · Les API comme « mains » du bot',
    badge: 'Données réelles',
    goal: 'Branche au moins une vraie API publique (Météo, Séries TV, Pokémon ou Nutrition) sur une branche et teste une vraie requête.',
    hint: 'Dans une branche du Routeur (ou dans le flux), ajoute un bloc « Appel API », choisis par exemple Météo ou Pokémon, puis pose une vraie question.',
    checklist: [
      {
        id: 'm3-api-block',
        label: 'Ajouter un bloc Appel API (Météo, Séries, Pokémon ou Nutrition)',
        check: (flow) => getAllLeafBlocks(flow).some((b) => b.type === 'api'),
      },
      {
        id: 'm3-api-test',
        label: 'Exécuter une vraie requête qui interroge l’API',
        check: (_flow, progress) => progress.usedRealApi,
      },
    ],
    solutionFlow: {
      id: 'mission-3-solution',
      name: 'Bot Connecté Météo & Pokémon',
      author: 'Exemple corrigé',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Demande la météo d’une ville ou les stats d’un Pokémon !',
        sampleMessages: ['Il pleut à Brest ?', 'Donne-moi les stats de Pikachu', 'Quel temps à Lyon ?'],
      },
      rootBlocks: [],
      decision: {
        id: 'decision-1',
        type: 'decision',
        confidenceThreshold: 0.72,
        uncertainMessage:
          'Je n’ai pas compris si tu veux la météo ou un Pokémon. Précise-moi ta question !',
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
              },
            ],
          },
        ],
      },
    },
  },
  {
    id: 4,
    title: 'Adieu le pavé de texte (A2UI)',
    subtitle: 'Mission 4 · Interface sécurisée + Cerveau LLM',
    badge: 'A2UI + LLM',
    goal: 'Remplace la réponse texte par un assemblage visuel A2UI (Carte + Jauge ou Carrousel + Boutons) enrichi par un court commentaire du bloc Cerveau LLM.',
    hint: 'Ajoute un bloc « Cerveau LLM » (choisis un ton amusant !) suivi d’un bloc « Interface A2UI » avec Carte + Jauge + Boutons cochés.',
    checklist: [
      {
        id: 'm4-llm',
        label: 'Ajouter un bloc Cerveau LLM (gemini-3.5-flash-lite) avec un ton',
        check: (flow) => getAllLeafBlocks(flow).some((b) => b.type === 'llm'),
      },
      {
        id: 'm4-a2ui-rich',
        label: 'Assembler une Interface A2UI avec au moins 2 composants (ex. Carte + Jauge)',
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
        label: 'Tester et cliquer sur un bouton A2UI directement dans le chat',
        check: (_flow, progress) =>
          progress.clickedA2UIButton ||
          (progress.lastExecution?.a2ui !== null && progress.usedRealApi),
      },
    ],
    solutionFlow: {
      id: 'mission-4-solution',
      name: 'Ciné & Poké A2UI',
      author: 'Exemple corrigé',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Demande une série TV ou un Pokémon pour voir le rendu A2UI !',
        sampleMessages: ['Parle-moi de Stranger Things', 'Stats de Dracaufeu', 'Nutri-Score du Nutella'],
      },
      rootBlocks: [],
      decision: {
        id: 'decision-1',
        type: 'decision',
        confidenceThreshold: 0.72,
        uncertainMessage:
          'Je sais chercher des séries TV et des Pokémon ! Dis-moi lequel tu préfères.',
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
                persona: 'Critique ciné passionné et un peu taquin',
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
                persona: 'Professeur Pokémon enthousiaste',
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
    title: 'Défi Architecte Solution',
    subtitle: 'Mission 5 · Ton super-agent complet',
    badge: 'Boss final',
    goal: 'Combine au moins 2 API différentes, un routeur calibré, une gestion du doute et une interface A2UI, puis partage ton bot au tableau !',
    hint: 'Utilise 3 branches (ex. Météo, Pokémon, Nutrition ou Séries), personnalise les tons LLM, vise 16/20 étoiles et clique sur « Partager au tableau ».',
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
        label: 'Inclure une interface A2UI riche (Carte + Jauge ou Carrousel + Boutons)',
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
    solutionFlow: {
      id: 'mission-5-solution',
      name: 'Super-Agent Multi-Services',
      author: 'Exemple corrigé',
      input: {
        id: 'input-1',
        type: 'input',
        welcomePrompt: 'Teste mes 3 super-pouvoirs : Météo, Pokémon ou Nutrition !',
        sampleMessages: [
          'Quel temps fait-il à Paris ?',
          'Montre-moi Dracaufeu',
          'Nutri-Score des Prince de Lu',
          'Tu aimes les licornes ?',
        ],
      },
      rootBlocks: [],
      decision: {
        id: 'decision-1',
        type: 'decision',
        confidenceThreshold: 0.74,
        uncertainMessage:
          'Oups, cette question dépasse mes spécialités ! Je peux vérifier la météo, analyser un Pokémon ou scanner le Nutri-Score d’un aliment.',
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
                persona: 'Présentateur météo dynamique et rassurant',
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
                persona: 'Coach dresseur stratégique',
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
                persona: 'Coach sportif sympa et bienveillant',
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

/**
 * Bot de départ minimal pour que l'élève démarre sur un canevas propre à la Mission 1.
 */
export const STARTER_BOT_FLOW: BotFlow = {
  id: 'starter-bot',
  name: 'Mon BotLab',
  author: 'Élève',
  input: {
    id: 'input-1',
    type: 'input',
    welcomePrompt: 'Écris un message ci-dessous pour tester ton bot.',
    sampleMessages: ['Bonjour !', 'Il pleut à Brest ?'],
  },
  rootBlocks: [
    {
      id: 'text-start',
      type: 'text',
      mode: 'static',
      template:
        'Bonjour {{prenom}} ! Pour l’instant je ne sais dire que du texte simple. Essaie d’ajouter une Interface A2UI ou un Routeur Décision !',
    },
  ],
  decision: null,
};
