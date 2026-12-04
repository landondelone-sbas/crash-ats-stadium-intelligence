import {draw} from './simulation.js';
self.onmessage=event=>{
  const {pool,n,seed}=event.data;
  try{self.postMessage({hist:draw(pool,n,seed)});}
  catch(error){self.postMessage({error:error.message});}
};
