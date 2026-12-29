import type {PresentationPort} from './presentationPort';
// Authored text values live only in these namespaced dictionaries. Runtime projection
// is read-only; old save message migration may reference the same canonical text UID.
import orders from './text/ru.orders.json';
import customers from './text/ru.customers.json';
import vehicles from './text/ru.vehicles.json';
import faults from './text/ru.faults.json';
import skills from './text/ru.skills.json';
import world from './text/ru.world.json';
import circuit from './text/ru.circuit.json';
import story from './text/ru.story.json';
import hints from './text/ru.hints.json';
export const TEXTS=Object.freeze({...orders,...customers,...vehicles,...faults,...skills,...world,...circuit,...story,...hints});
export type TextUid=keyof typeof TEXTS;
export const isTextUid=(uid:unknown):uid is TextUid=>typeof uid==='string'&&Object.hasOwn(TEXTS,uid);
export function text(uid:TextUid,presentation?:PresentationPort):string{
 if(!isTextUid(uid))throw new RangeError('Unknown text UID: '+uid);
 const canonical=TEXTS[uid];return presentation?presentation.text(uid,canonical):canonical;
}
