export type Role = 'top' | 'bottom' | 'full' | 'shoes' | 'extra';

const words = (list: string) => new Set(list.split(' '));

const NOUNS: [Role, Set<string>][] = [
  ['full', words('dress gown jumpsuit playsuit romper overall dungaree suit saree sari kurta lehenga')],
  ['shoes', words('shoe sneaker boot trainer heel sandal loafer slipper footwear')],
  ['bottom', words('bottom trouser pant jean skirt shorts legging chino jogger culotte')],
  ['top', words('top shirt tee blouse sweater jumper hoodie jacket coat blazer cardigan pullover vest polo parka outerwear knitwear layer')],
  ['extra', words('accessory bag belt hat cap scarf glove sock tie watch jewellery jewelry sunglasses')],
];
const MATERIALS: [Role, Set<string>][] = [
  ['bottom', words('denim')],
  ['top', words('knit')],
];

const forms = (word: string) => [word, word.replace(/s$/, ''), word.replace(/es$/, ''), word.replace(/ies$/, 'y'), word.replace(/wear$/, '')];

function find(table: [Role, Set<string>][], word: string): Role | undefined {
  const options = forms(word);
  const exact = table.find(([, nouns]) => options.some((form) => nouns.has(form)));
  if (exact) return exact[0];
  return table.find(([, nouns]) => [...nouns].some((noun) => noun.length > 3 && options.some((form) => form.endsWith(noun))))?.[0];
}

export function roleOf(category: string): Role {
  const parts = category.toLowerCase().split(/[&/,+(]|\band\b/).map((part) => part.match(/\p{L}+/gu)?.reverse() ?? []);
  for (const table of [NOUNS, MATERIALS]) {
    for (const part of parts) {
      for (const word of part) {
        const role = find(table, word);
        if (role) return role;
      }
    }
  }
  return 'extra';
}

const SINGULAR: Record<string, string> = {
  Tops: 'top',
  Bottoms: 'bottoms',
  Dresses: 'dress',
  Shoes: 'shoes',
  Accessories: 'accessory',
};

export const singular = (category: string): string => SINGULAR[category] ?? category.toLowerCase();
