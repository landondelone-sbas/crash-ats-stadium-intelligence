const key='crash-ats/stadium-briefs/2026-v1';
const $=id=>document.getElementById(id);
const read=()=>{try{return JSON.parse(localStorage.getItem(key))||[];}catch{return [];}};

export function mountSavedBriefs(getGame){
  const fields=['game-status','kickoff','viewer-time','venue','place','roof','roof-state','surface','elevation','venue-source',
    'away-travel-team','miles','shift','route','away-previous','away-rest','home-travel-team','home-miles','home-shift','home-route','home-previous','home-rest',
    'records','market-spread','market-total','market-source','weather','weather-meta','exposure'];
  function refresh(){
    const list=$('saved-list');
    list.replaceChildren(new Option('Choose a saved briefing',''));
    for(const item of read())list.add(new Option(item.title+' · saved '+new Date(item.savedAt).toLocaleString(),item.id));
  }
  $('save-brief').onclick=()=>{
    const game=getGame();if(!game)return;
    const savedAt=new Date().toISOString();
    const facts=Object.fromEntries(fields.map(id=>[id,$(id).textContent]));
    const item={id:crypto.randomUUID(),savedAt,gameId:game.id,title:$('title').textContent,
      sourceChecked:$('checked').textContent,facts};
    localStorage.setItem(key,JSON.stringify([item,...read()].slice(0,30)));
    refresh();$('saved-list').value=item.id;$('saved-list').dispatchEvent(new Event('change'));
  };
  $('saved-list').onchange=()=>{
    const item=read().find(s=>s.id===$('saved-list').value);
    $('saved-content').hidden=!item;
    if(!item)return;
    $('saved-content').textContent=[item.title,`Saved ${item.savedAt}`,item.sourceChecked,
      ...Object.entries(item.facts).map(([field,value])=>field.replaceAll('-',' ')+': '+value)].join('\n');
  };
  refresh();
  return {setEnabled(enabled){$('save-brief').disabled=!enabled;}};
}
