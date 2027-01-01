import {expect} from '@playwright/test';
import {aimAndUseFast,aimAndUseTouch} from './spatial.mjs';
/** Normal HUD + physical raycasting. No page state/camera writes; pass exact
 * world positions and labels for the current vehicle fixture. */
export function worldMeter(page,points,{touch=true}={}){
 const id=name=>page.getByTestId(name);
 const act=locator=>touch?locator.tap({timeout:15000}):locator.click({timeout:15000});
 const clear=()=>touch?act(id('touch-clear')):page.keyboard.press('q');
 const record=()=>touch?act(id('touch-record')):page.keyboard.press('r');
 const settings=async value=>{
  const toggle=id('hud-settings-meter');if(await toggle.getAttribute('aria-expanded')!=='true')await act(toggle);
  await id('hud-meter-mode').selectOption(value);
  return toggle;
 };
 const mode=async value=>{const toggle=await settings(value);await act(toggle);};
 const point=async key=>{const p=points[key];if(!p)throw Error('Missing physical point '+key);await (touch?aimAndUseTouch:aimAndUseFast)(page,...p);};
 const read=expected=>expect(id('hud-meter')).toContainText(expected);
 const sample=async(red,black,expected,{save=false}={})=>{await clear();await point(red);await point(black);await read(expected);if(save)await record();await clear();};
 const clamp=async(wire,expected)=>{await clear();const toggle=await settings('clamp');const zero=id('hud-clamp-zero');if((await id('hud-clamp-status').innerText()).includes('ZERO нужен'))await act(zero);await act(toggle);await point(wire);await read(expected);await clear();};
 return {id,act,clear,record,mode,point,read,sample,clamp};
}
