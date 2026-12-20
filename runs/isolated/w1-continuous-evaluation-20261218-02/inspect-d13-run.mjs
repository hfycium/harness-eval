import {openEvaluationDispatchLedger} from '../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';
const ids=process.argv.slice(2);
const ledger=openEvaluationDispatchLedger();
try{console.log(JSON.stringify(ids.map(id=>ledger.getClaim(id)),null,2));}finally{ledger.close();}
