import {orderBySeed} from './data/orderCatalog';
// Per-order authored gameplay policy: physical attempts replace paperwork,
// not the physical safety and functional acceptance conditions. Other orders
// stay on their existing workflow until individually converted.
export const WORKFLOW_POLICIES={legacy:{kind:'legacy',recordedEvidence:true,retryCurrent:false},physicalHarness:{kind:'physicalHarness',recordedEvidence:false,retryCurrent:true}} as const;
const ORDERS:Readonly<Record<string,keyof typeof WORKFLOW_POLICIES>>={'order.0002':'physicalHarness','order.0004':'physicalHarness'};
export function orderWorkflow(s:{seed:number}){const uid=orderBySeed(s.seed)?.uid;return WORKFLOW_POLICIES[uid?ORDERS[uid]??'legacy':'legacy'];}
export const physicalHarnessWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalHarness';
