// DeFight design system: cuts single component groups out of the Figma sheets for the component boards.
//   node tools/covers/defight-ds.mjs "<path to 'design system components'>"
// Every group sits in a dashed #9747FF component-set frame; the boxes below are those frames
// (found by scanning for the frame colour), trimmed to their content.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const dir = process.argv[2];
const out = 'src/assets/projects/defight-ui/ds';
mkdirSync(out, { recursive: true });
sharp.cache(false);

// name: [sheet, left, top, width, height] — the inside of each component-set frame.
const groups = {
    // 'Buttons main' was exported separately (the main sheet lost it); cut by hand with titles and state labels.
    'buttons-matrix': ['Buttons main', 95, 290, 1340, 1105],
    'icon-buttons-1': ['Buttons main', 153, 2775, 1600, 300],
    'icon-buttons-2': ['Buttons main', 153, 3145, 1340, 389],
    'icon-buttons-3': ['Buttons main', 153, 3593, 1637, 330],
    'icon-buttons-4': ['Buttons main', 153, 3965, 1207, 323],
    'arrow-buttons': ['Buttons main', 153, 4354, 787, 511],
    'wallet-button': ['Buttons main', 153, 5042, 557, 389],
    'equip-buttons': ['Buttons', 136, 1340, 1496, 288],
    'item-buttons': ['Item Cards', 948, 2444, 580, 316],
    'steppers': ['Extra', 148, 1140, 180, 96],
    'checkboxes': ['Extra', 148, 888, 180, 52],
    'radios': ['Extras2', 160, 884, 280, 260],
    'sliders': ['Extras2', 1560, 672, 276, 128],
    'dropdown': ['Inputs & Dropdowns', 864, 4116, 224, 236],
    'dropdown-lists': ['Inputs & Dropdowns', 864, 4524, 464, 240],
    'tabs-stats': ['Extra', 140, 2560, 232, 60],
    'tabs-battles': ['Cube page', 128, 348, 364, 132],
    'market-actions': ['Marketplace', 2904, 2312, 184, 120],
    'notifications': ['Extra', 148, 324, 208, 200],
    'tooltips': ['Extras2', 928, 324, 452, 388],
    'durability': ['Item Cards', 960, 2088, 188, 132],
    'timers': ['Buildings', 284, 4216, 208, 208],
    'weight': ['Stats+Inventory', 608, 1488, 472, 332],
    'market-timers': ['Marketplace', 1540, 2152, 168, 224],
    'report': ['Pop-up', 2124, 1708, 640, 500],
    'portraits': ['Character battle portrait', 1268, 2152, 1128, 396],
    'heroes': ['Tavern', 108, 2308, 1180, 432],
    'podium': ['1vs1 Battle', 960, 3696, 548, 240],
    'character-card': ['User info', 944, 432, 192, 288],
    'avatars': ['Customization', 96, 304, 536, 188],
    'rarity': ['Tavern', 456, 2020, 600, 68],
    'ability-icons': ['Ability1', 1496, 284, 256, 220],
    'ability-frames': ['Ability1', 1108, 284, 300, 208],
    'runes': ['Items', 188, 596, 196, 196],
    'items-a': ['Items', 1044, 712, 288, 80],
    'items-b': ['Items', 1908, 712, 216, 76],
    'items-c': ['Items', 1044, 1472, 216, 80],
    'items-d': ['Items', 180, 2276, 152, 76],
    'troops': ['Technologies', 144, 660, 340, 476],
    'context-menu': ['Player context menu', 560, 536, 464, 356],
    'friends': ['Social menu', 556, 276, 340, 200],
    'lobby-rows': ['Game Chat', 2044, 1132, 372, 180],
    'ranking': ['1vs1 Battle', 828, 344, 568, 192],
    'workers': ['Buildings', 1452, 5520, 488, 304],
    'repair': ['Repair station', 796, 408, 588, 264],
    'resource-buttons': ['Buildings', 1112, 1068, 332, 172],
};

export async function cut(name, sheet, box) {
    const src = `${dir}/${sheet}.png`;
    const piece = await sharp(src, { limitInputPixels: false }).extract(box).toBuffer();
    const { data } = await sharp(piece).extract({ left: 1, top: 1, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
    const background = { r: data[0], g: data[1], b: data[2], alpha: 1 };
    const trimmed = await sharp(piece).trim({ background, threshold: 14 }).toBuffer();
    const info = await sharp(trimmed)
        .extend({ top: 20, bottom: 20, left: 20, right: 20, background })
        .webp({ quality: 92 })
        .toFile(`${out}/${name}.webp`);
    return { ...info, background };
}

if (process.argv[3] !== '--lib') {
    for (const [name, [sheet, left, top, width, height]] of Object.entries(groups)) {
        if (!width) continue;
        const info = await cut(name, sheet, { left, top, width, height });
        console.log(name, `${info.width}x${info.height}`);
    }
}
