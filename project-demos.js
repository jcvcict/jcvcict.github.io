const en=document.documentElement.lang==='en';
for(const section of document.querySelectorAll('[data-demo]')){
  const kind=section.dataset.demo;
  try{
    if(kind==='pitch'){
      if(section.dataset.mode==='tracking'&&section.querySelector('[data-match-video]')){
        const {initRealPitch}=await import('./real-pitch.js');await initRealPitch(section,en);
      }else{
        const {initPitch}=await import('./pitch-demo.js');initPitch(section,en);
      }
    }else if(kind==='squad'){
      const {initSquad}=await import('./squad-demo.js');initSquad(section,en);
    }else if(kind==='data'){
      const {initData}=await import('./data-demo.js');initData(section,en);
    }
  }catch(error){
    console.error('Demo could not be initialized',error);
    const message=document.createElement('p');message.className='demo-note';
    message.textContent=en?'The demo could not be loaded. Please reload the page.':'No se pudo cargar la demostración. Recarga la página.';
    section.append(message);
  }
}
