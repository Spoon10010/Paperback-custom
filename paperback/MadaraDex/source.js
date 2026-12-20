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
 details(id,d){return create("createSourceManga",{id,mangaInfo:create("createMangaInfo",{titles:[d.title||id],image:d.image||coverFallback(),author:d.author||"",artist:d.artist||"",desc:d.desc||"",status:d.status||"UNKNOWN",tags:[],hentai:false})});}
 chapter(id,num,name,extra={}){return create("createChapter",{id,chapNum:Number(num)||0,name,volume:0,langCode:"en",...extra});}
 pages(id,mangaId,pages){if(!pages.length)throw Error("No readable images were returned by the source");return create("createChapterDetails",{id,mangaId,pages:uniq(pages)});}
 async section(cb,id,title,items,more){const s=create("createHomeSection",{id,title,type:"singleRowNormal",containsMoreItems:more});cb(s);s.items=(await items).map(x=>this.tile(x));cb(s);}
}


const domain="https://madaradex.org";
const MadaraDexInfo=info("MadaraDex","MadaraDex",domain,"Experimental public-page Madara reader; protected chapters may not work","ADULT");
const mangaPath=id=>domain+"/title/"+safePart(id)+"/";
function mangaId(url){const m=str(url).match(/^https:\/\/(?:www\.)?madaradex\.org\/title\/([^/?#]+)\/?(?:[?#].*)?$/i);if(!m)return "";try{return decodeURIComponent(m[1]);}catch{return m[1];}}
class MadaraDex extends Base {
 getMangaShareUrl(id){return mangaPath(id);}
 listing(root,pageUrl){const items=new Map();for(const a of all(root,n=>n.tag==="a"&&n.attrs.href)){const id=mangaId(resolve(pageUrl,a.attrs.href));if(!id)continue;const card=(()=>{for(let c=a;c&&c.tag!=="root";c=c.parent){if(has(c,"page-item-detail")||has(c,"c-tabs-item")||has(c,"manga__item")||has(c,"manga-item"))return c;}return a;})();const image=first(card,n=>n.tag==="img");const title=txt(a)||attr(a,"title")||attr(image,"alt")||id.replace(/-/g," ");const old=items.get(id);if(!old||(!old.image&&image))items.set(id,{id,title,image:resolve(pageUrl,img(image))});}return [...items.values()];}
 async listingPage(page,query,order){
   const pageUrl=query?domain+"/page/"+page+"/?s="+esc(query)+"&post_type=wp-manga":domain+"/title/"+(page>1?"page/"+page+"/":"")+"?m_orderby="+esc(order||"latest");
   const root=await this.doc(pageUrl);const items=this.listing(root,pageUrl);
   const hasNext=!!first(root,n=>n.tag==="a"&&(n.attrs.rel==="next"||has(n,"next")||has(n,"nextpostslink"))||has(n,"nav-previous")||has(n,"navigation-ajax"));
   return {items,metadata:items.length&&hasNext?{page:page+1}:undefined};
 }
 async getSearchResults(q,m){const p=await this.listingPage(m?.page||1,str(q?.title).trim(),"latest");return this.result(p.items,p.metadata);}
 async getHomePageSections(cb){await this.section(cb,"latest","Latest updates",this.listingPage(1,"","latest").then(p=>p.items),true);await this.section(cb,"popular","Most popular",this.listingPage(1,"","views").then(p=>p.items),true);}
 async getViewMoreItems(id,m){const p=await this.listingPage(m?.page||1,"",id==="popular"?"views":"latest");return this.result(p.items,p.metadata);}
 async getMangaDetails(id){const url=mangaPath(id),root=await this.doc(url);const title=txt(first(root,n=>n.tag==="h1"||n.tag==="h3"&&inside(n,x=>has(x,"post-title"))));const cover=meta(root,"og:image")||img(first(root,n=>n.tag==="img"&&inside(n,x=>has(x,"summary_image"))));const desc=txt(first(root,n=>has(n,"summary__content")||has(n,"description-summary")));const author=txt(first(root,n=>has(n,"author-content")));const artist=txt(first(root,n=>has(n,"artist-content")));return this.details(id,{title:title||meta(root,"og:title")||id,image:imageValue(url,cover),desc:desc||meta(root,"description"),author,artist});}
 async getChapters(id){
   const url=mangaPath(id);let root=await this.doc(url);
   const parseChapters=r=>{const seen=new Set(),out=[];for(const a of all(r,n=>n.tag==="a"&&inside(n,x=>has(x,"wp-manga-chapter")))){const link=resolve(url,attr(a,"href"));if(!link.startsWith(url)||link===url||seen.has(link))continue;seen.add(link);const name=txt(a)||"Chapter";const n=Number((name.match(/(?:chapter|ch\.?)\s*(\d+(?:\.\d+)?)/i)||link.match(/chapter[-_](\d+(?:\.\d+)?)/i)||[])[1])||0;out.push(this.chapter(link,n,name));}return out;};
   let list=parseChapters(root);
   if(!list.length){try{root=await this.doc(url+"ajax/chapters/",{method:"POST"});list=parseChapters(root);}catch(e){/* no alternate endpoint */}}
   if(!list.length)throw Error("Chapter list unavailable or protected");
   return list.sort((a,b)=>b.chapNum-a.chapNum);
 }
 async getChapterDetails(id,c){const url=mangaPath(id);if(!c.startsWith(url)||c===url)throw Error("Invalid chapter link");const requestUrl=c+(c.includes("?")?"&":"?")+"style=list";const root=await this.doc(requestUrl);const nodes=all(root,n=>n.tag==="img"&&inside(n,x=>has(x,"reading-content")||has(x,"page-break")||has(x,"blocks-gallery-item")));const pages=nodes.map(n=>resolve(requestUrl,img(n))).filter(Boolean).filter(u=>!/(?:placeholder|loading|spinner|madachan)/i.test(u));if(pages.length&&pages.every(u=>/\/wp-content\/uploads\/\d+\.webp(?:\?|$)/i.test(u)))throw Error("This chapter uses protected images; open it on the source website instead.");return this.pages(c,id,pages);}
}
return {MadaraDex,MadaraDexInfo};
})();
this.Sources=_Sources;
if(typeof exports==="object"&&typeof module!=="undefined")module.exports.Sources=this.Sources;
