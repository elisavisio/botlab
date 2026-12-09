import { z } from 'zod';

/**
 * Validateur strict d'URL sécurisée pour les images A2UI.
 * Autorise uniquement HTTPS (aucun javascript:, data:, ni injection HTML).
 */
const SafeImageUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(
    (url) => {
      try {
        const parsed = new URL(url);
        return parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Seules les URL HTTPS sont autorisées pour les images A2UI.' },
  );

export const BadgeToneSchema = z.enum([
  'neutral',
  'info',
  'success',
  'warning',
  'danger',
]);

export const A2UIBadgeSchema = z
  .object({
    label: z.string().trim().min(1).max(40),
    tone: BadgeToneSchema.default('neutral'),
  })
  .strict();

export const A2UIMetaItemSchema = z
  .object({
    label: z.string().trim().min(1).max(32),
    value: z.string().trim().min(1).max(60),
  })
  .strict();

/**
 * Composant 1 : Carte (Card)
 * Affiche une fiche structurée (image, titre, sous-titre, badges, métadonnées).
 */
export const A2UICardComponentSchema = z
  .object({
    type: z.literal('card'),
    title: z.string().trim().min(1).max(120),
    subtitle: z.string().trim().max(160).optional(),
    description: z.string().trim().max(420).optional(),
    imageUrl: SafeImageUrlSchema.optional(),
    imageAlt: z.string().trim().max(120).optional(),
    badges: z.array(A2UIBadgeSchema).max(6).optional(),
    meta: z.array(A2UIMetaItemSchema).max(6).optional(),
  })
  .strict();

export const A2UICarouselItemSchema = z
  .object({
    title: z.string().trim().min(1).max(100),
    subtitle: z.string().trim().max(120).optional(),
    description: z.string().trim().max(200).optional(),
    imageUrl: SafeImageUrlSchema.optional(),
    badges: z.array(A2UIBadgeSchema).max(3).optional(),
    actionPayload: z.string().trim().min(1).max(120).optional(),
  })
  .strict();

/**
 * Composant 2 : Carrousel (Carousel)
 * Liste horizontale défilable de cartes pré-validées.
 */
export const A2UICarouselComponentSchema = z
  .object({
    type: z.literal('carousel'),
    title: z.string().trim().max(100).optional(),
    items: z.array(A2UICarouselItemSchema).min(1).max(6),
  })
  .strict();

export const GaugeToneSchema = z.enum([
  'emerald',
  'amber',
  'rose',
  'sky',
  'indigo',
]);

/**
 * Composant 3 : Jauge (Gauge)
 * Indicateur visuel chiffré (note, stats Pokémon, risque de pluie, Nutri-Score).
 */
export const A2UIGaugeComponentSchema = z
  .object({
    type: z.literal('gauge'),
    label: z.string().trim().min(1).max(80),
    value: z.number().finite(),
    min: z.number().finite().default(0),
    max: z.number().finite().default(100),
    unit: z.string().trim().max(16).optional(),
    displayValue: z.string().trim().max(32).optional(),
    subtitle: z.string().trim().max(120).optional(),
    tone: GaugeToneSchema.default('sky'),
  })
  .strict();

export const A2UIActionButtonSchema = z
  .object({
    label: z.string().trim().min(1).max(48),
    payload: z.string().trim().min(1).max(140),
    variant: z.enum(['primary', 'secondary']).default('secondary'),
  })
  .strict();

/**
 * Composant 4 : Boutons d'action (ActionButtons)
 * Suggestions cliquables qui renvoient une requête structurée au bot.
 */
export const A2UIActionButtonsComponentSchema = z
  .object({
    type: z.literal('action_buttons'),
    prompt: z.string().trim().max(120).optional(),
    buttons: z.array(A2UIActionButtonSchema).min(1).max(4),
  })
  .strict();

/**
 * Composant complémentaire : Texte court (caption ou commentaire LLM)
 */
export const A2UITextComponentSchema = z
  .object({
    type: z.literal('text'),
    content: z.string().trim().min(1).max(600),
    tone: z.enum(['default', 'muted', 'highlight']).default('default'),
  })
  .strict();

/**
 * Union discriminée stricte de tous les composants autorisés dans le catalogue A2UI.
 */
export const A2UIComponentSchema = z.discriminatedUnion('type', [
  A2UICardComponentSchema,
  A2UICarouselComponentSchema,
  A2UIGaugeComponentSchema,
  A2UIActionButtonsComponentSchema,
  A2UITextComponentSchema,
]);

/**
 * Enveloppe globale d'un payload A2UI validé par Zod.
 * Principe de sécurité A2UI : l'agent renvoie uniquement des données déclaratives
 * assemblant des composants natifs pré-validés (zéro HTML/JS arbitraire).
 */
export const A2UIPayloadSchema = z
  .object({
    schemaVersion: z.literal('a2ui/v1'),
    surfaceTitle: z.string().trim().max(120).optional(),
    components: z.array(A2UIComponentSchema).min(1).max(8),
  })
  .strict()
  .superRefine((payload, ctx) => {
    payload.components.forEach((comp, idx) => {
      if (comp.type === 'gauge' && comp.max <= comp.min) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['components', idx, 'max'],
          message: 'La borne max de la jauge doit être supérieure à min.',
        });
      }
    });
  });

export type A2UIBadge = z.infer<typeof A2UIBadgeSchema>;
export type A2UICardComponent = z.infer<typeof A2UICardComponentSchema>;
export type A2UICarouselComponent = z.infer<typeof A2UICarouselComponentSchema>;
export type A2UIGaugeComponent = z.infer<typeof A2UIGaugeComponentSchema>;
export type A2UIActionButtonsComponent = z.infer<typeof A2UIActionButtonsComponentSchema>;
export type A2UITextComponent = z.infer<typeof A2UITextComponentSchema>;
export type A2UIComponent = z.infer<typeof A2UIComponentSchema>;
export type A2UIPayload = z.infer<typeof A2UIPayloadSchema>;

/**
 * Valide un JSON inconnu contre le schéma strict A2UI.
 */
export function validateA2UIPayload(input: unknown) {
  return A2UIPayloadSchema.safeParse(input);
}
