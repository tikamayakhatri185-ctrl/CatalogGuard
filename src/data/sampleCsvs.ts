import type { ValidationProfile } from '../types/catalog';

export const SAMPLE_STANDARD_CSV = `handle,title,sku,price,compare_at_price,inventory_qty,vendor,product_type,tags,image_url,description,updated_at
  ceramic-pour-over-kettle ,  Ceramic Pour-Over Kettle  ,KTL-101,49.9,59.99,24,Northwind Coffee,Kitchen,"coffee, kettle, ceramic",https://cdn.example.com/images/kettle-main.jpg,"Matte stoneware pour-over kettle with precision spout for controlled extraction.",2026-09-14
linen-apron-olive,Linen Bistro Apron,APR-202,38.00,32.00,15,Loom & Co,Apparel,"apron, linen",http://cdn.example.com/images/apron.jpg,"Heavyweight washed linen apron with adjustable cross-back straps.",2026/09/15
brass-desk-lamp,,LMP-303,-19.99,85.00,-4,,Lighting,"lamp, brass",notaurl,,2026-09-16
oak-serving-board,Oak Serving Board,KTL-101,64.00,64.00,abc,Timbercraft,Kitchen,"kitchen, serving",https://cdn.example.com/images/kettle-main.jpg,"Hand-finished white oak board for bread and charcuterie.",2026-09-17
ceramic-pour-over-kettle,Ceramic Pour-Over Kettle Duplicate Handle,KTL-105,,65.00,10,Northwind Coffee,Kitchen,"coffee, kettle",https://cdn.example.com/images/kettle-alt.jpg,"Spare handle check row with missing price and duplicate handle.",2026-09-18
merino-knit-beanie,Merino Wool Ribbed Beanie in Charcoal Heather - Limited Edition Seasonal Run For Cold Weather Commuters And Outdoor Trails,BNE-404,34.50,,120,Alpine Knit,Accessories,"winter, wool",https://cdn.example.com/images/beanie.jpg,"Soft 100% extra-fine merino wool knit hat.",2026-09-19
travel-espresso-tamper,Hi,TMP-505,29.00,45.00,8,Northwind Coffee,Coffee Gear,"espresso, tamper",https://cdn.example.com/images/tamper.jpg,"Compact calibrated 58.5mm espresso tamper.",2026-09-20
stainless-french-press,Stainless Steel French Press,,58.00,,18,Northwind Coffee,Kitchen,"coffee, press",https://cdn.example.com/images/french-press.jpg,"Double-wall insulated stainless steel coffee press with fine mesh filter.",2026-09-21
`;

export const SAMPLE_SHOPIFY_CSV = `Handle,Title,Body (HTML),Vendor,Product Category,Type,Tags,Published,Option1 Name,Option1 Value,Option2 Name,Option2 Value,Variant SKU,Variant Grams,Variant Inventory Tracker,Variant Inventory Qty,Variant Inventory Policy,Variant Fulfillment Service,Variant Price,Variant Compare At Price,Variant Requires Shipping,Variant Taxable,Image Src,Image Position
classic-merino-crew,Classic Merino Crewneck Sweater,"<p>Breathable midweight merino wool knit sweater for daily wear.</p>",Harbor & Loom,Apparel & Accessories > Clothing > Sweaters,Sweaters,"merino, sweater, mens",TRUE,Size,Small,Color,Navy,MRC-S-NVY,420,shopify,18,deny,manual,98.00,120.00,TRUE,TRUE,https://cdn.example.com/shopify/merino-navy.jpg,1
classic-merino-crew,,,,,,,TRUE,Size,Medium,Color,Navy,MRC-M-NVY,440,shopify,24,deny,manual,98.00,120.00,TRUE,TRUE,https://cdn.example.com/shopify/merino-navy-2.jpg,2
classic-merino-crew,,,,,,,TRUE,Size,Large,Color,Navy,MRC-S-NVY,460,shopify,-3,deny,manual,98.00,85.00,TRUE,TRUE,,
cotton-canvas-tote,  Heavyweight Cotton Canvas Tote  ,,Harbor & Loom,Luggage & Bags > Tote Bags,Bags,"tote, canvas",yes,Color,Natural,,,TOTE-NAT,310,shopify,45,deny,manual,42.5,38.00,TRUE,TRUE,http://cdn.example.com/shopify/tote.jpg,1
cotton-canvas-tote,,,,,,,TRUE,Color,Slate,,,TOTE-SLT,310,shopify,0,continue,manual,invalid-price,48.00,TRUE,TRUE,https://cdn.example.com/shopify/tote.jpg,2
insulated-camp-mug,Insulated Camp Mug,"<p>12oz vacuum insulated camp mug.</p>",Trailhead Supply,Home & Garden > Kitchen & Dining,Drinkware,"mug, camp",TRUE,Title,Default Title,,,MUG-12OZ,280,shopify,60,deny,manual,28.00,34.00,TRUE,TRUE,bad-image-url,1
,Product Missing Handle,"<p>Missing required handle field.</p>",Trailhead Supply,Home & Garden,Drinkware,"mug",TRUE,Title,Default Title,,,MUG-NOH,250,shopify,12,deny,manual,24.00,,TRUE,TRUE,https://cdn.example.com/shopify/mug-2.jpg,1
`;

