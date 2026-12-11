/**
 * Bibliothèque légère d'images et de vidéos HTTPS publiques prêtes à l'emploi
 * pour permettre aux élèves de tester immédiatement des réponses riches (Image / Vidéo)
 * sans perdre de temps à chercher des URL directes.
 */

export interface MediaPreset {
  label: string;
  url: string;
  caption: string;
}

export const IMAGE_PRESETS: MediaPreset[] = [
  {
    label: 'Train',
    url: 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=800&q=80',
    caption: 'Voici un train à grande vitesse.',
  },
  {
    label: 'Voiture',
    url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
    caption: 'Voici une voiture de sport.',
  },
  {
    label: 'Moto',
    url: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
    caption: 'Voici une moto sur la route.',
  },
  {
    label: 'Océan',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
    caption: 'Vue sur la mer au coucher du soleil.',
  },
  {
    label: 'Pikachu',
    url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png',
    caption: 'Voici Pikachu (illustration officielle).',
  },
  {
    label: 'Espace',
    url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
    caption: 'La Terre vue depuis l’espace.',
  },
];

export const VIDEO_PRESETS: MediaPreset[] = [
  {
    label: 'Animation 3D (15s)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    caption: 'Courte vidéo d’animation (15 s).',
  },
  {
    label: 'Aventure & Paysage (15s)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    caption: 'Extrait vidéo paysage & aventure.',
  },
  {
    label: 'Action & Route (15s)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    caption: 'Extrait vidéo route & mouvement.',
  },
  {
    label: 'Fleur (5s · CC0)',
    url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    caption: 'Courte vidéo nature (5 s).',
  },
];
