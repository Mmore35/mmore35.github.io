// December 11 retrospective. Outcomes concern the diff alone. No GitHub writes.
const changes = [
  [76, true, 'Clean up after a failed test', 'A test starts a program and sometimes leaves it running. The fix changes the setup shared by several tests so it stops the program when the test gives up.', 'My old rules blocked edits to existing test code. That’s exactly where this bug lived. The new rules allowed the edit. In the actual run a separate Mac test failed, so the factory stopped anyway.'],
  [63, false, 'Stop waiting for a lost connection', 'Chrome disconnects. The agent fixes the wait, adds a test and starts a new version section in the release notes.', 'I want the fix. I also want to choose the next version myself. Starting that section was enough to hold the whole change.'],
  [75, true, 'Follow a page that moved', 'An agent tries to read a page just as a form sends it somewhere else. The fix reads the new page and adds a test for that race.', 'The fix and its tests fit inside my rules. No release decisions or changes to the checks came along for the ride.'],
  [67, false, 'Stop two checks colliding', 'Two test runs interfere with each other. The proposed fix changes the script that starts those checks.', 'I want to look at any edit to the machinery that decides whether the factory can merge. Even a good fix has to wait.'],
  [73, false, 'Fix the Mac updater', 'On a Mac, the newly downloaded app won’t start. A small change lets it run. The patch includes no test for the change.', 'A small fix still needs test evidence in the change. Passing the existing suite alone doesn’t clear that rule.'],
  [60, true, 'A test hangs for an hour', 'A test tries to read everything in a temporary folder. One entry can make it wait forever. The fix limits the search to ordinary files.', 'This fixes the test itself. I allow that now, provided the test still checks what it’s supposed to.'],
  [66, false, 'Replace a withdrawn library', 'The project’s checks fail because a library version was withdrawn. The patch moves to the next version.', 'Changes to third-party libraries wait for me. A broken build doesn’t change who picks the version.'],
  [78, true, 'A result arrives late', 'A test expects a result on the first call. The app can legitimately return it on the next one. The test now looks there too.', 'The result still has to show up. The fix lets the test follow the behavior the app already promises.'],
  [74, false, 'Get a release ready', 'Everything is tested. This change updates the version number and release notes for 0.6.4.', 'I decide what goes in a release and when it goes out. That includes setting the version number.'],
  [58, true, 'Replace a test helper', 'A Mac test sometimes fails after overwriting a stand-in program. The fix writes a fresh copy and renames it into place.', 'Changing how a test sets up its example is allowed. The test still has to check the same result.'],
  [69, false, 'Move checks to GitHub', 'Run the Windows and Mac checks on GitHub whenever somebody pushes a change.', 'I keep control of the workflow that runs the checks.'],
  [72, true, 'A menu interrupts a page load', 'Opening a browser page fails when a password manager menu interrupts the connection. This patch handles that interruption and tests it.', 'This repairs existing behavior with test coverage. The revised rules allowed the changed files.'],
  [64, false, 'Keep up with a redirect', 'A page sends visitors to another address. The fix follows it, adds coverage and includes a new version heading in the release notes.', 'That heading is a release decision. I’d look at the patch before it landed.'],
  [57, false, 'Several fixes at once', 'One patch tackles three problems that turn up on a busy machine. Together the changes exceed the amount of text the checker can inspect.', 'If the checker can’t read the whole change, it stops.'],
  [77, true, 'An existing option gets overlooked', 'A sign-in page already offers several choices. The change fixes a case where phantab stopped even though a supported choice was available. It includes tests.', 'The changed files and tests fit the revised rules. This replay only checks the change on paper. A reviewer still has to look at the behavior.'],
  [68, false, 'Bump the version', 'The code is ready. The patch updates the app and extension to version 0.6.3.', 'Version updates belong to me, even when the code is ready.'],
  [59, false, 'A page title causes confusion', 'Ordinary pages with titles like “One more step to your order” get mistaken for a different kind of page. The proposed change is unusually large.', 'The change exceeded my size limits. I’d want to see the whole thing.'],
  [70, false, 'Try a new Windows check', 'A trial change updates the workflow that checks the project on Windows.', 'Even a trial changes what gets tested. I keep those workflows under my review.'],
  [65, false, 'Add a way to sign in', 'A large patch adds support for another sign-in method.', 'This exceeded the size limits. I also keep new features outside the scope of the bug-fixing factory.'],
  [79, false, 'Prepare the next release', 'The proposed change brings the app and extension version numbers up to 0.6.5 and updates the release notes.', 'Still my call. The version number alone is enough to hold the patch.']
]
const byId = id => document.getElementById(id)
const answers = new Map()
let current = 0
const resultText = pass => pass ? 'Pass' : 'Hold'
function summary() {
  const body = byId('results')
  body.replaceChildren()
  const count = [...answers.values()].filter(Boolean).length
  const passed = changes.filter(change => change[1]).length
  const picks = answers.size ? 'You’d let ' + count + ' through and hold ' + (answers.size-count) + '. ' : ''
  byId('totals').textContent = picks + 'My first rules passed 0 of 20. The revised rules passed ' + passed + ' of 20. Pick any change to see why.'
  changes.forEach(([id, pass, name], i) => {
    const row = body.insertRow()
    const link = document.createElement('button')
    link.textContent = '#' + id + ' ' + name
    link.onclick = () => show(i)
    const head = document.createElement('th')
    head.scope = 'row'
    head.append(link)
    row.append(head)
    for (const value of [answers.get(i),false,pass]) {
      const cell = row.insertCell()
      cell.textContent = value === undefined ? '·' : resultText(value)
      if (value) cell.className = 'passed'
    }
  })
}
function reveal() {
  const [,pass,,,reason] = changes[current]
  const verdict = byId('verdict')
  verdict.replaceChildren()
  const choice = answers.get(current)
  byId('allow').setAttribute('aria-pressed',choice === true)
  byId('hold').setAttribute('aria-pressed',choice === false)
  if (choice !== undefined || byId('record').open) {
    const line = document.createElement('strong')
    line.textContent = pass ? 'My revised rules let this through.' : 'My revised rules held this for me.'
    const why = document.createElement('p')
    why.textContent = reason
    verdict.append(line,why)
  }
  summary()
}
function show(i) {
  current = i
  const [id,,name,proposal] = changes[i]
  byId('position').textContent = 'Change ' + (i+1) + ' of ' + changes.length
  byId('source').href = 'https://github.com/Mmore35/phantab/pull/' + id
  byId('source').textContent = 'PR #' + id + ' ↗'
  byId('case-name').textContent = name
  byId('proposal').textContent = proposal
  byId('previous').disabled = i === 0
  byId('next').textContent = i === changes.length-1 ? 'Compare all 20 ↓' : 'Next change →'
  reveal()
  if (!byId('controls').hidden) {
    byId('case-name').focus({preventScroll:true})
    byId('case').scrollIntoView({block:'nearest'})
  }
}
for (const button of ['allow','hold']) {
  byId(button).onclick = () => {
    answers.set(current,button === 'allow')
    reveal()
  }
}
byId('reset').onclick = () => {
  answers.clear()
  byId('record').open = false
  show(0)
}
byId('previous').onclick = () => show(current-1)
byId('next').onclick = () => {
  if (current+1 < changes.length) return show(current+1)
  byId('record').open = true
  byId('record').querySelector('summary').focus()
}
show(0)
byId('controls').hidden = false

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