export const SAMPLE_WOOCOMMERCE_SECURITY_CSV = `handle,title,sku,price,compare_at_price,inventory_qty,vendor,product_type,tags,image_url,description
artisan-coffee-grinder,Artisan Burr Coffee Grinder,GRN-100,$149.00,129.00,12,Northwind Coffee,Equipment,"grinder, coffee",https://cdn.example.com/images/grinder.jpg,"Precision stainless conical burr grinder with 40 stepped settings."
cast-iron-skillet,10-Inch Cast Iron Skillet,SKL-200,0.00,55.00,30,Hearthware,Cookware,"cast iron, pan",ftp://files.example.com/skillet.jpg,"Pre-seasoned heirloom skillet."
bamboo-cutting-set,"=HYPERLINK(""https://example.invalid"",""Promo Sheet"")",BAM-300,32.999,,15,Timbercraft,Kitchen,"bamboo",https://cdn.example.com/images/bamboo.jpg,"Three-piece bamboo prep board set with juice groove."
porcelain-espresso-cup,Cup,CUP-400,,24.00,8,northwind coffee,Drinkware,"espresso",https://cdn.example.com/images/cup.jpg,"Thick-walled porcelain demitasse cup."
`;

export interface SampleCatalogPreset {
  id: string;
  name: string;
  fileName: string;
  profile: ValidationProfile;
  rowCount: number;
  summary: string;
  intentionalIssues: string[];
  csvContent: string;
}

export const SAMPLE_CATALOG_PRESETS: SampleCatalogPreset[] = [
  {
    id: 'standard-errors',
    name: 'Standard Ecommerce Catalog (Errors)',
    fileName: 'sample-ecommerce-errors.csv',
    profile: 'standard',
    rowCount: 8,
    summary: 'General catalog spreadsheet with missing prices, duplicate SKUs, negative prices, and malformed URLs.',
    intentionalIssues: ['Duplicate SKU & Handle', 'Missing & Negative Price', 'Malformed Image URL', 'Short/Long Titles'],
    csvContent: SAMPLE_STANDARD_CSV,
  },
  {
    id: 'shopify-variants',
    name: 'Shopify Product & Variants CSV',
    fileName: 'sample-shopify-variants-errors.csv',
    profile: 'shopify',
    rowCount: 7,
    summary: 'Multi-row Shopify export grouping variants under shared Handles alongside variant-level defects.',
    intentionalIssues: ['Duplicate Variant SKU', 'Negative Variant Qty', 'Invalid Price String', 'Missing Handle & Non-TRUE Boolean'],
    csvContent: SAMPLE_SHOPIFY_CSV,
  },
  {
    id: 'security-pricing',
    name: 'Pricing, Protocol & Formula Safety CSV',
    fileName: 'sample-pricing-security-errors.csv',
    profile: 'standard',
    rowCount: 4,
    summary: 'Tests currency symbol stripping, $0.00 price alerts, FTP image URLs, and spreadsheet formula injection protection.',
    intentionalIssues: ['Formula Payload (=HYPERLINK)', 'Currency Formatting ($149.00)', 'Unsupported FTP Protocol', 'Missing Price & Zero Price'],
    csvContent: SAMPLE_WOOCOMMERCE_SECURITY_CSV,
  },
];
