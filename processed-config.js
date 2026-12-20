let manifest;
export async function processedMatches(){
  return manifest ||= fetch(new URL('./content/processed/manifest.json',import.meta.url))
    .then(r=>{if(!r.ok)throw Error('Processed sequence manifest unavailable');return r.json();});
}
export async function selectedSequence(){
  const cases=await processedMatches(),id=new URL(location.href).searchParams.get('partido');
  return cases.find(c=>c.id===id)||cases[0];
}
