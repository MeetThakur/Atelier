export type Role = 'top' | 'bottom' | 'full' | 'shoes' | 'extra';

const PATTERNS: [Role, RegExp][] = [
  ['full', /dress|jumpsuit|overall|suit|gown|romper|saree|sari|kurta/i],
  ['shoes', /shoe|sneaker|boot|trainer|heel|sandal|loafer|footwear/i],
  ['bottom', /bottom|trouser|pant|jean|denim|skirt|short|legging|chino/i],
  ['top', /top|shirt|tee|blouse|knit|sweater|jumper|hoodie|jacket|coat|outerwear|blazer|cardigan|layer/i],
];

export const roleOf = (category: string): Role =>
  PATTERNS.find(([, pattern]) => pattern.test(category))?.[0] ?? 'extra';

const SINGULAR: Record<string, string> = {
  Tops: 'top',
  Bottoms: 'bottoms',
  Dresses: 'dress',
  Shoes: 'shoes',
  Accessories: 'accessory',
};

export const singular = (category: string): string => SINGULAR[category] ?? category.toLowerCase();
