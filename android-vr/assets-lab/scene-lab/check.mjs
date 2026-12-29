import {readFile} from 'node:fs/promises';
import {validate} from './validate.mjs';
const read = p => readFile(new URL(p,import.meta.url),'utf8');
const scene=JSON.parse(await read('./scene.json'));
const dictionary=JSON.parse(await read('./texts.ru.json'));
const source=JSON.parse(await read(scene.assetManifest));
const documents=Object.fromEntries(await Promise.all(scene.catalogRefs.map(async ({document})=>[document,await read(document)])));
console.log(JSON.stringify(validate(scene,dictionary,source,documents),null,2));
