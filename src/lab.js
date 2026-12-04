import {preparePool,draw,settle} from './simulation.js';
const el=id=>document.getElementById(id);
const key=id=>'crash-ats/lab/2026-v1/'+id;
let active,pool,result;
function render() {
  const output=el('lab-output');
  output.replaceChildren();
  if(!result) return;
  const {n,seed,checked,hist,home,away}=result;
  const market=id=>el(id).value===''?null:el(id).valueAsNumber;
  if(!el('lab-spread').validity.valid || !el('lab-total').validity.valid){
    output.textContent='Enter a whole or half-point scenario line.';return;
  }
  const counts=settle(hist,market('lab-spread'),market('lab-total'));
  const caption=document.createElement('p');
  caption.textContent=n.toLocaleString()+' trials · random starting number '+seed+' · snapshot '+new Date(checked).toLocaleString()+' · model 2026-v1';
  output.append(caption);
  const precision=document.createElement('p');
  precision.className='minor';
  precision.textContent='At '+n.toLocaleString()+' trials, a 50% result has about ±'+(98/Math.sqrt(n)).toFixed(1)+' percentage points of sampling variation. Model uncertainty is not included.';
  output.append(precision);
  for(const [labels,bins] of [[[home+' wins','Tie',away+' wins'],counts.win],[['Home covers','ATS push','Home misses'],counts.ats],[['Over','Total push','Under'],counts.total]]){
    if(!bins) continue;
    const row=document.createElement('div');row.className='lab-row';
    labels.forEach((label,i)=>{
      const cell=document.createElement('div'),strong=document.createElement('strong');
      strong.textContent=(100*bins[i]/n).toFixed(1)+'%';
      cell.append(strong, document.createTextNode(label+' · '+bins[i].toLocaleString()));
      row.append(cell);
    });
    output.append(row);
  }
}
export function selectLab(games,game,checked,market) {
  active=game;result=null;
  el('lab').hidden=!game;
  if(!game)return;
  pool=preparePool(games,game,checked);
  el('lab-status').textContent=pool.reason || pool.rows.length+' comparable finals · effective sample '+pool.effective.toFixed(1)+' games.';
  el('lab-run').disabled=Boolean(pool.reason);
  el('lab-spread').value=Number.isFinite(market?.homeSpread)?market.homeSpread:'';
  el('lab-total').value=Number.isFinite(market?.total)?market.total:'';
  try {
    const saved=JSON.parse(localStorage.getItem(key(game.id)));
    if(saved?.home===game.home && saved.away===game.away && Array.isArray(saved.hist)){
      result=saved;el('lab-n').value=saved.n;el('lab-seed').value=saved.seed;
    }
  } catch {}
  render();
}
el('lab-form').onsubmit=event=>{
  event.preventDefault();
  if(pool.reason)return;
  const n=el('lab-n').valueAsNumber,seed=el('lab-seed').valueAsNumber;
  result={n,seed,checked:pool.checked,home:active.home,away:active.away,hist:draw(pool,n,seed)};
  try{localStorage.setItem(key(active.id),JSON.stringify(result));}catch{}
  render();
};
for(const id of ['lab-spread','lab-total']) el(id).oninput=render;
