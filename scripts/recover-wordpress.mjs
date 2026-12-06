import {mkdir,writeFile} from 'node:fs/promises';
const root='https://sanchaya.org';
const out='recovery';
await mkdir(out,{recursive:true});
const report={source:root,started:new Date().toISOString(),collections:{},errors:[]};
for(const type of ['pages','posts','media','categories','tags','users','comments']){
 const records=[];
 try{
  for(let page=1;page<=1000;page++){
   const url=new URL('/wp-json/wp/v2/'+type,root);
   url.searchParams.set('per_page','100');url.searchParams.set('page',String(page));
   const res=await fetch(url,{signal:AbortSignal.timeout(45000)});
   if(!res.ok)throw Error('HTTP '+res.status+' at page '+page);
   const batch=await res.json();if(!Array.isArray(batch))throw Error('Unexpected response');
   records.push(...batch);
   const total=Number(res.headers.get('x-wp-totalpages'));
   if(batch.length<100||(total>0&&page>=total))break;
   if(page===1000)throw Error('Pagination limit reached');
   await new Promise(r=>setTimeout(r,500));
  }
 }catch(e){report.errors.push({type,error:String(e)});}
 report.collections[type]=records.length;
 await writeFile(out+'/'+type+'.json',JSON.stringify(records,null,2));
}
for(const path of ['/','/wp-sitemap.xml','/sitemap_index.xml','/feed/']){
 try{const r=await fetch(root+path,{signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error('HTTP '+r.status);await writeFile(out+'/'+(path==='/'?'homepage.html':path.replaceAll('/','_')),await r.text());}catch(e){report.errors.push({path,error:String(e)});}
}
await writeFile(out+'/report.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
