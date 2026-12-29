import {expect} from '@playwright/test';

// Read the actual renderer's visible camera pose, then operate it with ordinary
// drag/click input. No direct mutation of camera, engine or fixture state.
export async function aimAndUse(page,x,y,z,label){
 const canvas=page.getByTestId('workshop-canvas');
 await expect(canvas).toHaveAttribute('data-ready','true');
 await expect(canvas).toHaveAttribute('data-yaw',/^-?\d/);
 const [px,py,pz]=(await canvas.getAttribute('data-position')).split(',').map(Number);
 const yaw=Number(await canvas.getAttribute('data-yaw')),pitch=Number(await canvas.getAttribute('data-pitch'));
 const desired=Math.atan2(-(x-px),-(z-pz)),delta=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));
 const pitchDelta=Math.atan2(y-py,Math.hypot(x-px,z-pz))-pitch;
 const b=await canvas.boundingBox(),cx=b.x+b.width/2,cy=b.y+b.height/2;
 const pixels=(Math.abs(delta)+Math.abs(pitchDelta))/.0032;
 if(pixels>=3){
  const parts=Math.min(3,Math.max(1,Math.floor(pixels/8)));
  for(let n=0;n<parts;n++){
   await page.mouse.move(cx,cy);await page.mouse.down();
   await page.mouse.move(cx-delta/(.0032*parts),cy-pitchDelta/(.0032*parts),{steps:10});
   await page.mouse.up();
  }
 }
 await expect(page.locator('.scene-help')).toContainText(label);
 await canvas.click();
}
