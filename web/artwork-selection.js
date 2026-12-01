import { readJson, sourceUrl, localFilesOnly, localViewUrl } from './data-source.js';

let registryPromise,sequence=0;
export function resetArtworkSelections(){registryPromise=undefined;}
async function registry(){
  if(!registryPromise)registryPromise=readJson('/api/artwork-selections').catch(error=>{registryPromise=undefined;throw error;});
  return registryPromise;
}
export async function sourceArtwork(sourceId){
  return Object.values((await registry()).works).filter(work=>work.sourceId===sourceId);
}
function paint(gallery,state,message='',busy=false){
  const row=gallery.previousElementSibling;
  const review=gallery.hasAttribute('data-choice-review');
  const selected=state.selectionValid&&state.selection;
  const pending=review?'UI 시안 선택 대기':'최종 원화 선택 대기';
  const saved=review?'사용자 선택':'최종 원화';
  row.querySelector('[role="status"]').textContent=message||(state.error||(state.skipped?'진행 안 함 · 저장됨':!state.selection?pending:!state.selectionValid?'선택했던 원화가 변경됐습니다. 다시 확인해 주세요.':`${saved} ${state.selection.label} · 저장됨`));
  gallery.setAttribute('aria-busy',String(busy));
  for(const button of gallery.querySelectorAll('[data-choice-image]')){
    const option=state.options.find(x=>x.imageId===button.dataset.choiceImage&&x.key===button.dataset.choiceKey);
    if(!option){button.disabled=true;button.textContent='새로고침 필요';button.setAttribute('aria-pressed','false');continue;}
    const chosen=selected?.imageId===option.imageId&&selected?.key===option.key;
    button.setAttribute('aria-pressed',String(!!chosen));
    button.textContent=review?(chosen?'선택됨':'선택'):(chosen?`${option.label} 선택됨`:`${option.label} 선택`);
    button.disabled=busy||state.skipped;
    button.closest('figure').classList.toggle('artwork-chosen',!!chosen);
  }
  const cancel=row.querySelector('[data-choice-cancel]');cancel.hidden=!state.selection;cancel.disabled=busy;
  const skip=row.querySelector('[data-choice-skip]');
  if(skip){skip.disabled=busy;skip.textContent=state.skipped?'다시 검토':'× 진행 안 함';skip.setAttribute('aria-pressed',String(!!state.skipped));skip.setAttribute('aria-label',skip.dataset.choiceSkip+(state.skipped?' 다시 검토':' 진행 안 함'));}
}
function repaint(workId,state,message='',busy=false){
  for(const gallery of document.querySelectorAll('[data-artwork-work]'))if(gallery.dataset.artworkWork===workId)paint(gallery,state,message,busy);
  if(!busy)for(const panel of document.querySelectorAll('[data-choice-source]'))if(panel.dataset.choiceSource===workId)panel.dispatchEvent(new CustomEvent('choice-updated',{detail:state}));
}
async function save(workId,imageId,optionKey=null,action=imageId?'select':'clear',reviewWork=null){
  const data=reviewWork?null:await registry();
  const state=reviewWork?reviewWork.selectionState:data.works[workId];
  const update=(current,message)=>{
    if(reviewWork){
      reviewWork.selectionState=current;
      reviewWork.selectedVersionKey=current.selectionValid?current.selection?.key||null:null;
    }else data.works[workId]=current;
    repaint(workId,current,message);
  };
  const option=state.options.find(x=>x.imageId===imageId&&x.key===optionKey);
  if(imageId&&state.selectionValid&&state.selection?.imageId===imageId&&state.selection?.key===optionKey)return;
  repaint(workId,state,'선택을 저장하고 있습니다.',true);
  try{
    const response=await fetch(sourceUrl('/api/artwork-selections'),{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({workId,imageId,optionKey,action,sha256:option?.sha256||null,expectedRevision:state.revision}),signal:AbortSignal.timeout(15000)});
    const result=await response.json();
    if(!response.ok){
      if(response.status===409){
        if(reviewWork){
          const archive=await readJson('/api/game/dk4/artwork/interface',60000);
          const fresh=archive.items.find(item=>item.selectionWorkId===workId)?.selectionState;
          if(fresh){update(fresh,result.error);return;}
        }else{
          resetArtworkSelections();
          const fresh=await registry();
          repaint(workId,fresh.works[workId],result.error);
          return;
        }
      }
      throw Error(result.error||'선택을 저장하지 못했습니다. 다시 시도하세요.');
    }
    update(result);
  }catch(error){repaint(workId,state,error.message||'선택을 저장하지 못했습니다. 다시 시도하세요.');}
}
export async function attachArtworkChoices(gallery,work,images){
  const review=gallery.hasAttribute('data-choice-review');
  const workId=review?work.selectionWorkId:(work.kind==='work'?work.id:null);
  const title=work.title||work.name;
  if(!images.length||(!workId&&!review))return;
  let state;
  try{state=review?work.selectionState:(await registry()).works[workId];}catch{
    if(gallery.isConnected){const error=document.createElement('p');error.setAttribute('role','alert');error.textContent='원화 선택 정보를 읽지 못했습니다. 자료 새로고침으로 다시 확인하세요.';gallery.before(error);}return;
  }
  if(!gallery.isConnected||(!state&&!review)||gallery.dataset.artworkWork)return;
  const row=document.createElement('div');row.className='artwork-selection-status';
  const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.id='artwork-choice-status-'+(++sequence);row.append(status);
  gallery.before(row);
  if(review&&(!state||state.error)){status.textContent=state?.error||'UI 시안 선택 연결을 확인해야 합니다.';return;}
  if(localFilesOnly){
    status.textContent=review&&state.selectionValid&&state.selection
      ? `사용자 선택 ${state.selection.label} · 저장됨`
      : review?'UI 시안 선택은 PC 자료함에서 저장할 수 있습니다.':'최종 원화 선택을 저장하려면 PC 자료함을 열어주세요.';
    const link=document.createElement('a');link.href=localViewUrl(location.href);link.textContent='이 PC 자료함에서 선택하기';row.append(link);return;
  }
  if(state.error){status.textContent=state.error;return;}
  gallery.dataset.artworkWork=workId;
  const figures=gallery.querySelectorAll('figure');
  images.forEach((image,index)=>{
    const options=state.options.filter(x=>x.imageId===image.id&&(!image.optionKey||x.key===image.optionKey));
    if(options.length>1)figures[index].classList.add('artwork-sheet');
    for(const option of options){
    const button=document.createElement('button');button.type='button';button.className='artwork-choice';button.dataset.choiceImage=image.id;button.dataset.choiceKey=option.key;
      button.setAttribute('aria-label',`${title} ${option.label} 선택`);button.setAttribute('aria-describedby',status.id);
      button.onclick=async()=>{
        const focused=document.activeElement===button;
        await save(workId,image.id,option.key,'select',review?work:null);
        if(review&&focused&&document.activeElement===document.body&&button.isConnected)button.focus({preventScroll:true});
      };
      (figures[index].querySelector('[data-artwork-actions]')||figures[index]).append(button);
    }
  });
  const cancel=document.createElement('button');
  cancel.type='button';cancel.dataset.choiceCancel='';cancel.textContent='선택 취소';
  cancel.setAttribute('aria-label',title+(review?' 시안 선택 취소':' 원화 선택 취소'));
  cancel.onclick=async()=>{
    const chosen=gallery.querySelector('[data-choice-image][aria-pressed="true"]');
    const focused=document.activeElement===cancel;
    await save(workId,null,null,'clear',review?work:null);
    if(review&&focused&&cancel.hidden&&document.activeElement===document.body)chosen?.focus({preventScroll:true});
  };
  row.append(cancel);
  if(!review){
    const skip=document.createElement('button');skip.type='button';skip.dataset.choiceSkip=title;
    skip.onclick=async()=>{const current=(await registry()).works[workId];save(workId,null,null,current.skipped?'clear':'skip');};
    row.append(skip);
  }
  paint(gallery,state);
}
