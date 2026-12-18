// Public, deterministic concept fixtures. No model, account, or computer access.
import { weekPlan, days, clock } from './demo-scenes.js';
export { days, clock };
export const stories = {
  music: {
    eyebrow: 'THE THING YOU KEEP PUTTING OFF', label: 'Your first release', icon: '↗',
    line: 'That track deserves to leave your laptop.', name: 'AFTERLIGHT',
    request: 'Help me finish my first track and get it ready to release. I want to learn the mix myself.',
    sources: [['Audio folder', 'afterlight_v07.wav', 'A rough mix and three earlier versions.'], ['Notes', 'The sound I’m chasing', 'Warm, late-night, a little imperfect.'], ['Calendar', 'Two creative sessions', 'Tuesday and Thursday, 19:00–20:00.']],
    memory: ['Warm, late-night sound', 'You want to learn the mix', 'Ask before spending or publishing'],
    steps: ['An idea, captured', 'A plan takes shape', 'While you were away', 'Your taste comes in', 'The next step is ready'],
    changes: [['budget', 'Keep it under $100'], ['coach', 'Give me mixing guidance']],
    decision: 'What should this release feel like?', decisionDetail: 'Two cover directions. Same track. This is your call.',
    options: [['quiet', 'Quiet hours', 'Intimate. Textural. After midnight.'], ['electric', 'Electric sky', 'Bold. Bright. A little restless.']],
    followup: 'Thursday · 19:00', next: 'Your next mixing session',
  },
  week: {
    eyebrow: 'THE WEEK THAT DOESN’T FIT', label: 'Your life, less chaotic', icon: '◷',
    line: 'Classes. Shifts. Deadlines. Still a life.', name: 'ROOM TO BREATHE',
    request: 'Pull my deadlines into a week that actually works. Keep my shifts and Thursday dinner. Help me learn, too.',
    sources: [['Course portal', 'Four study tasks', 'Design draft, reading notes, statistics, final pass.'], ['Work rota', 'Two café shifts', 'Tuesday 16:00–20:00 · Friday 15:00–19:00.'], ['Calendar', 'Classes & Thursday dinner', 'Fixed commitments stay in place.']],
    memory: ['Thursday dinner is protected', 'Classes and work come first', 'You do the actual coursework'],
    steps: ['The whole week, heard', 'Everything in one place', 'Life changes. It adapts.', 'Choose how to begin', 'Room to move forward'],
    changes: [['evenings', 'Keep study before 5'], ['shift', 'Add a Wednesday shift'], ['missed', 'I missed Tuesday']],
    decision: 'How do you want to start?', decisionDetail: 'The time is reserved. You choose the kind of support.',
    options: [['together', 'Work with me', 'Prompts to help you develop your own ideas.'], ['focus', 'Give me focus', 'A clean checklist. Space to think for yourself.']],
    followup: 'Before your next study block', next: 'A quick plan check-in',
  },
  night: {
    eyebrow: 'LESS “WE SHOULD.” MORE “WE DID.”', label: 'Bring your people together', icon: '✳',
    line: 'Turn “we should hang out” into a night.', name: 'OFF THE RECORD',
    request: 'Help me put together a music night for twenty friends. Small budget. Good sound. No endless group chat.',
    sources: [['Group chat', 'Friday works for everyone', 'Twenty fictional friends, one open evening.'], ['Saved ideas', 'A room, a playlist, a feeling', 'A listening room or a little apartment session.'], ['Notes', 'A $500 spending limit', 'Food, sound and a space. Ask before committing.']],
    memory: ['Twenty friends, Friday evening', 'Music comes first', 'Invites and spending need your okay'],
    steps: ['A night worth making', 'The details come together', 'The setup, handled', 'Make it your kind of night', 'Ready to bring people in'],
    changes: [['budget', 'Keep it under $250'], ['early', 'Wrap up before 10']],
    decision: 'What kind of night are we making?', decisionDetail: 'The invite, playlist brief and run of show will follow your lead.',
    options: [['listening', 'A listening night', 'Bring one track. Share the story behind it.'], ['dancing', 'A little dance floor', 'Clear some space. Let the playlist take over.']],
    followup: 'Wednesday · 18:00', next: 'Review the invitation draft',
  }
};
export function newState(id) {
  return { name: stories[id].name, budget: false, coach: true, evenings: false, shift: false, missed: false, early: false, choice: stories[id].options[0][0] };
}
export function planFor(id, s) {
  if (id === 'music') {
    const costs = s.budget ? [['Cover',20],['Mastering',60],['Distribution',20]] : [['Cover',60],['Mastering',90],['Distribution',30]];
    return { costs, total: costs.reduce((n, [,v])=>n+v,0), budget: s.budget?100:200, summary: s.coach?'You mix. Your worker prepares the session.':'Your worker prepares a mix review checklist.',
      tasks: ['Organize the track versions', 'Prepare two cover directions', 'Build a release checklist', s.coach?'Set up a guided mixing session':'Prepare a mix review checklist'],
      output: `${s.name} — mastering handoff\nLatest mix: afterlight_v07.wav · 24-bit WAV / 44.1 kHz / stereo\nReference: reference_track.wav\nWritten brief: ${s.name}_mastering_brief.md\nEarlier versions are preserved separately.\nSample budget: $${costs.reduce((n,[,v])=>n+v,0)} / $${s.budget?100:200}.\n${s.coach?'Ask the engineer for brief notes so you can learn from the process.':'Review the rough mix before approving the handoff.'}\nReview the files, written brief and recipient. The sample email remains unsent.` };
  }
  if (id === 'week') {
    const schedule=weekPlan(s);
    return {...schedule, summary: s.evenings?'Six study hours. Your evenings stay yours.':'Six study hours around the rest of your life.',
      tasks: ['Collect four course deadlines', 'Keep classes, shifts and dinner', `Place ${schedule.minutes/60} study hours`, s.choice==='together'?'Prepare prompts for your next session':'Prepare a distraction-free checklist'],
      output: `${s.name}\n${schedule.study.map(t=>`${days[t.day]} ${clock(t.start)}–${clock(t.end)} · ${t.name}`).join('\n')}\n${s.choice==='together'?'Start with your own rough design; use the prompts to test your choices.':'Open your brief, sketch three directions, choose one to develop.'}\nThursday dinner protected. This is a fictional schedule; no calendar was changed.`};
  }
  const costs=s.budget?[['Space at home',0],['Food & soft drinks',90],['Sound',80]]:[['Listening room',180],['Food & soft drinks',120],['Sound',80]];
  const total=costs.reduce((n,[,v])=>n+v,0);
  const venue=s.budget?'The living room':'The listening room';
  const end=s.early?'21:30':'23:00';
  const invite=s.choice==='listening'?`Bring one track and the story behind it. Twenty friends, a good system, and time to really listen.`:`A small room. A good playlist. Twenty friends making a little space to dance.`;
  return {costs,total,budget:s.budget?250:500,venue,end,invite,summary:`Twenty friends. ${venue}. $${total} planned.`,
    tasks:['Gather everyone’s availability','Build a budget that fits','Draft the invitation','Prepare the playlist brief'],
    output:`${s.name}\nFriday, 19:00–${end} · ${venue}\n${invite}\nSample budget: $${total} / $${s.budget?250:500}.\nWednesday 18:00: review the invitation. No invitations sent. No bookings made.`};
}
