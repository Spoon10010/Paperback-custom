/* Unofficial experimental Paperback 0.8 adapter. No authentication bypass. */
"use strict";
var _Sources=(()=>{

const author="Paperback-custom", website="https://github.com/Spoon10010/Paperback-custom";
const create=(kind,data)=>App[kind](data);
const str=x=>String(x??"");
const norm=x=>str(x).trim().toLowerCase();
const esc=x=>encodeURIComponent(str(x));
const uniq=xs=>[...new Set(xs)];
function decode(x){return str(x).replace(/&(?:amp|quot|apos|lt|gt|nbsp|#\d+|#x[0-9a-f]+);/gi,e=>{const k=e.slice(1,-1).toLowerCase();const m={amp:"&",quot:'"',apos:"'",lt:"<",gt:">",nbsp:" "};if(k[0]!=="#")return m[k]||e;const n=k[1]==="x"?parseInt(k.slice(2),16):Number(k.slice(1));return n>=0&&n<=0x10ffff?String.fromCodePoint(n):e;});}
const clean=x=>decode(str(x).replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
function resolve(base,url){url=decode(str(url).trim());if(/^https:\/\//i.test(url))return url;if(/^\/\//.test(url))return "https:"+url;if(!url||/^[a-z][a-z\d+.-]*:/i.test(url)||url[0]==="#")return "";const origin=(base.match(/^https:\/\/[^/]+/)||[])[0];if(!origin)return "";if(url[0]==="/")return origin+url;if(url[0]==="?")return base.split(/[?#]/)[0]+url;return base.split(/[?#]/)[0].replace(/[^/]*$/,"")+url;}
function safePart(x){const s=str(x);if(!s||s==="."||s===".."||/[\\/]/.test(s))throw Error("Invalid identifier");return esc(s);}
const coverFallback=()=>website.replace("github.com","raw.githubusercontent.com")+"/main/paperback/Danke/includes/icon.png";
const imageValue=(base,x)=>resolve(base,x)||coverFallback();
function parse(html){
 const root={tag:"root",attrs:{},children:[],parent:null};let stack=[root];
 const tokens=String(html).replace(/<!--[\s\S]*?-->/g,"").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,"").match(/<(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+|</g)||[];
 const voids=new Set(["area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"]);
 for(const t of tokens){
   const close=t.match(/^<\/\s*([\w:-]+)/);if(close){for(let i=stack.length-1;i>0;i--)if(stack[i].tag===close[1].toLowerCase()){stack.length=i;break;}continue;}
   const open=t.match(/^<\s*([a-z][\w:-]*)/i);if(!open){if(t[0]!=="<")stack[stack.length-1].children.push(t);continue;}
   const tag=open[1].toLowerCase();const attrs={};const attr=t.slice(open[0].length,-1);const re=/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g;let m;while((m=re.exec(attr)))attrs[m[1].toLowerCase()]=decode(m[2]??m[3]??m[4]??"");
   const parent=stack[stack.length-1];const node={tag,attrs,children:[],parent};parent.children.push(node);if(!voids.has(tag)&&!t.endsWith("/>"))stack.push(node);
 }
 return root;
}
const has=(n,c)=>str(n.attrs.class).split(/\s+/).includes(c);
function all(n,pred){const out=[];function visit(x){if(typeof x==="string")return;if(pred(x))out.push(x);x.children.forEach(visit);}visit(n);return out;}
const first=(n,p)=>all(n,p)[0];
const inside=(n,p)=>{for(let c=n.parent;c;c=c.parent)if(p(c))return true;return false;};
const txt=n=>n?clean(n.children.map(c=>typeof c==="string"?c:txt(c)).join(" ")):"";
const attr=(n,k)=>n?.attrs?.[k]||"";
const img=n=>attr(n,"data-src")||attr(n,"data-lazy-src")||attr(n,"data-original")||attr(n,"src");
const meta=(root,property)=>attr(first(root,n=>n.tag==="meta"&&(n.attrs.property===property||n.attrs.name===property)),"content");
function info(id,name,domain,description,rating){return {name,version:"0.1.0",author,authorWebsite:website,description,icon:"icon.png",websiteBaseURL:domain,contentRating:rating,intents:5,sourceTags:rating==="ADULT"?[{text:"18+",type:"warning"}]:[]};}
class Base {
 constructor(){this.requestManager=create("createRequestManager",{requestsPerSecond:2,requestTimeout:25000});}
 async request(url,options={}){const res=await this.requestManager.schedule(create("createRequest",{url,method:"GET",...options}),1);if(res.status&&!(res.status>=200&&res.status<300))throw Error("HTTP "+res.status+" from source");return res.data;}
 async json(url){const d=await this.request(url);return typeof d==="string"?JSON.parse(d):d;}
 async doc(url,options){return parse(await this.request(url,options));}
 tile(x){return create("createPartialSourceManga",{mangaId:x.id,title:x.title,image:x.image||coverFallback()});}
 result(items,metadata){return create("createPagedResults",{results:items.map(x=>this.tile(x)),metadata});}
 details(id,d){return create("createSourceManga",{id,mangaInfo:create("createMangaInfo",{titles:[d.title||id],image:d.image||coverFallback(),author:d.author||"",artist:d.artist||"",desc:d.desc||"",status:d.status||"UNKNOWN",tags:[],hentai:true})});}
 chapter(id,num,name,extra={}){return create("createChapter",{id,chapNum:Number(num)||0,name,volume:0,langCode:"en",...extra});}
 pages(id,mangaId,pages){if(!pages.length)throw Error("No readable images were returned by the source");return create("createChapterDetails",{id,mangaId,pages:uniq(pages)});}
 async section(cb,id,title,items,more){const s=create("createHomeSection",{id,title,type:"singleRowNormal",containsMoreItems:more});cb(s);s.items=(await items).map(x=>this.tile(x));cb(s);}
}


const domain="https://danke.moe";
const DankeNSFWInfo=info("DankeNSFW","Danke fürs Lesen (NSFW)",domain+"/nsfw/","Experimental Paperback 0.8 reader for the separate NSFW catalogue","ADULT");
class DankeNSFW extends Base {
 constructor(){super();this.feedCache=new Map();}
 async catalog(){
   const catalogueUrl=domain+"/nsfw/";
   const root=await this.doc(catalogueUrl);
   const entries=new Map();
   for(const a of all(root,n=>n.tag==="a"&&n.attrs.href)){
     const href=resolve(catalogueUrl,attr(a,"href"));
     const match=href.match(/^https:\/\/(?:www\.)?danke\.moe\/(?:nsfw\/)?(?:read\/manga|reader\/series|manga|series)\/([^/?#]+)\/?(?:[?#].*)?$/i);
     if(!match)continue;
     let id;try{id=decodeURIComponent(match[1]);safePart(id);}catch(e){continue;}
     const image=first(a,n=>n.tag==="img");
     const title=attr(a,"title")||attr(image,"alt")||txt(a)||id.replace(/[-_]/g," ");
     const candidate={id,title,image:resolve(catalogueUrl,img(image)),updated:0};
     const previous=entries.get(id);
     if(!previous||(!previous.image&&candidate.image))entries.set(id,candidate);
   }
   // Some Guya instances expose the catalogue with explicitly tagged entries.
   // Only use entries marked as part of this catalogue; never expose all series as a fallback.
   if(!entries.size){
     const data=await this.json(domain+"/api/get_all_series/");
     if(data&&typeof data==="object")for(const [key,d] of Object.entries(data)){
       if(!d||typeof d!=="object")continue;
       const explicit=d.nsfw===true||d.is_nsfw===true||d.isNsfw===true||norm(d.category)==="nsfw"||norm(d.content_rating)==="adult";
       if(!explicit)continue;
       const id=str(d.slug||key);try{safePart(id);}catch(e){continue;}
       entries.set(id,{id,title:str(d.title||key),image:imageValue(domain+"/",d.cover),updated:Number(d.last_updated)||0});
     }
   }
   if(!entries.size)throw Error("The site's separate catalogue did not return readable entries");
   return [...entries.values()];
 }
 async series(id){
   const hit=this.feedCache.get(id);if(hit&&Date.now()-hit.time<120000)return hit.value;
   const d=await this.json(domain+"/api/series/"+safePart(id)+"/");if(!d||!d.chapters)throw Error("Unexpected series response");
   this.feedCache.set(id,{value:d,time:Date.now()});return d;
 }
 getMangaShareUrl(id){return domain+"/read/manga/"+safePart(id)+"/";}
 async getSearchResults(q){const terms=norm(q?.title).split(/\s+/).filter(Boolean);return this.result((await this.catalog()).filter(x=>terms.every(t=>norm(x.title+" "+x.id).includes(t))));}
 async getHomePageSections(cb){const items=await this.catalog();await this.section(cb,"catalogue","NSFW catalogue",items,false);}
 async getViewMoreItems(){return this.result([]);}
 async getMangaDetails(id){const d=await this.series(id);return this.details(id,{title:d.title||id,image:imageValue(domain+"/",d.cover),author:d.author,artist:d.artist,desc:clean(d.description)});}
 async getChapters(id){const d=await this.series(id);const list=[];for(const [number,c] of Object.entries(d.chapters)){const n=Number(number);if(!Number.isFinite(n))continue;const keys=Object.keys(c.groups||{}).filter(k=>Array.isArray(c.groups[k])&&c.groups[k].length);const prior=c.preferred_sort||d.preferred_sort||[];keys.sort((a,b)=>(prior.indexOf(a)<0?999:prior.indexOf(a))-(prior.indexOf(b)<0?999:prior.indexOf(b)));for(const g of keys){const date=Number(c.release_date?.[g]);list.push(this.chapter(JSON.stringify([number,g]),n,c.title||"Chapter "+number,{volume:Number(c.volume)||0,group:d.groups?.[g]||g,time:new Date(date>0?date*1000:Date.now())}));}}return list.sort((a,b)=>b.chapNum-a.chapNum);}
 async getChapterDetails(id,chapterId){const [num,g]=JSON.parse(chapterId);const d=await this.series(id);const c=d.chapters[num];const files=c?.groups?.[g];if(!Array.isArray(files))throw Error("Chapter unavailable");const prefix=domain+"/media/manga/"+safePart(d.slug||id)+"/chapters/"+safePart(c.folder)+"/"+safePart(g)+"/";return this.pages(chapterId,id,files.map(f=>/^https:\/\//i.test(f)?f:prefix+safePart(f)));}
}
return {DankeNSFW,DankeNSFWInfo};
})();
this.Sources=_Sources;
if(typeof exports==="object"&&typeof module!=="undefined")module.exports.Sources=this.Sources;
