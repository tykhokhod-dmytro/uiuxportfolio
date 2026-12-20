// DeFight Club game UI: crops of the Figma component sheets, screens as WebP, and the card cover.
//   node tools/covers/defight-ui.mjs "<path to 'defight portfolio materials'>"
// Component sheets are huge and mostly empty, so each one is cut down to its meaningful part.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const root = process.argv[2];
const out = 'src/assets/projects/defight-ui';
mkdirSync(out, { recursive: true });
sharp.cache(false);

const ds = (f) => `${root}/design system components/${f}`;
const page = (f) => `${root}/pages/${f}`;

async function save(src, name, crop) {
    let img = sharp(src, { limitInputPixels: false });
    if (crop) img = img.extract(crop);
    const meta = await img.webp({ quality: 88 }).toFile(`${out}/${name}.webp`);
    console.log(name, `${meta.width}x${meta.height}`, `${Math.round(meta.size / 1024)}KB`);
}

// Item card sheet: its anatomy and the weapon card states. (Type and colours are typed on the page;
// single components come from tools/covers/defight-ds.mjs.)
await save(ds('Item Cards.png'), 'ds-item-anatomy', { left: 0, top: 150, width: 2345, height: 3210 });
await save(ds('Item Cards.png'), 'ds-item-states', { left: 67, top: 5243, width: 1591, height: 887 });

// The ten item types, each in its own card.
const types = ['1. Weapons', '2. Clothes', '3. Consumables', '4. Hardware', '5. Software', '6. Box', '7. Rune', '8. Сhips', '9. Shards', '10. Weapon booster'];
for (const [i, t] of types.entries()) await save(page(`All item cards by types/${t}.png`), `item-${i + 1}`);

// Skill trees, without their Russian headings.
for (const [file, name] of [['Способности быков', 'tree-bulls'], ['Способности медведей', 'tree-bears'], ['Способности нейтральные', 'tree-neutral']]) {
    const m = await sharp(page(`ability tree/${file}.png`)).metadata();
    await save(page(`ability tree/${file}.png`), name, { left: 0, top: 110, width: m.width, height: m.height - 110 });
}

// Screens, whole.
const screens = {
    'market-browse': 'marketplace/buy/End.png',
    'market-item': 'marketplace/buy/On sale item.png',
    'market-bid': 'marketplace/buy/On auction item - Place a bid.png',
    'market-orders': 'marketplace/my orders/My orders.png',
    'battles-modes': 'lobbies/1vs1.png',
    'battles-meme': 'lobbies/Memepocalypse.png',
    'battles-season': 'lobbies/1vs1-1.png',
    'battles-lobbies': 'lobbies/Memepocalypse-2.png',
    'inventory': 'inventory/Inventory.png',
    'tavern': 'tavern/Tavern.png',
    'forge-station': 'other/Station.png',
    'forge-synthesis': 'other/Synthesis.png',
    'forge-mass': 'other/Mass Synthesis.png',
    'forge-item': 'other/Item card.png',
    'city-center': 'city map/City center.png',
    'city-building': 'buildings/Gravity trap.png',
};
for (const [name, file] of Object.entries(screens)) await save(page(file), name);

// Card cover (461:334): the marketplace item page, padded with its own edge colours.
const coverSrc = page('marketplace/buy/On sale item.png');
const px = async (x, y) => {
    const b = await sharp(coverSrc).extract({ left: x, top: y, width: 1, height: 1 }).raw().toBuffer();
    return { r: b[0], g: b[1], b: b[2], alpha: 1 };
};
const pad = Math.round(1440 * 334 / 461) - 900;
const top = await sharp(coverSrc).extend({ top: Math.floor(pad / 2), background: await px(700, 2) }).toBuffer();
await sharp(top).extend({ bottom: Math.ceil(pad / 2), background: await px(700, 897) }).webp({ quality: 88 }).toFile(`${out}/cover.webp`);
console.log('cover done');
