import {useState} from 'react';
import village from './data/scenes/village.json';
import {text} from './data/texts';
import {COURSE_MODULES} from './courseCoverage';
import CourseMaterial from './CourseMaterial';
const books=village.exchangeBooks.map(book=>{
 const module=COURSE_MODULES.find(m=>m.id===book.moduleId);
 const visual=village.features.find(part=>part.uid===book.visualUid);
 if(!module||!visual)throw Error('Missing village book reference '+book.uid);
 return {...book,module,color:visual.color};
});
export default function VillageExchange({readModules,onRead,close}:{readModules:readonly string[];onRead:(id:string)=>void;close:()=>void}){
 const [selected,setSelected]=useState<string|null>(null);
 const active=books.find(book=>book.uid===selected);
 return <section className="card course-panel" data-testid="village-exchange">
  {active?<><button className="secondary" data-testid="exchange-back" onClick={()=>setSelected(null)}>{text('text.village.exchange.back')}</button><CourseMaterial key={active.module.id} module={active.module} read={readModules.includes(active.module.id)} onRead={()=>onRead(active.module.id)}/></>:<>
   <p>{text('text.world.object.villageExchange.line.read')}</p>
   <div className="control-grid">{books.map(book=><button key={book.uid} className="secondary" data-testid={'exchange-book-'+book.module.id} onClick={()=>setSelected(book.uid)} style={{borderLeft:'8px solid '+book.color,minHeight:70,textAlign:'left'}}>{book.module.name}{readModules.includes(book.module.id)&&<small> · ✓ {text('text.village.exchange.read')}</small>}</button>)}</div></>}
  <button className="secondary" data-testid="exchange-close" onClick={close}>{text('text.village.exchange.close')}</button>
 </section>;
}
