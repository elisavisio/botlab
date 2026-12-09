import assert from 'node:assert/strict';
import test from 'node:test';
import { validateA2UIPayload } from '../../shared/a2ui.js';

test('A2UI Zod accepte un payload déclaratif valide complet', () => {
  const res = validateA2UIPayload({
    schemaVersion: 'a2ui/v1',
    surfaceTitle: 'Test Météo',
    components: [
      {
        type: 'card',
        title: 'Brest — 14 °C',
        subtitle: 'Averses de pluie',
        badges: [{ label: 'Parapluie', tone: 'warning' }],
      },
      {
        type: 'gauge',
        label: 'Risque de pluie',
        value: 75,
        min: 0,
        max: 100,
        unit: '%',
        tone: 'amber',
      },
      {
        type: 'action_buttons',
        buttons: [{ label: 'Météo Lyon', payload: 'Météo à Lyon', variant: 'primary' }],
      },
    ],
  });
  assert.equal(res.success, true);
});

test('A2UI Zod bloque une URL javascript: (sécurité anti-XSS)', () => {
  const res = validateA2UIPayload({
    schemaVersion: 'a2ui/v1',
    components: [
      {
        type: 'card',
        title: 'Piège',
        imageUrl: 'javascript:alert(1)',
      },
    ],
  });
  assert.equal(res.success, false);
});

test('A2UI Zod bloque un composant non autorisé (ex. html/script)', () => {
  const res = validateA2UIPayload({
    schemaVersion: 'a2ui/v1',
    components: [
      {
        type: 'html',
        raw: '<script>alert(1)</script>',
      },
    ],
  });
  assert.equal(res.success, false);
});

test('A2UI Zod bloque une jauge incohérente (max <= min)', () => {
  const res = validateA2UIPayload({
    schemaVersion: 'a2ui/v1',
    components: [
      {
        type: 'gauge',
        label: 'Invalide',
        value: 50,
        min: 100,
        max: 10,
      },
    ],
  });
  assert.equal(res.success, false);
});
