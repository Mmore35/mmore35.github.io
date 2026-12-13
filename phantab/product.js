const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const motion = document.querySelector('#motion')
const mascot = document.querySelector('.mascot')
function animate(on) {
  document.body.classList.toggle('still', !on)
  mascot.src = '../assets/ghost.svg' + (on ? '#flight' : '')
  motion.textContent = on ? 'Ⅱ' : '▶'
  motion.title = on ? 'Pause animation' : 'Resume animation'
  motion.setAttribute('aria-label', motion.title)
  motion.hidden = false
}
let paused=false
try{paused=sessionStorage.getItem('phantab-motion')==='off'}catch{}
animate(!reduced.matches && !paused)
motion.onclick = () => animate(document.body.classList.contains('still'))
reduced.onchange = () => animate(!reduced.matches)

const stories = {
  passkey: ['Use a passkey to continue', '✦', 'Your vault answers this time.',
    'In the default parity mode, Phantab can use a matching passkey saved in a supported vault for this sign-in. It removes the key from Chrome right after use.'],
  human: ['Approve this sign-in on your phone', '↗', 'The tab comes to you.',
    'Your phone needs your approval. Phantab brings the page forward and waits. Once the site accepts your confirmation, your agent can finish finding the invoice.']
}
const fields = ['#event','.symbol','#outcome','#explain'].map(id => document.querySelector(id))
stories.password = fields.map(node => node.textContent)
const buttons = document.querySelectorAll('.choices button')
for (const button of buttons) button.onclick = () => {
  for (const item of buttons) item.setAttribute('aria-pressed',String(item === button))
  fields.forEach((node,i) => node.textContent = stories[button.dataset.step][i])
  if (!reduced.matches && !document.body.classList.contains('still'))
    document.querySelector('.story').animate([{opacity:.25, transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:260})
}
