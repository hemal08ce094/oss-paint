// The price list the site starts with. Once the Google Sheet is connected, its Prices tab
// replaces this list. backend/Code.gs fills a new sheet with the same rows.
// [service, company, item, details, size, lowest, highest, GST, link, checked on]
const D = '17 Dec 2026';
const AP = 'https://aapkapainter.com/resources/painting-cost-calculator', VH = 'https://vishwaspaints.com/blog/complete-house-painting-costing/';
const DP = 'https://delhipaintingcompany.com/house-painting-cost-delhi/', BP = 'https://bestpainters.in/house-painting-cost';
const HP = 'https://www.hamarapainter.com/painting-cost-per-sqft-delhi-price-list', WP = 'https://wallpainters.in/painting-cost-calculator';
const DE = 'https://delhipaintingcompany.com/blog/exterior-painting-cost-delhi/', DW = 'https://delhipaintingcompany.com/blog/wood-polishing-cost-delhi/';
const HR = 'https://home-run.co/pages/price-list/all-paints', NS = 'GST not stated', GU = 'Typical rates from the company guide, not a quote.';
const IN = 'Interior painting', EX = 'Exterior painting', WA = 'Waterproofing', WM = 'Wood and metal finishes', TS = 'Tools and sundries';
const homes = (by, item, details, link, ...p) => p.map(([lo, hi], i) => [IN, by, item, details, `${i + 1} BHK`, lo, hi, NS, link, D]);
const sqft = (service, by, item, details, lo, hi, gst, link) => [service, by, item, details, 'per sq ft', lo, hi, gst, link, D];
const item = (service, by, name, use, size, price, gst, link) => [service, by, name, use, size, price, '', gst, link, D];

const PI = 'Interior paint products', PE = 'Exterior paint products', PW = 'Wood finish products', PD = 'Waterproofing products';
const packs = (group, name, use, ...sizes) => sizes.map(([size, price]) => item(group, 'HomeRun', name, use, size, price, NS, HR));

