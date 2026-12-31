/// <reference types="vite/client" />
import {useEffect,useMemo,useRef,useState} from 'react';
import {COURSE_MODULES,type CourseModule} from './courseCoverage';
import {splitCourseReading} from '../../../shared/course-reading.mjs';

// Vite lazily compiles the author-owned source. The shared parser is also
// used by the full course; this text-only view never inserts Markdown as HTML.
const sources=import.meta.glob<string>(['../../../курс по автоэлектрике/Module_*.md','!../../../курс по автоэлектрике/*_questions.md'],{query:'?raw',import:'default'});
export const materialUrl=(module:CourseModule)=>'https://github.com/onoqaz/firstVariant/blob/main/'+encodeURIComponent('курс по автоэлектрике')+'/'+encodeURIComponent(module.file);
type Navigate=(id:string)=>void;
function ReadingText({text,onNavigate,testId}:{text:string;onNavigate?:Navigate;testId?:string}){
 const links=[...text.matchAll(/(?<!!)\[([^\]\n]+)\]\(((?:\.\/)?Module_[^()\n]+\.md|https?:\/\/[^\s()<>"']+)\)/gi)];
 const parts=[];let offset=0;
 for(const match of links){
  if(match.index===undefined)continue;
  const target=COURSE_MODULES.find(m=>m.file===match[2].replace(/^\.\//,''));
  let external:URL|undefined;
  if(!target){
   try{
    const url=new URL(match[2]);
    if((url.protocol==='https:'||url.protocol==='http:')&&!url.username&&!url.password)external=url;
   }catch{/* Unknown or invalid link remains literal. */}
  }
  if(!target&&!external)continue;
  parts.push(text.slice(offset,match.index));
  if(target){
   parts.push(<a key={match.index} href={materialUrl(target)} data-course-link={target.id}
     target={onNavigate?undefined:'_blank'} rel="noopener noreferrer" onClick={onNavigate?event=>{event.preventDefault();onNavigate(target.id);}:undefined}>{match[1]}</a>);
  }else if(external){
   parts.push(<a key={match.index} href={external.href} target="_blank" rel="noopener noreferrer" data-course-source-link>{match[1]}</a>);
  }
  offset=match.index+match[0].length;
 }
 parts.push(text.slice(offset));
 return <pre className="course-source-text" data-testid={testId}>{parts}</pre>;
}
export default function CourseMaterial({module,read,onRead,onNavigate}:{module:CourseModule;read:boolean;onRead:()=>void;onNavigate?:Navigate}){
 const [content,setContent]=useState<string|null>(null),[failed,setFailed]=useState(false),[externalOpened,setExternalOpened]=useState(false);
 const section=useRef<HTMLElement>(null);
 useEffect(()=>{
  let live=true;setContent(null);setFailed(false);setExternalOpened(false);
  const loader=Object.entries(sources).find(([path])=>path.endsWith('/'+module.file))?.[1];
  if(!loader){setFailed(true);return;}
  loader().then(raw=>{if(live){if(raw.trim())setContent(raw);else setFailed(true);}},()=>{if(live)setFailed(true);});
  return()=>{live=false;};
 },[module.file]);
 const reading=useMemo(()=>{
  if(content===null)return null;
  try{return splitCourseReading(content);}catch{return null;}
 },[content]);
 useEffect(()=>{if(content!==null&&onNavigate)section.current?.scrollIntoView({block:'nearest'});},[content,module.id]);
 return <section ref={section} className="course-material" data-testid="course-material" data-module-id={module.id} data-source-sha={module.sourceSha}>
  <h3>М{module.id} · {module.name}</h3>
  {!content&&!failed&&<p role="status">Загружаем исходный материал…</p>}
  {content!==null?<><p className="tiny">Текстовый режим КПК. Иллюстрации и форматированные схемы доступны в полной версии.</p>
   {reading?<><ReadingText text={reading.core} onNavigate={onNavigate} testId="course-source-text"/>
    {reading.references.map((reference,index)=><details key={reference.key??index} className="course-reference" data-reference-kind={reference.kind} data-reference-key={reference.key} open={reference.kind==='required'}>
      <summary>{reference.kind==='details'?'Справочник: ':reference.kind==='required'?'Обязательный материал: ':'Обязательная практика: '}{reference.label??'Банк задач'}</summary>
      <ReadingText text={reference.body} onNavigate={onNavigate}/>
    </details>)}
    <details className="course-reference"><summary>Исходный Markdown целиком</summary><pre className="course-source-text" data-testid="course-raw-source">{content}</pre></details>
   </>:<><p className="tiny">Не удалось разделить материал. Показан исходный текст целиком.</p><pre className="course-source-text" data-testid="course-source-text">{content}</pre></>}
  </>:failed?<p>Не удалось открыть текст здесь. Можно прочитать полную версию в новой вкладке.</p>:null}
  <a href={materialUrl(module)} target="_blank" rel="noreferrer" onClick={()=>setExternalOpened(true)}>Полный материал курса с иллюстрациями</a>
  <p className="tiny">Отметка «Прочитал» — твоё подтверждение, а не проверка знаний или освоения модуля.</p>
  <button className="primary" data-testid="course-mark-read" disabled={read||(!content&&!externalOpened)} onClick={onRead}>{read?'✓ Прочитал':'Прочитал'}</button>
 </section>;
}
