// Game icons: the full sheet, each of the 9 icons cut out on its own, and the card cover.
//   node tools/covers/game-icons.mjs <path to the 3x3 icon sheet>
//
// The icons are not on an even grid, so the cuts follow the empty background between them:
// first the two widest vertical gaps split the columns, then inside each column the two widest
// horizontal gaps split the rows.
import sharp from 'sharp';

const source = process.argv[2];
const out = 'src/assets/projects/game-icons';
const { data, info } = await sharp(source).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;
const bg = [data[0], data[1], data[2]];
const background = { r: bg[0], g: bg[1], b: bg[2], alpha: 1 };

const isInk = (x, y) => {
    const i = (y * width + x) * 3;
    return Math.max(Math.abs(data[i] - bg[0]), Math.abs(data[i + 1] - bg[1]), Math.abs(data[i + 2] - bg[2])) > 24;
};

// Two widest empty runs inside [from, to), as cut positions at their centres.
function cuts(profile, from, to) {
    const gaps = [];
    let start = -1;
    for (let i = from; i < to; i++) {
        if (profile[i] < 2) {
            if (start < 0) start = i;
        } else if (start >= 0) {
            if (start > from) gaps.push({ start, end: i });
            start = -1;
        }
    }
    const widest = gaps.sort((a, b) => b.end - b.start - (a.end - a.start)).slice(0, 2);
    if (widest.length < 2) throw new Error('could not find the gaps between icons');
    return widest.map((g) => Math.round((g.start + g.end) / 2)).sort((a, b) => a - b);
}

const colProfile = Array.from({ length: width }, (_, x) => {
    let n = 0;
    for (let y = 0; y < height; y++) if (isInk(x, y)) n++;
    return n;
});
const [c1, c2] = cuts(colProfile, 0, width);
const columns = [[0, c1], [c1, c2], [c2, width]];

const boxes = [];
for (const [x0, x1] of columns) {
    const rowProfile = Array.from({ length: height }, (_, y) => {
        let n = 0;
        for (let x = x0; x < x1; x++) if (isInk(x, y)) n++;
        return n;
    });
    const [r1, r2] = cuts(rowProfile, 0, height);
    for (const [y0, y1] of [[0, r1], [r1, r2], [r2, height]]) {
        // Tight box around the icon inside its cell.
        let left = x1, right = x0, top = y1, bottom = y0;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (isInk(x, y)) {
            if (x < left) left = x;
            if (x > right) right = x;
            if (y < top) top = y;
            if (y > bottom) bottom = y;
        }
        boxes.push({ left, top, width: right - left + 1, height: bottom - top + 1 });
    }
}

// Reading order: row by row, left to right.
boxes.sort((a, b) => Math.round(a.top / 300) - Math.round(b.top / 300) || a.left - b.left);

await sharp(source).webp({ quality: 90 }).toFile(`${out}/sheet.webp`);

let n = 0;
for (const box of boxes) {
    n += 1;
    const icon = await sharp(source).extract(box).toBuffer();
    const side = Math.round(Math.max(box.width, box.height) * 1.24);
    await sharp({ create: { width: side, height: side, channels: 4, background } })
        .composite([{ input: icon, gravity: 'centre' }])
        .webp({ quality: 92 })
        .toFile(`${out}/icon-${n}.webp`);
}

// Card cover (461:334): the whole sheet, padded with its own background colour.
const coverW = 1844;
const coverH = 1336;
const sheet = await sharp(source).resize({ height: coverH - 80 }).toBuffer();
await sharp({ create: { width: coverW, height: coverH, channels: 4, background } })
    .composite([{ input: sheet, gravity: 'centre' }])
    .webp({ quality: 90 })
    .toFile(`${out}/cover.webp`);

console.log('ok', n, 'icons');
