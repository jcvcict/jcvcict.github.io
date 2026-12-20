// Small, deliberately imperfect example records for the public pipeline demo.
const records=[
  ['A01','Jaén','37.77','-3.79'],['A02','Granada','37.18','-3.60'],
  ['A03','Sevilla','37,39','-5,98'],['A02','Granada','37.18','-3.60'],
  ['A04','Córdoba','37.88','-4.77'],['A05','Málaga','99.10','-4.42'],
  ['A06','Huelva','37.26',''],['A07','Almería','36.84','-2.46']
];
export function initData(section,en){
  const q=s=>section.querySelector(s),tr=(a,b)=>en?b:a;
  const clean=q('[data-clean]'),dedup=q('[data-dedup]'),host=q('[data-data-table]');
  let output=[];
  function process(){
    const seen=new Set(),rows=[];output=[];
    for(const [id,name,lat,lon] of records){
      const a=lat.trim()===''?NaN:Number(lat.replace(',','.'));
      const b=lon.trim()===''?NaN:Number(lon.replace(',','.'));
      const valid=Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180;
      let state=tr('Incluido','Included');
      if(clean.checked&&!valid)state=tr('Coordenadas inválidas','Invalid coordinates');
      else if(dedup.checked&&seen.has(id))state=tr('Duplicado','Duplicate');
      else {
        seen.add(id);output.push([id,name,Number.isFinite(a)?a:lat,Number.isFinite(b)?b:lon]);
        if(!valid)state=tr('Sin validar','Unvalidated');
      }
      rows.push([id,name,lat||'—',lon||'—',state]);
    }
    const table=document.createElement('table'),head=table.createTHead().insertRow();
    for(const title of [tr('Código','Code'),tr('Lugar','Place'),tr('Latitud','Latitude'),tr('Longitud','Longitude'),tr('Resultado','Result')]){
      const th=document.createElement('th');th.textContent=title;head.append(th);
    }
    const body=table.createTBody();
    for(const row of rows){const r=body.insertRow();for(const v of row)r.insertCell().textContent=v;}
    host.replaceChildren(table);
    q('[data-data-status]').textContent=output.length+' / '+records.length+' '+tr('registros exportables','exportable records');
  }
  clean.onchange=dedup.onchange=process;
  q('[data-export]').onclick=()=>{
    const csv=[['id','name','latitude','longitude'],...output].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n');
    const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='datos-geograficos-ejemplo.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  process();
}
