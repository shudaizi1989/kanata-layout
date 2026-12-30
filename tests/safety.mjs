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
    add('queued-nav', `+tab 350ms +${key} +h 410ms ~h -h -${key} -tab`, result+' Left Left');
    add('queued-fn', `+tab 350ms +${key} 4 -${key} -tab`, result+' F4');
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
  // Three keys down before any release. D/F/S + direction stays intentional.
  const arrows = {h:'Left',j:'Down',k:'Up',l:'Right',u:'PgUp',i:'Home',o:'End',p:'PgDown'};
  const typed = key => plain[key] ?? (key === 'spc' ? 'Space' : key.toUpperCase());
  const deferred = [...'dfsnm,.', ...Object.keys(edits)];
  for (const a of deferred) {
    for (const b of [...Object.keys(arrows),'spc',...'abegqrtwy',...deferred]) {
      if (a === b) continue;
      const shortcut = 'dfs'.includes(a) && arrows[b];
      const expected = shortcut ? (a==='f'?'LCtrl+':'LShift+')+arrows[b]
        : 'Tab '+typed(a)+' '+typed(b);
      add('triple', `+tab +${a} +${b} -tab -${a} -${b}`, expected);
    }
  }
  const row = Object.fromEntries([...'1234567890-='].map(k=>[k,k==='-'?'Minus':k==='='?'Equal':'Kb'+k]));
  const targets = {...row,...Object.fromEntries([...Object.keys(arrows),'spc'].map(k=>[k,typed(k)]))};
  for (const key of Object.keys(edits)) {
    for (const [last,name] of Object.entries(targets)) {
      for (const order of [[key,last,'tab'],[last,key,'tab'],['tab',last,key],[key,'tab',last],[last,'tab',key],['tab',key,last]]) {
        if (!(last in row) && order[0]==='tab' && order[1]===key) continue; // covered by triple
        add('interrupted', `+tab +${key} +${last} -${order.join(' -')}`, 'Tab '+typed(key)+' '+name);
      }
    }
    for (const mod of modifiers) {
      add('edit-before-mod', `+tab +${key} +${mod} -${key} -${mod} -tab a`, 'Tab '+typed(key)+' A');
    }
  }
  for (const ms of [1,3,5,7,10,20,50,100]) {
    add('rapid-unlock', `d:tab t:30 d:v t:30 u:v t:1 u:tab t:${ms} d:tab t:2 d:spc t:30 u:spc t:10 u:tab t:500`,
      'LCtrl+V End Enter','plus',true);
    add('rapid-move', `d:tab t:30 d:v t:30 u:v t:${ms} d:h t:1 u:h t:1 d:spc t:20 u:spc t:10 u:tab t:500`,
      'LCtrl+V Left','plus',true);
  }
  for (const ms of [1,5,10,20,30,50,80,100,150,200,239,240,241,250,299,300,301,350,500,1000]) {
    add('roll-time', `d:tab t:60 d:v t:${ms} d:spc t:15 u:tab t:25 u:v t:25 u:spc t:500`,
      ms<=240?'Tab V Space':'LCtrl+V','plus',true);
    add('paste-time', `d:tab t:60 d:v t:45 u:v t:${ms} d:spc t:20 u:spc t:30 u:tab t:500`,
      'LCtrl+V','plus',true);
  }
  // While D/F/S are queued, both the Tab and the original keys must survive any release order.
  const sensitive = {...row,spc:'Space',...Object.fromEntries(Object.keys(edits).map(k=>[k,typed(k)]))};
  const actions = {...edits,spc:'End Enter',...Object.fromEntries([...'1234567890-='].map((k,i)=>[k,'F'+(i+1)]))};
  for (const a of 'dfs') {
    for (const [b,name] of Object.entries(sensitive)) {
      for (const order of [[a,b,'tab'],[b,a,'tab'],['tab',b,a],[a,'tab',b],[b,'tab',a],['tab',a,b]]) {
        if (!(b in row) && order[0]==='tab' && order[1]===a) continue; // already covered by triple
        add('prefix', `+tab +${a} +${b} -${order.join(' -')}`, 'Tab '+typed(a)+' '+name);
      }
      // The modifier was already consumed. Check both the blocked action and its recovery.
      for (const gap of [1,2,5,10,25,60,120,180]) {
        add('prepare-gap', `d:tab t:40 d:${a} t:40 u:${a} t:${gap} d:${b} t:25 u:${b} t:30 u:tab t:500`,
          'none','plus',true);
      }
      add('ready', `+tab ${a} h ${b} -tab`, (a==='s'?'LShift+':'')+'Left '+actions[b]);
    }
  }
  const moves = {...arrows,n:'LCtrl+Left',m:'LCtrl+Right',',':'LCtrl+LShift+Left','.':'LCtrl+LShift+Right'};
  for (const [k,out] of Object.entries(edits)) {
    for (const [move,dir] of Object.entries(moves)) {
      add('newline', `+tab ${k} spc ${move} spc -tab`, out+' '+dir+(k==='v'?'':' End Enter'));
    }
    for (const ms of [1,2,5,10,25,60,120,180,300,500]) {
      const start = `d:tab t:40 d:${k} t:40 u:${k} t:${ms} `;
      const space = 'd:spc t:25 u:spc t:10 u:tab t:500';
      add('edit-gap',start+space,out,'plus',true);
      add('edit-move',start+'d:j t:1 u:j t:1 '+space,out+' Down'+(k==='v'?'':' End Enter'),'plus',true);
      add('edit-reset',start+'u:tab t:1 d:tab t:2 '+space,out+' End Enter','plus',true);
    }
  }
  return cases;
}
