import { getDocument, GlobalWorkerOptions } from './vendor/pdfjs-dist/build/pdf.mjs';

const assets=new URL('./vendor/pdfjs-dist/',import.meta.url);
GlobalWorkerOptions.workerSrc=new URL('build/pdf.worker.mjs',assets).href;

export function createPdfReader(root){
  let loading,pdf,rendering,pageNumber=1,revision=0,closed=false,lastWidth=0;
  root.innerHTML='<div class="pdf-pagination"><button type="button" data-previous>이전 페이지</button><label>페이지 <select aria-label="공략 페이지"></select></label><button type="button" data-next>다음 페이지</button><span role="status"></span></div><progress aria-label="공략 페이지 표시 중"></progress><div class="pdf-page" aria-busy="true"></div><details class="pdf-readable"><summary>이 페이지 텍스트로 읽기</summary><div></div></details>';
  const stage=root.querySelector('.pdf-page'),pages=root.querySelector('select'),status=root.querySelector('[role=status]'),progress=root.querySelector('progress');
  const previous=root.querySelector('[data-previous]'),next=root.querySelector('[data-next]');
  function error(message){
    stage.setAttribute('aria-busy','false');progress.hidden=true;
    status.textContent=message+' PDF 원본 열기를 이용하세요.';
  }
  async function render(number){
    const current=++revision;rendering?.cancel();pageNumber=number;
    previous.disabled=number===1;next.disabled=number===pdf.numPages;pages.value=String(number);
    progress.hidden=false;stage.setAttribute('aria-busy','true');status.textContent=number+'페이지 표시 중';
    root.querySelector('.pdf-readable div').textContent='';
    try{
      const page=await pdf.getPage(number);
      if(closed||current!==revision)return;
      const available=stage.clientWidth||600,base=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:Math.min(1.75,available/base.width)});
      const pixelRatio=Math.min(window.devicePixelRatio||1,2);
      const canvas=document.createElement('canvas');
      canvas.width=Math.ceil(viewport.width*pixelRatio);canvas.height=Math.ceil(viewport.height*pixelRatio);
      canvas.setAttribute('role','img');canvas.setAttribute('aria-label','공략 '+number+'페이지. 아래 텍스트로 읽기에서 내용을 읽을 수 있습니다.');
      const task=page.render({canvasContext:canvas.getContext('2d'),viewport,
        transform:pixelRatio===1?null:[pixelRatio,0,0,pixelRatio,0,0]});
      rendering=task;await task.promise;
      if(closed||current!==revision)return;
      stage.replaceChildren(canvas);stage.setAttribute('aria-busy','false');progress.hidden=true;
      status.textContent=number+' / '+pdf.numPages+'페이지';
      const text=await page.getTextContent();
      if(closed||current!==revision)return;
      root.querySelector('.pdf-readable div').textContent=text.items.filter(item=>'str' in item).map(item=>item.str+(item.hasEOL?'\n':' ')).join('')||'이 페이지는 이미지로 구성되어 있습니다. PDF 원본을 확인하세요.';
    }catch(reason){
      if(!closed&&current===revision&&reason.name!=='RenderingCancelledException')error('페이지를 표시하지 못했습니다.');
    }
  }
  previous.onclick=()=>render(Math.max(1,pageNumber-1));
  next.onclick=()=>render(Math.min(pdf.numPages,pageNumber+1));
  pages.onchange=()=>render(Number(pages.value));
  const resize=new ResizeObserver(entries=>{
    const width=entries[0].contentRect.width;
    if(pdf&&width>0&&Math.abs(width-lastWidth)>1){lastWidth=width;render(pageNumber);}
  });
  return {
    async open(blob){
      const bytes=await blob.arrayBuffer();if(closed)return;
      loading=getDocument({data:bytes,isEvalSupported:false,cMapUrl:new URL('cmaps/',assets).href,cMapPacked:true,
        standardFontDataUrl:new URL('standard_fonts/',assets).href,wasmUrl:new URL('wasm/',assets).href});
      pdf=await loading.promise;if(closed)return;
      pages.replaceChildren(...Array.from({length:pdf.numPages},(_,index)=>new Option(String(index+1),String(index+1))));
      lastWidth=stage.clientWidth;resize.observe(stage);await render(1);
    },
    destroy(){closed=true;revision++;resize.disconnect();rendering?.cancel();loading?.destroy().catch(()=>{});}
  };
}
