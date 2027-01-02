import {createHash,randomBytes,randomInt,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {createWallet} from '../../core/ingressos/carteira.js';

const derive=promisify(scrypt);
const digest=value=>createHash('sha256').update(value).digest('hex');
export const wallet=store=>createWallet(store,{
  digest,
  newSession:()=>randomBytes(32).toString('hex'),
  newCode:()=>String(randomInt(100000000)).padStart(8,'0'),
  proof:async(code,id)=>(await derive(code,id,32)).toString('hex'),
  verify:async(code,row)=>timingSafeEqual(Buffer.from(row.proof,'hex'),await derive(code,row.id,32))
});
