'use strict'
const enc=new TextEncoder()
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
function base64(data){
 const v=new Uint8Array(data);let s=''
 for(let i=0;i<v.length;i+=16384)s+=String.fromCharCode(...v.subarray(i,i+16384))
 return btoa(s)
}
const random=n=>crypto.getRandomValues(new Uint8Array(n))
async function secret(password,salt=base64(random(16))){
 const raw=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes(salt),iterations:600000},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 return {salt,key}
}
async function pack(db,lock){
 validate(db)
 let data={well365:1}
 if(!lock)data.plain=db
 else{
  let iv=random(12)
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},lock.key,enc.encode(JSON.stringify(db)))
  Object.assign(data,{iv:base64(iv),salt:lock.salt,cipher:base64(cipher)})
 }
 return JSON.stringify(data)
}
async function unpack(raw,password=''){
 const o=JSON.parse(raw)
 check(o.well365===1,'Select a Well365 JSON backup.')
 if(!o.cipher)return {db:validate(o.plain),lock:null}
 const lock=await secret(password,o.salt)
 let result
 try{result=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(o.iv)},lock.key,bytes(o.cipher))}
 catch{throw Error('Incorrect password or unreadable backup.')}
 return {db:validate(JSON.parse(new TextDecoder().decode(result))),lock}
}
function download(file,type,data){
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}))
 link.href=url;link.download=file;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
// A small uncompressed ZIP writer for ordinary, non-ZIP64 Excel workbooks.
function archive(files){
 const parts=[],directory=[]
 const short=n=>[n&255,n>>>8&255],long=n=>[...short(n),...short(n>>>16)]
 let size=0,cdSize=0
 for(const [name,value] of Object.entries(files)){
  const path=enc.encode(name),data=enc.encode(value)
  let crc=-1
  for(let c of data){crc^=c;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const header=[20,0,0,0,0,0,0,0,33,0,...long(~crc),...long(data.length),...long(data.length),...short(path.length),0,0]
  const dir=Uint8Array.of(80,75,1,2,20,0,...header,...Array(10).fill(0),...long(size),...path)
  directory.push(dir);cdSize+=dir.length
  const record=Uint8Array.of(80,75,3,4,...header,...path)
  parts.push(record,data);size+=record.length+data.length
 }
 return new Blob([...parts,...directory,Uint8Array.of(80,75,5,6,0,0,0,0,...short(directory.length),...short(directory.length),...long(cdSize),...long(size),0,0)])
}
function workbook(db){
 const tabs={
  Activities:[['Date','Activity','Location','Distance (km)','Minutes'],...db.entries.filter(e=>movement.includes(e.type)).map(e=>[e.date,activities[e.type],e.place,e.km,e.min])],
  Water:[['Date','Litres'],...db.entries.filter(e=>e.type==='water').map(e=>[e.date,e.value])],
  Weight:[['Date','Weight (kg)','Source'],...readings(db).map(e=>[e.date,e.value,e.id==='baseline'?'Starting weight':'Sunday'])],
  Goals:[['Activity','Period','Unit','Target','Location','Start','End','Created','Deactivated','Baseline kg'],...db.goals.map(g=>[activities[g.type],periods[g.period]||'Target date',g.type==='water'?'L':g.type==='weight'?'kg':g.unit,g.target,g.place,g.a,g.b,g.created,g.off,g.base])],
  Days:[['Date','Activity minutes','Walk or Run (km)','Water (L)','Completed'],...Array.from(new Set([...db.entries.map(e=>e.date),...db.closed])).sort().map(d=>{let v=totals(db.entries,d);return [d,v.min,v.km,v.water,db.closed.includes(d)?'Yes':'No']})],
  Profile:[['Name','Height (cm)','Starting weight (kg)','Start date'],[db.profile.name,db.profile.height,db.profile.weight,db.start]]
 }
 const xml=s=>String(s??'').replace(/[\x00-\x08\x0b-\x1f\x7f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const ns='http://schemas.openxmlformats.org/',main=ns+'spreadsheetml/2006/main',rel=ns+'officeDocument/2006/relationships'
 const files={},types='application/vnd.openxmlformats-officedocument.spreadsheetml.'
 const links=s=>'<Relationships xmlns="'+ns+'package/2006/relationships">'+s+'</Relationships>'
 const list=Object.keys(tabs),each=fn=>list.map((n,i)=>fn(n,i+1)).join('')
 files['[Content_Types].xml']=`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${types}sheet.main+xml"/>${each((n,i)=>`<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="${types}worksheet+xml"/>`)}</Types>`
 files['_rels/.rels']=links(`<Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/>`)
 files['xl/workbook.xml']=`<workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${each((n,i)=>`<sheet name="${n}" sheetId="${i}" r:id="rId${i}"/>`)}</sheets></workbook>`
 files['xl/_rels/workbook.xml.rels']=links(each((n,i)=>`<Relationship Id="rId${i}" Type="${rel}/worksheet" Target="worksheets/sheet${i}.xml"/>`))
 each((n,i)=>{
  const rows=tabs[n].map((row,j)=>`<row r="${j+1}">${row.map(v=>typeof v==='number'?`<c><v>${v}</v></c>`:`<c t="inlineStr"><is><t>${xml(v)}</t></is></c>`).join('')}</row>`).join('')
  files['xl/worksheets/sheet'+i+'.xml']=`<worksheet xmlns="${main}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="10" width="21" customWidth="1"/></cols><sheetData>${rows}</sheetData></worksheet>`
 })
 return archive(files)
}
async function scan(blob,status){
 const url=s=>new URL('./assets/'+s,location.href).href
 const pic=await createImageBitmap(blob),ratio=Math.min(3,2400/Math.max(pic.width,pic.height))
 const canvas=document.createElement('canvas')
 canvas.width=pic.width*ratio;canvas.height=pic.height*ratio
 const ctx=canvas.getContext('2d')

 ctx.drawImage(pic,0,0,canvas.width,canvas.height);pic.close()
 const image=ctx.getImageData(0,0,canvas.width,canvas.height),a=image.data
 let dark=0
 for(let i=0;i<a.length;i+=32)if(a[i+3]<128||a[i+1]<90)dark++
 const invert=dark>a.length/64
 for(let i=0;i<a.length;i+=4){
  const gray=a[i+3]<120?255:a[i+1]
  const ink=a[i+3]>120&&Math.min(a[i],a[i+1],a[i+2])>155
  a[i]=a[i+1]=a[i+2]=invert?(ink?0:255):gray
  a[i+3]=255
 }
 ctx.putImageData(image,0,0)
 const worker=await Tesseract.createWorker('eng',1,{workerPath:url('worker.min.js'),workerBlobURL:false,corePath:url('tesseract-core-lstm.js'),langPath:url('').slice(0,-1),gzip:false,cacheMethod:'none',logger:m=>{if(m.status==='recognizing text')status('Reading image · '+Math.round(m.progress*100)+'%')},errorHandler:()=>{}})
 try{
  await worker.setParameters({tessedit_pageseg_mode:'11'})
  const {data}=await worker.recognize(canvas)
  const result=photoReadings(data.text)
  if(!invert&&(!result.km||!result.times.length)){
   for(let i=0;i<a.length;i+=4)a[i]=a[i+1]=a[i+2]=a[i]<145?0:255
   ctx.putImageData(image,0,0)
   const retry=photoReadings((await worker.recognize(canvas)).data.text)
   if(!result.km)result.km=retry.km
   if(!result.times.length)result.times=retry.times
  }
  return result
 }finally{await worker.terminate()}
}
