import './VehiclePassport.css';
import {vehicleModelUidFor} from './data/orderCatalog';
import {vehiclePassport,type VehicleModelUid} from './data/vehicleCatalog';
import type {PresentationPort} from './data/presentationPort';
const number=(n:number)=>n.toLocaleString('ru-RU');
export default function VehiclePassport({seed,modelUid,presentation}:{seed?:number;modelUid?:VehicleModelUid;presentation?:PresentationPort}){
 const uid=modelUid??(seed===undefined?undefined:vehicleModelUidFor(seed));if(!uid)return null;
 const {name,note,diagnostics,engine,ecu,transmission,capabilities,historySource}=vehiclePassport(uid,presentation);
 return <details className="vehicle-passport" data-testid="vehicle-passport" data-model-uid={uid}><summary>Паспорт автомобиля</summary>
  <strong>{name}</strong>
  <dl>
   <dt>Двигатель</dt><dd>{engine.name} · {engine.displacementNominal?'≈ ':''}{number(engine.displacementCc)} см³ · {engine.cylinders} цилиндра ({engine.layout==='inline'?'рядный':engine.layout==='v'?'V-образный':engine.layout==='flat'?'оппозитный':engine.layout})</dd>
   <dt>Мощность / момент</dt><dd>{number(engine.powerKw)} кВт · {number(engine.torqueNm)} Н·м</dd>
   <dt>Диаметр × ход</dt><dd>{engine.boreMm} × {engine.strokeMm} мм</dd>
   {engine.compressionRatio&&<><dt>Степень сжатия</dt><dd>{number(engine.compressionRatio)} : 1</dd></>}
   {engine.firingOrder&&<><dt>Порядок работы</dt><dd>{engine.firingOrder.join('–')}</dd></>}
   <dt>Питание</dt><dd>{engine.fuel}</dd>
   <dt>Зажигание</dt><dd>{engine.ignition}</dd>
   <dt>Электросеть</dt><dd>{capabilities.electrical==='12v'?'12 В':capabilities.electrical}</dd>
   {transmission&&<><dt>Коробка</dt><dd><a href={transmission.source} target="_blank" rel="noreferrer">{transmission.name}</a></dd></>}
   {ecu&&<><dt>ЭБУ</dt><dd><a href={ecu.source} target="_blank" rel="noreferrer">{ecu.name}</a></dd></>}
   <dt>Диагностика</dt><dd>{diagnostics}</dd>
  </dl>
  <small>{note}</small>
  <p><a href={engine.source} target="_blank" rel="noreferrer">Источник характеристик двигателя</a>{engine.dimensionsSource&&<><br/><a href={engine.dimensionsSource} target="_blank" rel="noreferrer">Размеры цилиндров</a></>}<br/>{engine.serviceSource&&<a href={engine.serviceSource} target="_blank" rel="noreferrer">{engine.serviceSourceLabel}</a>}{historySource!==engine.serviceSource&&<><br/><a href={historySource} target="_blank" rel="noreferrer">Источник модели</a></>}</p>
 </details>;
}
