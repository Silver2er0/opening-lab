/* Original vector coach avatars for the twelve chess-legend study personas. */
(function () {
  window.OL = window.OL || {};
  OL.COACH_IMG = OL.COACH_IMG || {};
  var palettes = {"magnus":["#243b55","#d7e5f4","#9fb7d0"],"tal":["#5a2440","#f4d4df","#d77c9e"],"kasparov":["#263b26","#d9e9cf","#a8c48b"],"karpov":["#34565b","#e0f0eb","#9dc7c4"],"fischer":["#4b4535","#f2ead7","#c9b98d"],"capablanca":["#6b4b32","#f5e1c9","#d7b28b"],"petrosian":["#343d68","#e0e3f7","#a6add8"],"smyslov":["#31544b","#dcece3","#a2c8b4"],"anand":["#5a3430","#f5ddd6","#d7a59b"],"polgar":["#633b56","#f5dced","#d7a8c5"],"kramnik":["#3d4564","#e0e4f4","#aeb8dc"],"nakamura":["#315078","#dbe9fa","#9dbfe8"]};
  var moods = {
    happy: '<path d="M40 57 Q50 69 60 57" fill="none" stroke="#382d2b" stroke-width="3" stroke-linecap="round"/><path d="M31 46h8M61 46h8" stroke="#382d2b" stroke-width="3" stroke-linecap="round"/>',
    think: '<path d="M42 60 Q50 56 58 60" fill="none" stroke="#382d2b" stroke-width="3" stroke-linecap="round"/><path d="M30 43l10 2M60 45l10-2" stroke="#382d2b" stroke-width="3" stroke-linecap="round"/><path d="M68 20q8-10 13 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    wow: '<ellipse cx="50" cy="60" rx="6" ry="8" fill="#382d2b"/><path d="M30 42h9M61 42h9" stroke="#382d2b" stroke-width="3" stroke-linecap="round"/>',
    wink: '<path d="M30 45q5-5 10 0M61 45h9" stroke="#382d2b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M40 59q10 12 20 0" fill="none" stroke="#382d2b" stroke-width="3" stroke-linecap="round"/>'
  };
  Object.keys(palettes).forEach(function (id, index) {
    var p = palettes[id], hair = ['#2a2523','#30201c','#1e1b19','#4b3830'][index % 4];
    OL.COACH_IMG[id] = {};
    Object.keys(moods).forEach(function (mood) {
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="50" fill="'+p[0]+'"/><circle cx="50" cy="49" r="39" fill="'+p[1]+'"/><path d="M13 100q4-31 37-31t37 31" fill="'+p[2]+'"/><path d="M24 47q-4-29 26-31 29 2 26 31-5-15-15-17-18 12-37 17" fill="'+hair+'"/><ellipse cx="50" cy="51" rx="25" ry="29" fill="#e8b99b"/><path d="M32 49h8M60 49h8" stroke="#382d2b" stroke-width="3" stroke-linecap="round"/>'+moods[mood]+'<path d="M34 83q16 10 32 0" fill="none" stroke="'+p[0]+'" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="9" r="5" fill="'+p[2]+'"/></svg>';
      OL.COACH_IMG[id][mood] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  });
})();