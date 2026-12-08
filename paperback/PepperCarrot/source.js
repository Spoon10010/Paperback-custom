/* Unofficial dependency-free Paperback 0.8 bundle. Comic by David Revoy and contributors, CC BY 4.0. */
(function(factory){
  var host=typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:typeof global!=='undefined'?global:typeof self!=='undefined'?self:this;
  if(typeof exports==='object'&&typeof module!=='undefined')module.exports=factory(host);
  else if(typeof define==='function'&&define.amd)define([],function(){return factory(host);});
  else host.Sources=factory(host);
})(function(host){
  'use strict';
  const base='https://www.peppercarrot.com', root=base+'/0_sources/', id='pepper-carrot-en', title='Pepper & Carrot';
  const PepperCarrotInfo={version:'1.0.0',name:title,icon:'icon.png',author:'Paperback-custom',authorWebsite:'https://github.com/Spoon10010/Paperback-custom',description:'English open-license webcomic by David Revoy. Unofficial extension; CC BY 4.0.',contentRating:'EVERYONE',websiteBaseURL:base,intents:5,sourceTags:[]};
  function f(legacy,modern,data){if(typeof host[legacy]==='function')return host[legacy](data);if(host.App&&typeof host.App[modern]==='function')return host.App[modern](data);throw Error('Paperback factory unavailable: '+legacy);}
  const episodeNum=e=>Number(e.name.match(/^ep(\d+)_/)[1]);
  const episodeTitle=e=>e.name.replace(/^ep\d+_/,'').replace(/-/g,' ');
  const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const pad=n=>String(n).padStart(2,'0');
  function image(e,page,ext='jpg',res='low-res'){return root+e.name+'/'+res+'/en_Pepper-and-Carrot_by-David-Revoy_E'+pad(episodeNum(e))+(page===null?'':'P'+pad(page))+'.'+ext;}
  function cover(e){return image(e,null);}
  // Extract exact published filenames where possible, including animated GIF pages.
  function pageUrls(e,html){
    const found=new Map();const re=/en_Pepper-and-Carrot_by-David-Revoy_E(\d+)P(\d+)\.(jpg|gif|png|jpeg)/gi;
    let m;while((m=re.exec(html||''))!==null){if(Number(m[1])!==episodeNum(e))continue;const n=Number(m[2]);if(n>=0&&n<=e.total_pages&&(!found.has(n)||m[3].toLowerCase()==='gif'))found.set(n,m[3].toLowerCase());}
    const pages=[];for(let p=0;p<=e.total_pages;p++)pages.push(image(e,p,found.get(p)||(episodeNum(e)===4&&p===5?'gif':'jpg')));return pages;
  }
  class PepperCarrot{
    constructor(cheerio){this.cheerio=cheerio;this.requestManager=f('createRequestManager','createRequestManager',{requestsPerSecond:2,requestTimeout:20000});this.cache=null;this.expiry=0;}
    async fetch(url){const request=f('createRequestObject','createRequest',{url,method:'GET'});const res=await this.requestManager.schedule(request,1);if(res.status<200||res.status>=300)throw Error('Pepper & Carrot HTTP '+res.status);return res.data;}
    async episodes(){if(this.cache&&Date.now()<this.expiry)return this.cache;const data=await this.fetch(root+'episodes.json');const raw=typeof data==='string'?JSON.parse(data):data;if(!Array.isArray(raw))throw Error('Unexpected episode index');const es=raw.filter(e=>e&&/^ep\d+_[A-Za-z0-9-]+$/.test(e.name)&&Number.isInteger(e.total_pages)&&e.total_pages>0&&e.total_pages<200&&Array.isArray(e.translated_languages)&&e.translated_languages.includes('en')).sort((a,b)=>episodeNum(b)-episodeNum(a));if(!es.length)throw Error('No English episodes returned');this.cache=es;this.expiry=Date.now()+300000;return es;}
    check(m){if(m!==id)throw Error('Unknown comic: '+m);}
    tile(e){if(typeof host.createMangaTile==='function')return host.createMangaTile({id,title:f('createIconText','createIconText',{text:title}),image:cover(e)});return f('createPartialSourceManga','createPartialSourceManga',{mangaId:id,title,image:cover(e),subtitle:'Latest: '+episodeNum(e)});}
    async getMangaDetails(m){this.check(m);const es=await this.episodes();const d={titles:[title,'Pepper and Carrot','Pepper&Carrot'],image:cover(es[0]),author:'David Revoy',artist:'David Revoy',desc:'An open fantasy webcomic about a young witch and her cat. Created by David Revoy and translated by contributors. CC BY 4.0. Official website: https://www.peppercarrot.com/',status:0,tags:[],hentai:false};if(typeof host.createManga==='function')return host.createManga({id:m,...d});return f('createSourceManga','createSourceManga',{id:m,mangaInfo:f('createMangaInfo','createMangaInfo',d)});}
    async getChapters(m){this.check(m);return (await this.episodes()).map(e=>f('createChapter','createChapter',{id:e.name,mangaId:m,chapNum:episodeNum(e),name:episodeTitle(e),langCode:'en'}));}
    async getChapterDetails(m,c){this.check(m);const e=(await this.episodes()).find(x=>x.name===c);if(!e)throw Error('Episode not found: '+c);let html='';try{html=await this.fetch(base+'/en/webcomic/'+e.name+'.html');}catch(err){/* use documented filename convention */}return f('createChapterDetails','createChapterDetails',{id:c,mangaId:m,pages:pageUrls(e,html)});}
    getMangaShareUrl(m){this.check(m);return base+'/en/';}
    async getSearchResults(q){const es=await this.episodes();const s=norm(q&&q.title),hay=norm(title+' Pepper and Carrot David Revoy fantasy witch '+es.map(episodeTitle).join(' '));return f('createPagedResults','createPagedResults',{results:!s||s.split(' ').every(w=>hay.includes(w))?[this.tile(es[0])]:[]});}
    searchRequest(q,m){return this.getSearchResults(q,m);}
    async getSearchTags(){return [];}
    async getTags(){return [];}
    async getHomePageSections(cb){const es=await this.episodes();const section=f('createHomeSection','createHomeSection',{id:'series',title:'Pepper & Carrot',type:'singleRowNormal',view_more:false});section.items=[this.tile(es[0])];cb(section);}
    async getViewMoreItems(){return f('createPagedResults','createPagedResults',{results:[]});}
  }
  return {PepperCarrotInfo,PepperCarrot};
});
