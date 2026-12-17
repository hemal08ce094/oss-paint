// Prices other companies publish on their own websites, in AED, read on the date below.
// Recheck each source before changing CHECKED. A price is [low, high]; no high means "from".
export const CHECKED = '17 December 2026';

const HOME = [['studio', 'Studio'], ['b1', '1 bed'], ['b2', '2 bed'], ['b3', '3 bed'], ['villa', '3 bed villa or townhouse']];
const samra = 'https://samrafitout.com/painting-cost-dubai/', elite = 'https://elitefix.ae/services/painting-dubai/';
const abdulla = 'https://abdullacarpentryest.ae/painting-services-dubai/';

export const SERVICES = {
  interior: {
    title: 'Interior painting', object: 'roller', cta: 'Compare painters',
    line: 'One room or the whole place, with furniture moved and covered.',
    ask: { kind: 'choice', label: 'Size of home', options: HOME, start: 'b2' },
    rows: [
      { id: 'dubai-painters', by: 'Dubai Painters', url: 'https://dubaipainters.ae/', note: 'Standard repaint with primer, small crack filling and floor protection.', vat: 'VAT not stated',
        price: { studio: [550], b1: [750], b2: [1350], b3: [2400], villa: [5250] } },
      { id: 'elitefix', by: 'EliteFix', url: elite, note: 'Walls and ceilings with standard preparation and dust sheets.', vat: 'VAT included',
        price: { studio: [399], b1: [399], b2: [599], b3: [899], villa: [899] } },
      { id: 'samra', by: 'Samra Facilities', url: samra, note: 'Paint, preparation and two coats.', vat: 'Plus VAT',
        price: { studio: [800, 1600], b1: [1200, 1800], b2: [1800, 2400], b3: [2400, 3200], villa: [3500, 6500] } },
      { id: 'paintingservice', by: 'PaintingService.ae', url: 'https://paintingservice.ae/painting-cost-dubai-guide/', note: 'Labour, paint, primer, masking, furniture protection and cleanup.', vat: 'VAT not stated',
        price: { studio: [800, 1400], b1: [1200, 2000], b2: [1800, 3200], b3: [2500, 4500], villa: [3500, 6000] } },
    ],
  },
  exterior: {
    title: 'Exterior painting', object: 'ladder', cta: 'Compare exterior rates',
    line: 'Weatherproof coats for walls that get sun and rain all year.',
    ask: { kind: 'amount', label: 'Outside wall area', unit: 'sq m', one: 'sq m', start: 200, min: 10, max: 5000, step: 10 },
    rows: [
      { id: 'vision-three', by: 'Vision Three', url: 'https://visionthree.ae/painting-cost-dubai-2026-price-guide/', note: 'Standard or weatherproof system. The company calls this an indicative range.', vat: 'Plus VAT', rate: [20, 40] },
      { id: 'samra', by: 'Samra Facilities', url: samra, note: 'Paint, preparation and two coats. Final price after a site visit.', vat: 'Plus VAT', rate: [45, 65] },
      { id: 'elitefix', by: 'EliteFix', url: elite, note: 'Standard preparation and paint.', vat: 'VAT included', rate: [149] },
      { id: 'abdulla', by: 'Abdulla Carpentry', url: abdulla, note: 'UV-stable wall coating. Listed as AED 18 to 32 per sq ft, converted here.', vat: 'VAT not stated', rate: [194, 344] },
    ],
  },
  waterproofing: {
    title: 'Waterproofing', object: 'drops', cta: 'Compare roof rates',
    line: 'Terraces, bathrooms and outside walls, sealed before they are painted.',
    ask: { kind: 'amount', label: 'Roof or terrace area', unit: 'sq m', one: 'sq m', start: 100, min: 5, max: 5000, step: 5 },
    rows: [
      { id: 'maawa', by: 'Maawa', url: 'https://www.maawa.ae/blog/roof-waterproofing-cost-dubai', note: 'A typical Dubai range from the company guide, not its own quote.', vat: 'VAT not stated', rate: [25, 80] },
      { id: 'dryguard', by: 'DryGuard', url: 'https://www.dryguard.ae/blog/roof-waterproofing-cost-dubai-2026/', note: 'A typical Dubai range from the company guide, not its own quote.', vat: 'VAT not stated', rate: [45, 130] },
      { id: 'rainsafe', by: 'RainSafe', url: 'https://rainsafe.ae/villa-waterproofing-cost-dubai/', note: 'One rate for a complete seven-layer roof system.', vat: 'VAT not stated', rate: [210, 210] },
    ],
  },
  'wood-metal': {
    title: 'Wood and metal finishes', object: 'planks', cta: 'Compare door prices',
    line: 'Doors, windows, grilles and gates, sanded back and coated.',
    ask: { kind: 'amount', label: 'Number of doors', unit: 'doors', one: 'door', start: 4, min: 1, max: 200, step: 1 },
    rows: [
      { id: 'dubai-repairs', by: 'Dubai Repairs', url: 'https://dubairepairs.org/our-services/painting-services-in-dubai/interior-door-painting/', note: 'Single door, labour only: filling, priming and two coats.', vat: 'VAT not stated', rate: [150] },
      { id: 'elitefix', by: 'EliteFix', url: elite, note: 'Door or frame in enamel.', vat: 'VAT included', rate: [199] },
      { id: 'samra', by: 'Samra Facilities', url: samra, note: 'Interior door, both sides, brushed, with paint and preparation.', vat: 'Plus VAT', rate: [499, 799] },
      { id: 'abdulla', by: 'Abdulla Carpentry', url: abdulla, note: 'Door and frame taken off, stripped, sprayed in a booth and rehung.', vat: 'VAT not stated', rate: [700, 1800] },
    ],
  },
  paint: {
    title: 'Paint supply', object: 'tins', cta: 'Shop paint prices', shop: true,
    line: 'A single tin for a touch-up or a bulk order for a site.',
    rows: [
      { id: 'np-801-18', name: 'National Paints 801 eggshell emulsion, off-white', use: 'Interior walls', size: '18 L', litres: 18, by: 'SupplyVan', url: 'https://supplyvan.com/national-paints-eggshell-emulsion-paint-801-water-based-matt-18-ltrs-off-white.html', vat: 'VAT included', rate: [203.5, 203.5] },
      { id: 'jotun-fenomastic-18', name: 'Jotun Fenomastic Pure Colours, matt white', use: 'Interior walls', size: '18 L', litres: 18, by: 'The Hardware Stop', url: 'https://thehardwarestop.com/home/fenomastic-pure-colors-emulsion-matt-white/', vat: 'VAT not stated', rate: [382.8, 382.8] },
      { id: 'np-water-36', name: 'National water based paint, white', use: 'Interior walls, small tin', size: '3.6 L', litres: 3.6, by: 'SupplyVan', url: 'https://www.supplyvan.com/brands/national-paints', vat: 'VAT included', rate: [30, 30] },
      { id: 'jotashield-18', name: 'Jotun Jotashield Eterna Smooth, white', use: 'Exterior walls', size: '18 L', litres: 18, by: 'ACE', url: 'https://www.aceuae.com/en/products/jotun-jotashield-eterna-smooth-exterior-paint-18-l-white/2298843', vat: 'VAT not stated', rate: [729, 729] },
      { id: 'np-wood-primer-4', name: 'National Paints wood primer, white', use: 'Primer for wood', size: '4 L', litres: 4, by: 'SupplyVan', url: 'https://www.supplyvan.com/national-paints-wood-primer-4-ltrs-white.html', vat: 'VAT included', rate: [53.5, 53.5] },
      { id: 'np-enamel-18', name: 'National Paints 800 synthetic enamel, gloss white', use: 'Wood and metal', size: '18 L', litres: 18, by: 'SupplyVan', url: 'https://www.supplyvan.com/national-paints-synthetic-enamel-paint-gloss-18-ltrs-white.html', vat: 'VAT included', rate: [279, 279] },
    ],
  },
  tools: {
    title: 'Tools and sundries', object: 'brush', cta: 'Shop tool prices', shop: true,
    line: 'Brushes, rollers, trays, tape and sandpaper to go with it.',
    rows: [
      { id: 'goodhome-18', name: 'GoodHome roller frame and medium pile sleeve', size: '18 cm', by: 'ACE', url: 'https://www.aceuae.com/en/products/goodhome-medium-pile-roller-frame-sleeve-18-cm/2240990', vat: 'VAT not stated', rate: [10.5, 10.5] },
      { id: 'beorol-9', name: 'Libero Big Blue roller with cage handle', size: '9 inch', by: 'Beorol', url: 'https://www.beorol.ae/sets-handle-roller/66-paint-roller-libero-big-blue-9-fi1-cage-set', vat: 'VAT not stated', rate: [14.92, 14.92] },
      { id: 'beorol-spring', name: 'Tray, brush and mini roller set', size: 'Set of 3', by: 'Beorol', url: 'https://www.beorol.ae/combined-painting-sets/525-spring-set-small-green-tray-brush-mini-roller', vat: 'VAT not stated', rate: [24.27, 24.27] },
      { id: 'rollroy-pole', name: 'Roll Roy telescopic pole', size: '2 m', by: 'ACE', url: 'https://www.aceuae.com/en/products/roll-roy-telescopic-pole-2-m/899277', vat: 'VAT not stated', rate: [25, 25] },
      { id: 'rollroy-set', name: 'Roll Roy roller set with extension pole', size: 'Set of 3', by: 'ACE', url: 'https://www.aceuae.com/en/products/roll-roy-roller-set-with-extension-pole-set-of-3/322701', vat: 'VAT not stated', rate: [29, 29] },
      { id: 'libero-5', name: 'Libero paint set', size: '5 pieces', by: 'Beorol', url: 'https://www.beorol.ae/combined-painting-sets/2176-paint-set-libero-5pcs', vat: 'VAT not stated', rate: [34.01, 34.01] },
      { id: 'brush-pro', name: 'Professional brush set', size: 'Set', by: 'Beorol', url: 'https://www.beorol.ae/combined-painting-sets/2179-brush-set-professional', vat: 'VAT not stated', rate: [39.68, 39.68] },
    ],
  },
};

export const num = n => n.toLocaleString('en', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = ([lo, hi]) => (hi === undefined || hi === null ? `From AED ${num(lo)}` : hi === lo ? `AED ${num(lo)}` : `AED ${num(lo)} to ${num(hi)}`);
