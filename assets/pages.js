// Both URLs are complete documents. Keep the playing synth and visited views
// alive on same-tab navigation, with normal links as the offline fallback.
;(() => {
  const sound=document.getElementById('sound')
  const music=createLullaby(sound)
  document.addEventListener('visibilitychange',()=>music.foreground(!document.hidden))
  window.addEventListener('leavevalley',()=>music.foreground(false))
  window.addEventListener('pageshow',()=>music.foreground(!document.hidden))
  if(location.protocol==='file:')return
  let page=document.body.firstElementChild
  const views=new Map([[page.id,{page,head:document.head.cloneNode(true)}]])
  const base=new URL('.',location.href)
  const routes=new Map([['','home'],['index.html','home'],['software-factory.html','essay']])
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const shared='title,link[rel=canonical],meta[name=description],meta[property^="og:"]'
  const urlFor=id=>new URL(id==='essay'?'software-factory.html':'',base)
  async function load(id) {
    if(views.has(id))return views.get(id)
    const response=await fetch(urlFor(id))
    if(!response.ok)throw Error('Could not load '+id)
    const doc=new DOMParser().parseFromString(await response.text(),'text/html')
    const view=doc.getElementById(id)
    view.hidden=true
    view.querySelector('#sound').remove()
    document.body.append(view)
    const sources=id==='essay'?['guide','experiment']:['day','landscape','stars','shift']
    await Promise.all(sources.map(name=>new Promise((resolve,reject)=>{
      const tag=document.createElement('script')
      tag.async=false
      tag.src='assets/'+name+'.js'
      tag.onload=resolve
      tag.onerror=reject
      document.head.append(tag)
    })))
    const result={page:view,head:doc.head}
    views.set(id,result)
    return result
  }
  let busy=false
  history.scrollRestoration='manual'
  const fade=(target,frames,duration)=>{
    if(reduced.matches || document.querySelector('#world.still') || !target.animate)return
    return target.animate(frames,{duration,easing:'ease-in-out',fill:'both'})
  }
  async function navigate(url,push){
    const id=routes.get(url.pathname.slice(base.pathname.length))
    if(!id || busy){ location.assign(url);return }
    busy=true
    try{
      const view=await load(id)
      if(push)history.replaceState({y:scrollY},'',location.href)
      document.querySelector('dialog[open]')?.close()
      if(page!==view.page){
        const out=fade(page,[{opacity:1},{opacity:0}],300)
        await out?.finished
        page.hidden=true
        out?.cancel()
        page=view.page
        page.querySelector('.switches').prepend(sound)
        page.hidden=false

        for(const node of view.head.querySelectorAll(shared)){
          const key=node.getAttribute('property')
          const selector=key?'meta[property="'+key+'"]':node.matches('meta')?'meta[name=description]':node.matches('link')?'link[rel=canonical]':'title'
          document.head.querySelector(selector)?.replaceWith(node.cloneNode(true))
        }
      }
      if(push)history.pushState(null,'',url)
      const section=url.hash && document.getElementById(url.hash.slice(1))
      const focus=section && page.contains(section) && section.tagName!=='DIALOG'?section:page.querySelector('h1')
      focus.tabIndex=-1
      focus.focus({preventScroll:true})
      if(!push && history.state?.y!=null)scrollTo(0,history.state.y)
      else if(focus===section)focus.scrollIntoView()
      else scrollTo(0,0)
      if(id==='home')window.dispatchEvent(new Event('showhome'))
      const enter=fade(page,[{opacity:0},{opacity:1}],470)
      busy=false
      await enter?.finished
      enter?.cancel()
    }catch{
      if(push)location.assign(url)
      else location.reload()
    }
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href]')
    if(!link || link.target || link.hasAttribute('download') || event.defaultPrevented ||
       event.button!==0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)return
    const url=new URL(link.href)
    if(url.origin!==base.origin || !url.pathname.startsWith(base.pathname) ||
        !routes.has(url.pathname.slice(base.pathname.length)) || link.getAttribute('href').startsWith('#'))return
    event.preventDefault()
    if(url.pathname===base.pathname+'index.html')url.pathname=base.pathname
    if(!busy)navigate(url,true)
  })
  window.addEventListener('popstate',()=>navigate(new URL(location.href),false))
})()
