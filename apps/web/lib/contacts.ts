import type { MapPoint } from '@/lib/api';

/** Sjedište i telefonski imenik Ministarstva (javni podaci sa mtto.gov.ba). */
export const HQ: MapPoint = { id: 'mtto-hq', layer: 'PROJEKT', name: 'Ministarstvo trgovine, turizma i zaštite okoliša HNK', description: 'Braće Fejića bb, 88000 Mostar · +387 36 551 823', lat: 43.3436, lng: 17.8128, link: null };
export const tel = (p: string) => `tel:${p.replace(/\s/g, '')}`;
export const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=Bra%C4%87e+Fej%C4%87a+bb%2C+Mostar';
/** [odjel, opis, e-pošta, telefon, hitno] */
export const DIRECTORY: [string, string, string | null, string, boolean?][] = [
  ['Centrala ministarstva', 'Glavni prijem poziva', 'info@mtto.gov.ba', '+387 36 551 823'],
  ['Kabinet ministra', '', 'ministar@mtto.gov.ba', '+387 36 551 823'],
  ['Tajništvo', 'Vesna Krešić', 'tajnik@mtto.gov.ba', '+387 36 552 807'],
  ['Odnosi s javnošću i mediji', 'Upiti novinara', null, '+387 36 552 922'],
  ['Inspekcijski poslovi', 'Božana Babić · hitne prijave zagađenja', null, '+387 36 552 103', true],
];
