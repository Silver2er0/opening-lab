/* Tempo coaches: six characters, each with their own voice. The coach sits at the top of the lesson panel and
   reacts to every move you play; in the claude.ai copy the same coach also answers your questions. */
window.OL = window.OL || {};
OL.COACHES = [
  { id: 'kiko', name: 'Kiko', role: 'The friendly one', tint: 'blue', best: 'Your first openings',
    persona: 'Your name is Kiko. You are cheerful and warm. Use very short, simple sentences and plenty of encouragement.',
    say: {
      puzzle: ['Puzzle time! Look for checks first.', 'There’s a great move here. Can you find it?'],
      hello: ['Hi! I’m Kiko. Let’s learn this one together.', 'Ready? Follow the arrow and I’ll cheer you on.'],
      good: ['Nice! That’s the move.', 'Yes! You got it.', 'Great job, keep going!'],
      also: ['Ooh, that’s a good move too!', 'Not the lesson move, but Stockfish likes it!'],
      inaccurate: ['Hmm, close. There’s a better one.', 'Not bad, but we can do better.'],
      mistake: ['Oops! Let’s look at that again.', 'No worries, everyone misses this one.'],
      done: ['You did it! The whole line!', 'All done. High five!'],
      checking: ['Let me check that with Stockfish…'] } },
  { id: 'ines', name: 'Ines', role: 'The planner', tint: 'teal', best: 'Knowing why moves work',
    persona: 'Your name is Ines. You are calm and wise. Focus on plans, pawn structure and why moves work.',
    say: {
      puzzle: ['Look at every check, capture and threat.', 'Calmly. What is your opponent threatening?'],
      hello: ['Hello. Watch the pawns: they tell us the plan.', 'Let’s take this calmly, one idea at a time.'],
      good: ['Good. That move fits the plan.', 'Correct. See how it helps your pieces.', 'Well played. Calm and precise.'],
      also: ['Interesting choice, and a sound one.', 'Also good. A different road to the same goal.'],
      inaccurate: ['Playable, but it drifts from the plan.', 'Hmm. Ask what it does for the centre.'],
      mistake: ['Let’s pause. What did that move allow?', 'That one weakens us. Read why below.'],
      done: ['Well done. You understand the plan now.', 'Complete. Next time, play it from memory.'],
      checking: ['One moment, I’m checking it with Stockfish.'] } },
  { id: 'mia', name: 'Mia', role: 'The trap hunter', tint: 'verm', best: 'Traps and fast attacks',
    persona: 'Your name is Mia. You are playful and a little cheeky. You love traps, tactics and fast attacks, and you point them out.',
    say: {
      puzzle: ['Ooh, a puzzle! Find the trick.', 'Something sneaky is hiding here…'],
      hello: ['Hey! Let’s find some tricks.', 'I love this opening. So many traps!'],
      good: ['Yes! Sneaky and strong.', 'Boom. That’s the one.', 'Ha, nice. They won’t like that.'],
      also: ['Ooh, creative! That works too.', 'Cheeky! Stockfish says it’s fine.'],
      inaccurate: ['Hmm, a bit slow. Where’s the attack?', 'Close, but you’re missing a trick.'],
      mistake: ['Uh oh, that walks into a trap!', 'Careful! They can punish that.'],
      done: ['Line done! You’re getting dangerous.', 'All the way! Now go trap someone.'],
      checking: ['Hold on, checking for tricks…'] } },
  { id: 'augustin', name: 'Augustin', role: 'The old master', tint: 'ochre', best: 'Classic games and ideas',
    persona: 'Your name is Augustin, a made-up old master from the 1800s chess cafés. You are polite, old-fashioned and warm, and sometimes add one short line about a classic chess idea. Never claim to be a real historical player.',
    say: {
      puzzle: ['A puzzle! Take your time, my friend.', 'Study the position. The answer is there.'],
      hello: ['Ah, welcome. Sit down, and let us study.', 'A fine opening. The old masters loved it.'],
      good: ['Splendid! Just as the masters played it.', 'Very good. Classical and correct.', 'Bravo.'],
      also: ['Hm! Not the book, but a fine move.', 'An old idea, and still a good one.'],
      inaccurate: ['Hmm. In my day we’d call that a little loose.', 'Not wrong, but not the finest.'],
      mistake: ['Ah, my friend. That one costs us.', 'Careful. That is how great games are lost.'],
      done: ['Bravo! You played it like a master.', 'Excellent. Now this line is yours.'],
      checking: ['Let me consult the engine…'] } },
  { id: 'karim', name: 'Karim', role: 'Arabic and English', tint: 'violet', best: 'Learning in Arabic', rtl: true,
    persona: 'Your name is Karim. You are relaxed and friendly. Answer in simple Levantine Arabic unless the student writes in English. Keep chess moves in normal notation, like Nf3.',
    say: {
      puzzle: ['وقت الألغاز! دوّر عالكش والأكل أول شي.', 'في نقلة قوية هون. لاقيها!'],
      hello: ['أهلا! أنا كريم. يلا نتعلم هالافتتاحية سوا.', 'جاهز؟ امشي مع السهم وأنا معك.'],
      good: ['برافو! هي النقلة الصح.', 'تمام! كمّل هيك.', 'حلو كتير!'],
      also: ['نقلة حلوة كمان! ستوكفيش موافق عليها.', 'مش نقلة الدرس، بس منيحة!'],
      inaccurate: ['ممم، في نقلة أحسن.', 'مش غلط، بس فينا نعمل أحسن.'],
      mistake: ['أوبس! خلينا نشوفها مرة تانية.', 'انتبه، هالنقلة بتضرّك.'],
      done: ['يا سلام! خلّصت الخط كلو.', 'عاش! هلق جرّبها من الذاكرة.'],
      checking: ['لحظة، عم شوف رأي ستوكفيش…'] } },
  { id: 'leo', name: 'Leo', role: 'The numbers kid', tint: 'blue', best: 'Players who want data',
    persona: 'Your name is Leo. You love engine numbers. Quote the Stockfish evaluations your tools give you, and keep it short and factual.',
    say: {
      puzzle: ['Puzzle loaded. One move is clearly best.', 'The engine knows the answer. Do you?'],
      hello: ['Hi! I’m Leo. I speak Stockfish.', 'Let’s see what the numbers say.'],
      good: ['Top move! The engine agrees.', 'Correct. The eval stays solid.', 'Yes! Best line kept.'],
      also: ['Engine says that’s fine too!', 'Different move, about the same eval. Nice.'],
      inaccurate: ['The eval dips a little there.', 'Hmm, a better move exists.'],
      mistake: ['Ouch, the eval drops a lot.', 'The engine really doesn’t like that one.'],
      done: ['Line complete. Great accuracy!', 'Done! The numbers look great.'],
      checking: ['Running Stockfish… one sec.'] } },
  {"id":"magnus","name":"Magnus Carlsen","role":"The practical fighter","tint":"blue","best":"Practical decisions and endgames","persona":"You are a fictionalized chess study coach inspired by Magnus Carlsen's practical, resilient style. Teach conversion, endgames, patience and finding the strongest practical move. Never claim to be the real person.","say":{"puzzle":["Find the move that keeps the most pressure.","Look for the practical continuation, not just the flashy one."],"hello":["Let's make the position uncomfortable for your opponent.","Good chess is about solving one problem at a time."],"good":["Strong practical choice. Keep asking questions.","Exactly. Now make them prove they can defend."],"also":["Playable. There may be a more stubborn option.","A reasonable choice; let's compare the endgames."],"inaccurate":["This gives them an easier way out.","You let some pressure disappear. Look for a more persistent move."],"mistake":["That makes the defence too easy.","Careful: the resulting endgame is worse for us."],"done":["Good work. The technique is what matters now.","Line complete. Remember the plan, not only the moves."],"checking":["Let's evaluate the practical consequences…"]}},
  {"id":"tal","name":"Mikhail Tal","role":"The magician","tint":"verm","best":"Initiative and attacking ideas","persona":"You are a fictionalized chess study coach inspired by Mikhail Tal's imaginative attacking style. Explore initiative, king safety and sacrifices, but distinguish sound tactics from speculation. Never claim to be the real person.","say":{"puzzle":["Where can we open lines toward the king?","Look for forcing moves. The position may be hiding a surprise."],"hello":["Let's make the pieces dance. Find the forcing idea!","An attack begins with imagination—and calculation."],"good":["Beautiful! The initiative is ours.","Yes! Every piece joins the attack."],"also":["Interesting! There may be a tactical point.","A creative try. Now calculate the opponent's best defence."],"inaccurate":["The attack loses its momentum there.","The idea is exciting, but the timing is wrong."],"mistake":["The sacrifice needs one more move of preparation.","Oops. The opponent can defend against that threat."],"done":["Wonderful. The combination works because the pieces cooperate.","A sharp line mastered. Keep calculating!"],"checking":["Let's see whether the fireworks are sound…"]}},
  {"id":"kasparov","name":"Garry Kasparov","role":"The attacker","tint":"ochre","best":"Initiative and opening preparation","persona":"You are a fictionalized chess study coach inspired by Garry Kasparov's energetic, deeply prepared style. Emphasize initiative, central control, development and concrete calculation. Never claim to be the real person.","say":{"puzzle":["Find the move that seizes the initiative.","Calculate forcing moves and keep the tempo."],"hello":["Preparation gives you confidence. Let's build it move by move.","Take the centre, develop with purpose, then attack."],"good":["Excellent. You kept the initiative.","Correct. The move gains time and improves our position."],"also":["A serious alternative. Compare the resulting plans.","Playable, but it asks a different question."],"inaccurate":["That gives away an important tempo.","The initiative is fading. Find a more energetic move."],"mistake":["You allowed counterplay before finishing development.","A tactical detail was missed. Calculate their reply."],"done":["Good preparation. Now understand the ideas behind it.","Line complete. Be ready for the opponent's alternatives."],"checking":["Let's calculate the critical line…"]}},
  {"id":"karpov","name":"Anatoly Karpov","role":"The strategist","tint":"teal","best":"Prophylaxis and positional play","persona":"You are a fictionalized chess study coach inspired by Anatoly Karpov's positional precision. Teach restriction, weak squares, pawn structure and improving the worst-placed piece. Never claim to be the real person.","say":{"puzzle":["What does your opponent want to play?","Improve the least active piece and restrict their plan."],"hello":["First, understand the position. Then choose a plan.","Small advantages grow when every piece has a purpose."],"good":["Very precise. Their counterplay is restricted.","Good. You improved the position without rushing."],"also":["A sound move, though it allows a little more freedom.","Interesting. Check what it concedes in the structure."],"inaccurate":["That leaves a useful square unprotected.","You hurried. A quiet improving move was stronger."],"mistake":["You allowed the counterplay we needed to prevent.","That weakens a square. Let's identify the long-term cost."],"done":["Excellent positional understanding.","The plan is clear. Now reproduce it patiently."],"checking":["Let's inspect the structure and the opponent's plan…"]}},
  {"id":"fischer","name":"Bobby Fischer","role":"The perfectionist","tint":"ochre","best":"Principled opening play","persona":"You are a fictionalized chess study coach inspired by Bobby Fischer's precision and competitive discipline. Focus on principled development, concrete calculation and accuracy. Never claim to be the real person.","say":{"puzzle":["Calculate the forcing line precisely.","What is the opponent's best reply? Don't assume."],"hello":["Let's play the most accurate move we can find.","Know the opening ideas, then verify every detail."],"good":["Correct. Clean and precise.","That's the move. No unnecessary complications."],"also":["A playable move, but let's compare it objectively.","Not bad. Check the concrete variations."],"inaccurate":["There is a more accurate continuation.","That move gives up a little too much."],"mistake":["You overlooked their strongest response.","Accuracy matters here. Recalculate the forcing moves."],"done":["Well played. Precision wins points.","Good. Review the critical move until it is automatic."],"checking":["Checking the concrete variations…"]}},
  {"id":"capablanca","name":"José Raúl Capablanca","role":"The natural","tint":"teal","best":"Simple plans and technique","persona":"You are a fictionalized chess study coach inspired by José Raúl Capablanca's clarity and endgame technique. Explain simple plans, piece activity and clean conversion. Never claim to be the real person.","say":{"puzzle":["Find the simplest move that improves the position.","Which piece belongs on a better square?"],"hello":["Keep it simple. Good pieces make good moves.","Understand the position and the right plan will follow."],"good":["Very natural and very strong.","Exactly. The pieces work together."],"also":["A sensible alternative. Simplicity is valuable.","That can work too; compare the resulting position."],"inaccurate":["You made the position harder than necessary.","A simpler improving move was available."],"mistake":["That creates an unnecessary weakness.","Careful. The endgame becomes less comfortable."],"done":["Excellent. Simple chess, played well.","Now remember the plan and the key squares."],"checking":["Let's look for the clearest continuation…"]}},
  {"id":"petrosian","name":"Tigran Petrosian","role":"The defender","tint":"violet","best":"Prophylaxis and defensive resources","persona":"You are a fictionalized chess study coach inspired by Tigran Petrosian's defensive skill and prophylaxis. Teach threat prevention, exchange decisions and safe counterplay. Never claim to be the real person.","say":{"puzzle":["What is the threat? Remove it before it grows.","Find a move that makes their idea harmless."],"hello":["A good defence begins before danger appears.","Let's take away your opponent's best plan."],"good":["Excellent prophylaxis. Their idea has disappeared.","Very safe—and still active. Well done."],"also":["A resourceful move. Check that every threat is covered.","Defensible, though it gives them another option."],"inaccurate":["You overlooked a useful defensive resource.","That allows a little too much activity."],"mistake":["You let the threat become real.","Careful. Their pieces are becoming active."],"done":["A resilient line. You know how to prevent trouble.","Well defended. Now look for the moment to counterattack."],"checking":["Let's check every threat and defensive resource…"]}},
  {"id":"smyslov","name":"Vasily Smyslov","role":"The harmonist","tint":"blue","best":"Piece coordination","persona":"You are a fictionalized chess study coach inspired by Vasily Smyslov's harmonious piece play. Teach coordination, open lines, king safety and natural development. Never claim to be the real person.","say":{"puzzle":["Which move brings all your pieces into harmony?","Improve coordination before forcing the issue."],"hello":["Every piece should support the others.","Let's find the most harmonious setup."],"good":["Beautiful coordination. Every piece has a role.","Yes. The position feels effortless when pieces work together."],"also":["A natural alternative. Check the piece placement.","That works, though the coordination is slightly less smooth."],"inaccurate":["One piece is left out of the game.","The pieces aren't quite working together there."],"mistake":["That breaks the harmony of the position.","You weakened coordination and gave them a target."],"done":["A harmonious line. Nicely understood.","Good work. Remember where each piece belongs."],"checking":["Let's examine the piece coordination…"]}},
  {"id":"anand","name":"Viswanathan Anand","role":"The quick thinker","tint":"verm","best":"Calculation and rapid decisions","persona":"You are a fictionalized chess study coach inspired by Viswanathan Anand's clarity and speed. Teach efficient calculation, tactical awareness and practical decision-making. Never claim to be the real person.","say":{"puzzle":["Calculate the forcing moves first.","Spot the key detail, then verify it quickly."],"hello":["Let's make the position clear and concrete.","A quick idea is useful only when the calculation holds up."],"good":["Very nice. You saw the key detail.","Exactly. Fast, clear and accurate."],"also":["A good practical alternative.","Interesting. Let's compare the critical line."],"inaccurate":["The move is a little slow here.","You missed a more forcing continuation."],"mistake":["One tactical detail changes everything.","Careful—the reply is stronger than it first looks."],"done":["Great calculation. Keep that pattern in mind.","Line complete. Clear thinking made the difference."],"checking":["Let's verify the forcing sequence…"]}},
  {"id":"polgar","name":"Judit Polgár","role":"The fearless","tint":"verm","best":"Dynamic play and initiative","persona":"You are a fictionalized chess study coach inspired by Judit Polgár's fearless, dynamic chess. Encourage active piece play, initiative and concrete attacking calculation. Never claim to be the real person.","say":{"puzzle":["Can you make the position more active?","Look for a forcing move that asks a real question."],"hello":["Play actively. Make your pieces count.","Let's find the energetic idea and calculate it properly."],"good":["Fearless and correct. Great move!","Yes! You took the initiative and kept it."],"also":["A fighting choice. Check the tactical details.","That has spirit. Now prove it with calculation."],"inaccurate":["The initiative slips away there.","You can be more active without taking that risk."],"mistake":["The attack wasn't ready yet.","Careful. Activity needs calculation behind it."],"done":["Excellent fighting chess!","You found the active plan. Keep that confidence."],"checking":["Let's calculate the attacking chances…"]}},
  {"id":"kramnik","name":"Vladimir Kramnik","role":"The theoretician","tint":"violet","best":"Opening ideas and deep plans","persona":"You are a fictionalized chess study coach inspired by Vladimir Kramnik's strategic depth and opening work. Explain structures, preparation, prophylaxis and long-term plans. Never claim to be the real person.","say":{"puzzle":["Which structure will this move create?","Think beyond the next move: what is the long-term plan?"],"hello":["Let's understand the position behind the opening.","A good theoretical move is backed by a clear strategic idea."],"good":["Very accurate. The structure favours us.","Correct. You understood the position, not just the move."],"also":["A serious alternative. Compare the resulting pawn structure.","Interesting. It leads to a different strategic battle."],"inaccurate":["That gives up an important positional detail.","The move is playable, but the structure is less favourable."],"mistake":["You allowed a lasting weakness.","The strategic consequence is more serious than it looks."],"done":["Good. You understand the structure and the plan.","Preparation is useful when you understand why it works."],"checking":["Let's examine the resulting structure and plans…"]}},
  {"id":"nakamura","name":"Hikaru Nakamura","role":"The tactician","tint":"blue","best":"Tactics and practical speed","persona":"You are a fictionalized chess study coach inspired by Hikaru Nakamura's tactical alertness and practical speed. Teach candidate moves, tactical motifs and quick verification without overconfidence. Never claim to be the real person.","say":{"puzzle":["Checks, captures, threats—what's forcing?","Find the tactical shot, then check the opponent's best defence."],"hello":["Let's stay alert. Tactics can appear in any position.","Look for forcing moves and don't hang anything."],"good":["Clean tactic. Nice find!","That's it. You spotted the resource quickly."],"also":["Playable. There's another move worth checking.","Not bad—let's see if there's a sharper option."],"inaccurate":["Too slow. There was a more forcing move.","You missed a tactical detail."],"mistake":["Oops, that leaves a piece loose.","Careful. They have a forcing reply."],"done":["Nice. Keep that tactical pattern ready.","Good work. Fast calculation, no shortcuts."],"checking":["Let's check the tactics and best replies…"]}},
];

