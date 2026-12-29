import type {StoryStage,StoryEnding} from './storyModel';
import type {TextUid} from './data/texts';

type Scene='master'|'reception'|'mechanic'|'tamara';
const dialogues:Record<Scene,Partial<Record<StoryStage,TextUid>>>={
 master:{arrival:'text.story.scene.master.arrival',first:'text.story.scene.master.first',trust:'text.story.scene.master.trust',final:'text.story.scene.master.final',offer:'text.story.scene.master.offer'},
 reception:{arrival:'text.story.scene.reception.arrival',first:'text.story.scene.reception.first',trust:'text.story.scene.reception.trust',final:'text.story.scene.reception.trust',offer:'text.story.scene.reception.offer',complete:'text.story.scene.reception.complete'},
 mechanic:{arrival:'text.story.scene.mechanic.arrival',first:'text.story.scene.mechanic.first',trust:'text.story.scene.mechanic.trust',final:'text.story.scene.mechanic.trust',offer:'text.story.scene.mechanic.offer',complete:'text.story.scene.mechanic.complete'},
 tamara:{arrival:'text.story.scene.tamara.arrival',first:'text.story.scene.tamara.first',trust:'text.story.scene.tamara.trust',final:'text.story.scene.tamara.trust',offer:'text.story.scene.tamara.offer',complete:'text.story.scene.tamara.complete'}
};
export function storyScene(id:string,stage:StoryStage):TextUid|undefined{
 return Object.hasOwn(dialogues,id)?dialogues[id as Scene][stage]:undefined;
}
const notebook:Record<Exclude<StoryStage,'complete'>,TextUid>={
 arrival:'text.story.notebook.arrival',first:'text.story.notebook.first',trust:'text.story.notebook.trust',final:'text.story.notebook.final',offer:'text.story.notebook.offer'
};
export function storyNotebook(stage:StoryStage,ending?:StoryEnding):TextUid{
 if(stage==='complete')return ending?.choiceUid==='story.ending.hybrid'?'text.story.notebook.hybrid':'text.story.notebook.workshop';
 return notebook[stage];
}
