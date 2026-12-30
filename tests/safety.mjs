// Generate the cross-product here rather than copying hundreds of lines into cases.txt.
// timeline() inserts 25 ms after each input. Exact boundary cases use raw timestamps.
export function safetyCases() {
  const cases = [];
  const add = (group, input, expected, profile = 'plus', raw = false) =>
    cases.push({profile, group, input, expected, raw, line: 'generated'});
  const modifiers = ['lsft','rsft','lctl','rctl','lalt','ralt','lmet','rmet','caps'];
  const edits = {z:'LCtrl+Z', x:'LCtrl+X', c:'LCtrl+C', v:'LCtrl+V', ';':'BSpace', "'":'Delete'};
  const plain = {',':'Comma', '.':'Dot', ';':'SColon', "'":'Quote'};

  for (const [i, key] of [...'1234567890-='].entries()) {
    const fn = 'F' + (i+1);
    for (const mod of modifiers) {
      add('function-mod', `+tab +${mod} ${key} -${mod} -tab a`, fn+' A', 'both');
    }
    add('function-late', `+tab +${key} +lalt ~${key} -lalt -${key} -tab a`, fn+' '+fn+' A', 'both');
  }

  for (const [key, result] of Object.entries(edits)) {
    for (const mod of modifiers) {
      if (!['lalt','lmet','rmet'].includes(mod)) {
        add('mod-before-tab', `+${mod} +tab ${key} -tab -${mod} a`, 'A');
      }
      add('blocked', `+tab +${mod} +${key} 410ms ~${key} -${key} -${mod} -tab a`, 'A');
      add('late-mod', `+tab 350ms +${key} +${mod} ~${key} -${mod} -${key} -tab a`, result+' A');
    }
    // Intentionally stop while the physical input is down: keydowns() checks all output releases.
    add('after-tab-up', `+tab +${key} 410ms -tab ~${key} -${key} a`, result+' A');
    add('early-release', `+tab +${key} 410ms`, result);
    add('one-shot', `+tab +${key} 500ms ~${key} ~${key} 1000ms ~${key} 500ms -${key} -tab`, result);
    add('retap', `+tab ${key} ${key} ${key} -tab`, [result,result,result].join(' '));
    add('queued-nav', `+tab +${key} +h 410ms ~h -h -${key} -tab`, result+' Left Left');
    add('queued-fn', `+tab +${key} 4 -${key} -tab`, result+' F4');
    add('clean-nav', `+tab h +${key} l -tab -${key} a`, 'Left '+result+' Right A');
  }
  for (const key of [...'dfsnm,.',...Object.keys(edits)]) {
    const typed = plain[key] ?? key.toUpperCase();
    add('roll', `+tab +${key} -tab -${key} a`, 'Tab '+typed+' A', 'both');
    add('separate', `tab ${key}`, 'Tab '+typed, 'both');
  }
  for (const [key,word] of Object.entries({n:'LCtrl+Left',m:'LCtrl+Right',',':'LCtrl+LShift+Left','.':'LCtrl+LShift+Right'})) {
    add('word-repeat', `+tab +${key} 410ms ~${key} -${key} -tab`, word+' '+word);
  }
  for (const ms of [10,25,50,100,150,200,250,299,300,301,350,500,1000,2000]) {
    for (const [key,out] of Object.entries({d:'none', n:'LCtrl+Left', v:'LCtrl+V', "'":'Delete'})) {
      // Tab released at exactly t=300 still resolves as a tap on the pinned simulator.
      const expected = ms<=300 ? 'Tab '+(plain[key]??key.toUpperCase()) : out;
      add('boundary', `d:tab t:5 d:${key} t:${ms-5} u:tab t:10 u:${key} t:500`, expected, 'plus', true);
    }
  }
  add('rapid-reentry','d:tab t:10 d:s t:20 d:h t:10 u:h t:2 u:tab t:1 d:tab t:2 d:l t:30 u:l t:20 u:tab t:10 u:s t:500','LShift+Left Right','plus',true);
  return cases;
}