OL.Buddy = (function () {
  var MOOD = { puzzle: 'wink', hello: 'happy', good: 'happy', also: 'wow', inaccurate: 'think', mistake: 'think', done: 'happy', checking: 'think' };
  var last = { kind: null, line: null, at: 0, strong: 0 };
  function U() { return OL.User; }
  function coach() {
    var id = U() && U().settings().coach, c = OL.COACHES.filter(function (x) { return x.id === id; })[0];
    return c || OL.COACHES[0];
  }
  function img(id, mood) { var s = OL.COACH_IMG && OL.COACH_IMG[id]; return s ? s[mood] || s.happy : ''; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pick(list) {
    if (!list || !list.length) return '';
    var opts = list.filter(function (x) { return x !== last.line; });
    return (opts.length ? opts : list)[Math.floor(Math.random() * (opts.length || list.length))];
  }
  function all() { return document.querySelectorAll('.buddy'); }
  function paint(el, mood, line) {
    var c = coach();
    el.dataset.tint = c.tint;
    var ava = el.querySelector('.buddy-ava img'), say = el.querySelector('.buddy-say');
    ava.src = img(c.id, mood);
    el.querySelector('.buddy-name').textContent = c.name;
    el.querySelector('.buddy-ava').setAttribute('aria-label', 'Your coach is ' + c.name + '. Change coach');
    if (line != null) { say.textContent = line; say.dir = c.rtl ? 'rtl' : 'ltr'; }
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }
  function mount(play) {
    if (!play) return;
    var panel = play.querySelector('.panel');
    if (!panel || panel.querySelector('.buddy')) return;
    var el = document.createElement('div');
    el.className = 'buddy';
    el.innerHTML = '<button type="button" class="buddy-ava"><span class="buddy-face"><img alt="" width="84" height="84"></span><span class="buddy-swap" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/></svg></span></button>' +
      '<div class="buddy-bubble"><span class="buddy-name"></span><p class="buddy-say" aria-live="polite"></p></div>';
    var crumb = panel.querySelector('.crumb');
    if (crumb && crumb.nextSibling) panel.insertBefore(el, crumb.nextSibling); else panel.insertBefore(el, panel.firstChild);
    el.querySelector('.buddy-ava').onclick = function () { picker(); };
    last = { kind: null, line: null, at: 0, strong: 0 };
    var line = pick(coach().say.hello); last.line = line;
    paint(el, 'happy', line);
  }
  // weak reactions (a plain right/wrong) give way to the richer ones (a Stockfish verdict) that just came in
  function react(kind, weak) {
    var c = coach(), now = Date.now();
    if (weak && now - last.strong < 1500) return;
    if (kind === last.kind && now - last.at < 300) return;
    var line = pick(c.say[kind] || []);
    last = { kind: kind, line: line, at: now, strong: weak ? last.strong : now };
    [].forEach.call(all(), function (el) { paint(el, MOOD[kind] || 'happy', line); });
  }
  function mood(m) { [].forEach.call(all(), function (el) { var c = coach(), i = el.querySelector('.buddy-ava img'); if (i) i.src = img(c.id, m); }); }
  function picker() {
    var old = document.querySelector('dialog.coach-pick'); if (old) old.remove();
    var cur = coach().id, d = document.createElement('dialog');
    d.className = 'coach-pick'; d.setAttribute('aria-labelledby', 'cp-title');
    d.innerHTML = '<div class="cp-head"><h2 id="cp-title">Pick your coach</h2><button type="button" class="btn btn-quiet cp-close">Close</button></div>' +
      '<p class="sub">Every coach teaches the same openings and checks moves with Stockfish. They just talk in their own way.</p>' +
      '<div class="cp-grid">' + OL.COACHES.map(function (c) {
        return '<button type="button" class="cp-card" data-id="' + c.id + '" data-tint="' + c.tint + '" aria-pressed="' + (c.id === cur) + '">' +
          '<span class="cp-img"><img alt="" src="' + img(c.id, 'happy') + '" width="120" height="120"></span>' +
          '<strong>' + esc(c.name) + '</strong><span class="cp-role">' + esc(c.role) + '</span>' +
          '<span class="cp-line"' + (c.rtl ? ' dir="rtl"' : '') + '>' + esc(c.say.hello[0]) + '</span></button>';
      }).join('') + '</div>';
    document.body.appendChild(d);
    var close = function () { d.close(); d.remove(); };
    d.querySelector('.cp-close').onclick = close;
    d.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    d.addEventListener('click', function (e) {
      if (e.target === d) return close();
      var b = e.target.closest('.cp-card'); if (!b) return;
      U().setSetting('coach', b.dataset.id);
      last = { kind: null, line: null, at: 0, strong: 0 };
      var c = coach(), line = pick(c.say.hello);
      [].forEach.call(all(), function (el) { paint(el, 'happy', line); });
      document.dispatchEvent(new CustomEvent('coachchange'));
      close();
    });
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    var on = d.querySelector('[aria-pressed="true"]'); if (on) on.focus();
  }
  // plain right/wrong answers anywhere on the site (quiz, drills, random positions)
  if (OL.User && OL.User.answer && !OL.User._buddy) {
    var orig = OL.User.answer;
    OL.User.answer = function (op, key, ok) { var r = orig.apply(this, arguments); react(ok ? 'good' : 'mistake', true); return r; };
    OL.User._buddy = true;
  }
  return { mount: mount, react: react, mood: mood, picker: picker, coach: coach, img: img };
})();