export const PRICES = [
  ...homes('AapkaPainter', 'Economy repaint', 'Cleaning, primer, putty, two coats and labour.', AP, [18000, 25000], [25000, 38000], [38000, 55000]),
  ...homes('AapkaPainter', 'Premium repaint', 'Cleaning, primer, putty, two coats and labour.', AP, [30000, 40000], [45000, 60000], [65000, 85000]),
  ...homes('Vishwas Homes', 'Economy repaint', `Indore. ${GU}`, VH, [22000, 28000], [38000, 48000], [58000, 72000]),
  ...homes('Vishwas Homes', 'Premium repaint', `Indore. ${GU}`, VH, [36000, 46000], [62000, 78000], [92000, 118000]),
  ...homes('Delhi Painting Company', 'Standard repaint', `Delhi NCR. ${GU}`, DP, [15400, 23400], [21000, 30000], [46000, 58000]),
  ...homes('Delhi Painting Company', 'Premium repaint', `Delhi NCR. ${GU}`, DP, [22000, 32500], [32000, 45000], [65000, 80000]),
  ...homes('BestPainters', 'Standard repaint', GU, BP, [10000, 14000], [14000, 20000], [20000, 28000]),

  sqft(EX, 'HamaraPainter', 'Acrylic exterior paint', 'Delhi NCR rate card.', 16, 25, NS, HP),
  sqft(EX, 'HamaraPainter', 'Apex or Ultima weatherproof', 'Delhi NCR rate card. Scaffolding is extra.', 26, 45, NS, HP),
  sqft(EX, 'AapkaPainter', 'Exterior paint, Delhi', 'Paint and labour.', 14, 25, 'GST included', 'https://aapkapainter.com/blog/painting-cost-in-delhi/'),
  sqft(EX, 'AapkaPainter', 'Exterior paint, Mumbai', 'Paint and labour.', 18.5, 32, 'GST included', 'https://aapkapainter.com/blog/painting-cost-in-mumbai/'),
  sqft(EX, 'Wallpainters', 'Economy exterior', 'From the company calculator.', 15, 22, NS, WP),
  sqft(EX, 'Wallpainters', 'Premium exterior', 'From the company calculator.', 22, 35, NS, WP),
  sqft(EX, 'Delhi Painting Company', 'Weather resistant paint', `Delhi NCR. ${GU}`, 18, 27, NS, DE),
  sqft(EX, 'Vishwas Homes', 'Standard exterior', `Indore. ${GU}`, 18, 26, NS, VH),

  sqft(WA, 'HamaraPainter', 'Terrace waterproofing', 'Delhi NCR rate card.', 35, 65, NS, HP),
  sqft(WA, 'Delhi Painting Company', 'Terrace waterproofing', `Delhi NCR. ${GU}`, 50, 80, NS, DP),
  sqft(WA, 'Houseyog', 'Chemical coating', 'Typical market rate from its guide.', 25, 60, NS, 'https://www.houseyog.com/blog/waterproofing-cost-per-sq-ft-india/'),
  sqft(WA, 'HomeTriangle', 'Brick bat coba', 'Typical market rate from its guide.', 80, 120, NS, 'https://hometriangle.com/blogs/terrace-waterproofing-cost-in-india-2026-per-sq-ft-rates-by-method-city/'),
  sqft(WA, 'HomeTriangle', 'PU membrane', 'Typical market rate from its guide.', 120, 220, NS, 'https://hometriangle.com/blogs/terrace-waterproofing-cost-in-india-2026-per-sq-ft-rates-by-method-city/'),

  sqft(WM, 'HamaraPainter', 'Enamel on gates and grilles', 'Delhi NCR rate card.', 22, 38, NS, HP),
  sqft(WM, 'HamaraPainter', 'Melamine polish on wood', 'Delhi NCR rate card.', 110, 170, NS, HP),
  sqft(WM, 'HamaraPainter', 'PU polish on wood', 'Delhi NCR rate card.', 250, 420, NS, HP),
  sqft(WM, 'Delhi Painting Company', 'Melamine polish on wood', `Material and labour. ${GU}`, 100, 160, NS, DW),
  sqft(WM, 'Delhi Painting Company', 'PU polish on wood', `Material and labour. ${GU}`, 250, 350, NS, DW),
  sqft(WM, 'Vishwas Homes', 'Melamine polish on wood', `Indore. ${GU}`, 35, 65, NS, VH),

  ...packs(PI, 'Asian Paints Tractor Sparc', 'Budget interior emulsion. White base.', ['4 L', 480], ['10 L', 1200], ['20 L', 2300]),
  ...packs(PI, 'Asian Paints Tractor Emulsion', 'Everyday interior emulsion. White base.', ['4 L', 740], ['10 L', 1718], ['20 L', 3199]),
  ...packs(PI, 'Asian Paints Apcolite Premium', 'Washable interior emulsion. White base.', ['4 L', 1390], ['10 L', 3360], ['20 L', 6370]),
  ...packs(PI, 'Asian Paints Royale Luxury', 'Stain resistant interior emulsion. White base.', ['4 L', 2469], ['10 L', 5999], ['20 L', 11500]),
  item(PI, 'Moglix', 'Nerolac Beauty Little Master', 'Interior emulsion. White.', '20 L', 3199, 'GST included', 'https://www.moglix.com/nerolac-beauty-little-master-20-litre-white-interior-wall-emulsion-paint-with-fastdrying-low-voc-non-toxic/mp/msnvk1pljny851'),
  item(PI, 'Moglix', 'Birla Opus Style Color Smart', 'Economy interior emulsion. White.', '20 L', 2890, 'GST included', 'https://www.moglix.com/birla-opus-style-color-smart-20-litre-white-economy-interior-emulsion-paint/mp/msn2km1zmjn89v-g'),
  ...packs(PI, 'Asian Paints TruCare Interior Primer', 'Goes on before the first coat.', ['20 L', 3200]),
  ...packs(PI, 'Birla White WallCare Putty', 'Fills and levels the wall before primer.', ['30 kg', 720]),

  ...packs(PE, 'Asian Paints Ace Sparc', 'Budget exterior emulsion. White base.', ['4 L', 590], ['10 L', 1500], ['20 L', 2700]),
  ...packs(PE, 'Asian Paints Ace', 'Everyday exterior emulsion. White base.', ['4 L', 850], ['10 L', 2012], ['20 L', 3740]),
  ...packs(PE, 'Asian Paints Apex Dust Proof', 'Exterior emulsion for dusty roads. White base.', ['4 L', 1400], ['10 L', 3299], ['20 L', 6190]),
  ...packs(PE, 'Asian Paints Apex Ultima', 'Weatherproof exterior emulsion. White base.', ['4 L', 2150], ['10 L', 5127], ['20 L', 9799]),
  ...packs(PE, 'Asian Paints Apex Ultima Protek', 'Top grade exterior emulsion. White base.', ['4 L', 2379], ['10 L', 5380], ['20 L', 10400]),

  ...packs(PW, 'Asian Paints WoodTech Melamyne Matt', 'Clear matt finish for indoor wood.', ['1 L', 390], ['4 L', 1420], ['20 L', 6100]),
  ...packs(PW, 'Asian Paints WoodTech Melamyne Glossy', 'Clear gloss finish for indoor wood.', ['1 L', 370], ['4 L', 1350], ['20 L', 6000]),
  ...packs(PW, 'Asian Paints WoodTech PU Interior Matt', 'Clear PU finish for doors and furniture.', ['1 L', 820], ['4 L', 3080], ['20 L', 14500]),
  ...packs(PW, 'Asian Paints WoodTech PU Exterior Glossy', 'Clear PU finish for outside wood.', ['1 L', 1030], ['4 L', 3400], ['20 L', 16000]),
  ...packs(PW, 'Asian Paints WoodTech Melamyne Sealer', 'Seals bare wood before melamine.', ['1 L', 390], ['4 L', 1450], ['20 L', 6600]),
  ...packs(PW, 'Asian Paints TruCare Wood Primer', 'White primer before enamel.', ['1 L', 249], ['4 L', 999]),

  ...packs(PD, 'Asian Paints SmartCare Dampblock 2K', 'Two part waterproof coating.', ['3 kg', 500]),
  ...packs(PD, 'Asian Paints SmartCare Hydroloc', 'Waterproof coating.', ['1 L', 510]),
  ...packs(PD, 'Asian Paints SmartCare Epoxy Triblock', 'Epoxy damp barrier.', ['1 kg', 550], ['5 kg', 2700]),
  ...packs(PD, 'Asian Paints SmartCare Crackseal', 'Crack filler.', ['360 g', 160], ['900 g', 340]),
  ...packs(PD, 'Birla White WallSeal Putty', 'Waterproof putty.', ['30 kg', 999]),

  item(TS, 'HomeRun', 'TruCare interior roller', 'Walls and ceilings', '9 inch', 170, NS, HR),
  item(TS, 'N.S. Tools', 'Roller set with sleeve, handle and tray', 'Walls and ceilings', '9 inch', 499, NS, 'https://nstoolsindia.com/product-category/paint-roller/'),
  item(TS, 'HomeRun', 'TruCare exterior roller', 'Rough outside walls', '9 inch', 190, NS, HR),
  item(TS, 'HomeRun', 'TruCare brush', 'Edges, doors and grilles', '2 inch', 40, NS, HR),
  item(TS, 'HomeRun', 'TruCare brush', 'Doors and wide trim', '4 inch', 125, NS, HR),
  item(TS, 'HomeRun', 'Roller tray', 'For 9 inch rollers', 'Each', 115, NS, HR),
  item(TS, 'HomeRun', 'Masking tape', 'Clean edges', '3/4 inch', 40, NS, HR),
  item(TS, 'HomeRun', 'Putty blade', 'Filling and scraping', '6 inch', 9, NS, HR),
];

// What one sq ft of wall costs in two coats, for the calculator.
// [grade, paint, material lowest, material highest, labour lowest, labour highest]
// Read on 17 Dec 2026 from the Vishwas Homes rate table, https://vishwaspaints.com/blog/complete-house-painting-costing/
export const GUIDE = [
  ["Economy", "Paint such as Asian Paints Tractor", 5, 7, 7, 9],
  ["Premium", "Washable paint such as Apcolite Premium", 11, 15, 11, 14],
  ["Luxury", "Stain resistant paint such as Royale Luxury", 18, 24, 14, 19],
];
