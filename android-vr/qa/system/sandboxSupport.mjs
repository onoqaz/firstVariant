import {expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {aimAndUseFast,walkToFast,aimAndUseTouch,walkToTouch} from '../family/spatial.mjs';
const data=JSON.parse(readFileSync(new URL('../../game/src/data/entities/worldObjects.json',import.meta.url),'utf8'))['world.object.sandboxVehicle'].fixedAnchor;
const title='ВАЗ-2101 · заказ клиента';
export async function openCar(page,touch=false,complaint='Не заводится'){
 const id=n=>page.getByTestId(n);
 if(await id('diagnostic-panel').isVisible())await (touch?id('panel-close').tap():id('panel-close').click());
 const walk=touch?walkToTouch:walkToFast,aim=touch?aimAndUseTouch:aimAndUseFast;
 for(const [x,z] of [[2.0,3.5],[2.0,6.25],[0,7.4]])await walk(page,x,z);
 await aim(page,data.x,data.y,data.z,title);
 await expect(id('sandboxDrive-caption')).toBeFocused();
 await expect(id('sandbox-complaint')).toHaveText(complaint);
 const zones=['starting','ignition','fuel','mechanical','charging','lighting','air'];
 for(const k of zones)await expect(id('sandbox-zone-'+k)).toBeVisible();
}
