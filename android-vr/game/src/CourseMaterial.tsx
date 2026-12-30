/// <reference types="vite/client" />
import {useEffect,useState} from 'react';
import type {CourseModule} from './courseCoverage';

// Vite lazily compiles the actual author-owned source already copied by the
// Dockerfile. No second text catalog, no HTML injection or external fetch.
const sources=import.meta.glob<string>(['../../../курс по автоэлектрике/Module_*.md','!../../../курс по автоэлектрике/*_questions.md'],{query:'?raw',import:'default'});
export const materialUrl=(module:CourseModule)=>'https://github.com/onoqaz/firstVariant/blob/main/'+encodeURIComponent('курс по автоэлектрике')+'/'+encodeURIComponent(module.file);
export default function CourseMaterial({module,read,onRead}:{module:CourseModule;read:boolean;onRead:()=>void}){
 const [content,setContent]=useState<string|null>(null),[failed,setFailed]=useState(false),[externalOpened,setExternalOpened]=useState(false);
 useEffect(()=>{
  let live=true;setContent(null);setFailed(false);setExternalOpened(false);
  const loader=Object.entries(sources).find(([path])=>path.endsWith('/'+module.file))?.[1];
  if(!loader){setFailed(true);return;}
  loader().then(raw=>{if(live){if(raw.trim())setContent(raw);else setFailed(true);}},()=>{if(live)setFailed(true);});
  return()=>{live=false;};
 },[module.file]);
 return <section className="course-material" data-testid="course-material" data-module-id={module.id} data-source-sha={module.sourceSha}>
  <h3>М{module.id} · {module.name}</h3>
  {!content&&!failed&&<p role="status">Загружаем исходный материал…</p>}
  {content!==null?<><p className="tiny">Текст исходного материала. Иллюстрации и форматированные схемы доступны в полной версии.</p><pre className="course-source-text" data-testid="course-source-text">{content}</pre></>:failed?<p>Не удалось открыть текст здесь. Можно прочитать полную версию в новой вкладке.</p>:null}
  <a href={materialUrl(module)} target="_blank" rel="noreferrer" onClick={()=>setExternalOpened(true)}>Полный материал курса с иллюстрациями</a>
  <p className="tiny">Отметка «Прочитал» — твоё подтверждение, а не проверка знаний или освоения модуля.</p>
  <button className="primary" data-testid="course-mark-read" disabled={read||(!content&&!externalOpened)} onClick={onRead}>{read?'✓ Прочитал':'Прочитал'}</button>
 </section>;
}
