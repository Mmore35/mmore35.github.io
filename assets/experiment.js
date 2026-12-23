// December 11 replay of 20 merged phantab PRs. Both the checks and the review
// are assumed green. Only the first two policies were used in the factory.
;(() => {
  // PR, short title, cleared revised rules, touched an owner-only file.
  const changes = [
    [57, 'Several fixes in one patch', false, false],
    [58, 'Replace a test helper on Mac', true, false],
    [59, 'Fix how page titles are interpreted', false, true],
    [60, 'Stop a test hanging for an hour', true, false],
    [63, 'Stop waiting for a lost connection', false, false],
    [64, 'Follow a page redirect', false, false],
    [65, 'Add a sign-in method', false, false],
    [66, 'Replace a withdrawn dependency', false, true],
    [67, 'Stop two checks colliding', false, true],
    [68, 'Bump the version to 0.6.3', false, true],
    [69, 'Move checks to GitHub', false, true],
    [70, 'Try a new Windows check', false, true],
    [72, 'Handle a menu interrupting a page load', true, false],
    [73, 'Fix the Mac updater', false, false],
    [74, 'Prepare release 0.6.4', false, true],
    [75, 'Read a page after navigation', true, false],
    [76, 'Clean up after a failed test', true, false],
    [77, 'Recognize an existing sign-in option', true, false],
    [78, 'Handle a late result in a test', true, false],
    [79, 'Prepare release 0.6.5', false, true]
  ]
  const policies = [
    {
      name: 'My first try.',
      text: 'I wouldn’t let the factory edit an existing test. Even fixing a bug in the test itself meant coming to get me.',
      allows: () => false
    },
    {
      name: 'The rules I use.',
      text: 'The factory can fix a broken test. I still want to see releases, dependency updates and changes to the checks themselves.',
      allows: change => change[2]
    },
    {
      name: 'What if I only protected certain files?',
      text: 'Five more get through, including a 1,894-line change. It never touched a file I’d reserved for myself.',
      example: [65,'a 1,894-line change'],
      allows: change => !change[3]
    },
    {
      name: 'What if passing the checks was enough?',
      text: 'I’d be letting the factory change the very checks it has to pass before it can merge.',
      example: [69,'change the very checks'],
      allows: () => true
    }
  ]
  const byId = id => document.getElementById(id)
  const buttons = byId('experiment').querySelectorAll('.policies button')
  const svg = 'http://www.w3.org/2000/svg'
  const source = 'https://github.com/Mmore35/phantab/pull/'
  const rows = changes.map(([number,title],i) => {
    const light = document.createElementNS(svg,'g')
    const x=150+(i%10)*11, y=54+Math.floor(i/10)*11
    light.setAttribute('transform','translate('+x+' '+y+')')
    for(const [d,fill] of [['M0 0h8v8H0z','currentColor'],['M0 0h8v2H0z','#fff5c9'],['M3 0h1v8H3zM0 4h8v1H0z','#14132e'],['M0 '+(82-y+Math.floor(i/10)*4+i%3)+'h7v1H0z','currentColor']]){
      const shape = document.createElementNS(svg,'path')
      shape.setAttribute('d',d)
      shape.setAttribute('fill',fill)
      light.append(shape)
    }
    byId('windows').append(light)
    const row = document.createElement('li')
    const link = document.createElement('a')
    link.href = source+number
    link.target='_blank'
    link.rel='noopener'
    link.textContent = '#'+number+' '+title
    const decision = document.createElement('span')
    row.append(link,decision)
    byId('results').append(row)
    return {light,decision}
  })
  function replay(selected) {
    const policy = policies[selected]
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===selected)))
    let count=0
    changes.forEach((change,i)=>{
      const pass=policy.allows(change)
      const {light,decision}=rows[i]
      light.classList.toggle('lit',pass)
      decision.textContent=pass?'Auto-merge':'Hold'
      decision.classList.toggle('passed',pass)
      if(pass)count++
    })
    byId('pass-count').textContent=count
    byId('rule-name').textContent=policy.name
    const note=byId('rule-text')
    note.textContent=policy.text
    if(policy.example){
      const [number,phrase]=policy.example
      const link=document.createElement('a')
      link.href=source+number
      link.target='_blank'
      link.rel='noopener'
      link.textContent=phrase
      const [before,after]=policy.text.split(phrase)
      note.replaceChildren(before,link,after)
    }
  }
  buttons.forEach((button,i)=>button.onclick=()=>replay(i))
  replay(1)
  byId('controls').hidden=false
})()

const copy = document.getElementById('copy')
const download = document.querySelector('a[download]')
download.href = URL.createObjectURL(new Blob([guideText], {type:'text/markdown;charset=utf-8'}))
download.download = 'factory.md'
if (navigator.clipboard) {
  copy.hidden = false
  copy.addEventListener('click', async () => {
    const status = document.getElementById('status')
    try {
      await navigator.clipboard.writeText(guideText)
      status.textContent = 'Guide copied.'
    } catch {
      status.textContent = 'Couldn’t copy. Download the file or open it to copy the text.'
    }
  })
}
