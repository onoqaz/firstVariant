import './VehiclePassport.css';
import {vehicleModelUidFor} from './data/orderCatalog';
import {vehiclePassport} from './data/vehicleCatalog';
import type {PresentationPort} from './data/presentationPort';
const number=(n:number)=>n.toLocaleString('ru-RU');
export default function VehiclePassport({seed,presentation}:{seed:number;presentation?:PresentationPort}){
 const uid=vehicleModelUidFor(seed);if(!uid)return null;
 const {name,note,engine,capabilities,historySource}=vehiclePassport(uid,presentation);
 return <details className="vehicle-passport" data-testid="vehicle-passport" data-model-uid={uid}><summary>Паспорт автомобиля</summary>
  <strong>{name}</strong>
  <dl>
   <dt>Двигатель</dt><dd>{engine.name} · {number(engine.displacementCc)} см³ · {engine.cylinders} цилиндра ({engine.layout==='inline'?'рядный':engine.layout==='v'?'V-образный':engine.layout==='flat'?'оппозитный':engine.layout})</dd>
   <dt>Мощность / момент</dt><dd>{number(engine.powerKw)} кВт · {number(engine.torqueNm)} Н·м</dd>
   <dt>Диаметр × ход</dt><dd>{engine.boreMm} × {engine.strokeMm} мм</dd>
   {engine.compressionRatio&&<><dt>Степень сжатия</dt><dd>{number(engine.compressionRatio)} : 1</dd></>}
   {engine.firingOrder&&<><dt>Порядок работы</dt><dd>{engine.firingOrder.join('–')}</dd></>}
   <dt>Питание</dt><dd>{engine.fuel}</dd>
   <dt>Зажигание</dt><dd>{engine.ignition}</dd>
   <dt>Электросеть</dt><dd>{capabilities.electrical==='12v'?'12 В':capabilities.electrical}</dd>
   <dt>ЭБУ / OBD</dt><dd>{!capabilities.engineControlUnit&&!capabilities.onboardDiagnostics?'Нет в штатной комплектации':'См. комплектацию'}</dd>
  </dl>
  <small>{note}</small>
  <p><a href={engine.source} target="_blank" rel="noreferrer">ИТЦ АвтоВАЗтехобслуживание, 2002, табл. 1</a><br/>{engine.serviceSource&&<a href={engine.serviceSource} target="_blank" rel="noreferrer">Руководство 21011/21013 (двигатель 2101)</a>}<br/><a href={historySource} target="_blank" rel="noreferrer">История модели</a></p>
 </details>;
}
