"""V3.5.0 exact PR gate / temporary test derivation; no deployment.
Derived from CI 47151731463 / workflow 70b8f2701818b5905495f5f9f8b3ba14150fab0a.
Use only in an ephemeral Actions checkout. Frozen tests are not changed.
"""
import os, sys
os.environ.update(BASE='a31f39afaf5fa1a7fa9707d5bf734aa27cd898e5', CANDIDATE='78b8cd1a15bf77f335f524aa4d2483a316c59333', DATE_FIX='9ccff7ee57088c238e7ebcc8abd11c24d9fe816c')
if len(sys.argv)!=2 or sys.argv[1] not in ('verify','date','adr008','adr024'):
    raise SystemExit('expected verify/date/adr008/adr024')
if sys.flags.optimize:
    raise SystemExit('assertions must remain enabled')
if sys.argv[1]=='verify':
    import os, pathlib, subprocess, hashlib, re, json
    base, candidate = os.environ['BASE'], os.environ['CANDIDATE']
    git=lambda *args:subprocess.check_output(['git',*args])
    sha=lambda b:hashlib.sha256(b).hexdigest()
    main='9fbe2a2f51086868a487c9c2c51f43db53cfbd63'
    event=json.loads(pathlib.Path(os.environ['GITHUB_EVENT_PATH']).read_bytes())
    pr=event['pull_request']
    head=pr['head']['sha']
    actual=git('rev-parse','HEAD').decode().strip()
    assert os.environ['GITHUB_EVENT_NAME']=='pull_request'
    assert pr['base']['ref']=='main' and pr['base']['sha']==main
    assert pr['head']['ref']=='release/v3.5.0-merge-prep' and pr['head']['repo']['full_name']==os.environ['GITHUB_REPOSITORY']
    assert re.fullmatch('[0-9a-f]{40}',head)
    assert git('merge-base',main,head).decode().strip()==main
    assert git('merge-base',candidate,head).decode().strip()==candidate
    assert git('rev-parse',candidate+'^{tree}').decode().strip()=='ad886977648e1971398ba8f65859d15fca9dc8d6'
    assert git('rev-list','--parents','-n','1',actual).decode().split()==[actual,main,head]
    assert git('rev-parse',actual+'^{tree}')==git('rev-parse',head+'^{tree}')
    approved=set([".github/workflows/adr024.yml",".github/workflows/qa.yml","data-safety.js","engram-xv-apple-touch-icon-180.png","engram-xv-icon-192.png","engram-xv-icon-512.png","engram-xv-icon-maskable-512.png","index.html","manifest.webmanifest","scripts/prepare-qa-packages.cjs","sw.js","tests/adr008-browser.cjs","tests/adr008-node.cjs","tests/adr012-browser.cjs","tests/adr016-browser.cjs","tests/adr020-browser.cjs","tests/adr024-browser.cjs","tests/browser-v340.test.cjs","tests/catalog.test.cjs","tests/pwa.test.cjs","tests/safety.test.cjs","workstreams/integration/ADR016_IMPLEMENTATION.md","workstreams/integration/ADR016_QA_FIX_TASK.md","workstreams/integration/ADR020_IMPLEMENTATION.md","workstreams/integration/ADR020_IOS_DIAGNOSTICS_TASK.md","workstreams/integration/ADR024_IMPLEMENTATION.md","workstreams/integration/FINAL_VALIDATION.md","workstreams/integration/FOLLOWUP_20261202.md","workstreams/integration/REPORT.md","workstreams/integration/V350_TASK.md","workstreams/integration/engram-xv-icon-1024.png"])
    delta=set([".github/workflows/qa.yml","scripts/v350-release-gate.py"])
    changed=lambda a,b:set(git('diff','--name-only',a,b).decode().splitlines())
    assert changed(main,candidate)==approved
    assert changed(candidate,head)==delta and changed(candidate,actual)==delta
    assert changed(main,actual)==approved|delta
    assert git('diff','--name-status',candidate,actual).decode().splitlines()==['M\t.github/workflows/qa.yml','A\tscripts/v350-release-gate.py']
    print('APPROVED BASE',main,'FROZEN RC',candidate,'PR HEAD',head,'MERGE SHA',actual,'MERGE TREE',git('rev-parse',actual+'^{tree}').decode().strip())
    assert set(git('diff','--name-only',base,candidate).decode().splitlines())=={'index.html','data-safety.js','sw.js'}
    expected={
    'index.html':'3ee2e1f5af426b4c3691a8b5018be3e27ef1479ef9867c915e5922d8bf9fd02c',
    'data-safety.js':'04dcbc612ffcea8ae9efbff02eb73db8c71563f08d8794647eb11beaf77135e6',
    'sw.js':'50ffc4a6df93c6899e562fcae415d89b2c2da875bfa6f9123b81088fe7a39b63',
    'manifest.webmanifest':'b498992fbb0c19bc2dc5d459b517ec1b75f26d1a9e92a2a9b6fafb3de49f489b',
    'icon.svg':'5f5d6b4aa59233241189504b575d0c6519e46e952231f7dc18f6e14bece572f8',
    'engram-xv-icon-512.png':'df0f8b837d2eb8f0b88311d6364b853edbce807c0a7934327a9f8a6b56753c4a',
    'engram-xv-icon-192.png':'790165f5a62367e3a2c3b6f45eece5b498c9da3b29b82037ba13e29b0234ea97',
    'engram-xv-apple-touch-icon-180.png':'f5732a53b29595817799d56443c73dc048e5c296159a0bc05b0f6664401999e1',
    'engram-xv-icon-maskable-512.png':'95d8f1a027e86f8a93c98d7607ae922fa693f2dfb961868594c61257be6f0e33'}
    for f,h in expected.items():
        b=pathlib.Path(f).read_bytes()
        assert b==git('show',candidate+':'+f) and sha(b)==h,f
        if f not in ('index.html','data-safety.js','sw.js'): assert b==git('show',base+':'+f),f
        print('RC ASSET',f,h)
    assert pathlib.Path('data-safety.js').read_bytes()==git('show',base+':data-safety.js').replace(b'v3.5.0-ui-4',b'v3.5.0')
    expected_html=git('show',base+':index.html').replace(b'v3.5.0-ui-4',b'v3.5.0')
    pattern=rb'/^v\d+\.\d+\.\d+(?:-[a-z0-9]+)+$/'
    assert expected_html.count(pattern)==1
    expected_html=expected_html.replace(pattern,rb'/^v\d+\.\d+\.\d+(?:-[a-z0-9]+)*$/')
    approved=git('show',os.environ['DATE_FIX']+':index.html')
    anchor=b"function noExam(){chooseDate('')}"
    start=approved.index(b'// Native pickers signal a completed selection with change.')
    finish=approved.index(anchor,start)
    block=approved[start:finish]
    oldattr=b'onchange="chooseDate(this.value)"'
    newattr=b'onkeydown="examDateKey(event)" onblur="finishExamDate(this)" onchange="examDateChanged(this)"'
    assert approved.count(newattr)==2 and expected_html.count(anchor)==1 and expected_html.count(oldattr)==2
    expected_html=expected_html.replace(anchor,block+anchor).replace(oldattr,newattr)
    assert pathlib.Path('index.html').read_bytes()==expected_html
    print('PASS exact PR #5 date-only selection and suffix-free diagnostic identity; no other HTML changes')
    pat=rb'^const ASSET_HASHES=(\{[^\n]+\});$'
    sw=pathlib.Path('sw.js').read_bytes()
    pins=json.loads(re.search(pat,sw,re.M)[1])
    assert pins=={k:v for k,v in expected.items() if k!='sw.js'}
    old=git('show',base+':sw.js').replace(b'v3.5.0-ui-4',b'v3.5.0')
    assert sw==re.sub(pat,lambda m:b'const ASSET_HASHES='+json.dumps(pins,separators=(',',':')).encode()+b';',old,flags=re.M)
    assert b"RELEASE='v3.5.0'" in sw
    print('PASS exact runtime 9/9, pins 8/8, authorized bounded changes only')
    for f in expected:
        assert git('rev-parse',actual+':'+f)==git('rev-parse',candidate+':'+f)
    import tempfile
    with tempfile.TemporaryDirectory() as temp:
        oldfile=pathlib.Path(temp)/'baseline.cjs'
        oldfile.write_bytes(git('show',main+':data-safety.js'))
        check="const a=require('./data-safety.js'),b=require(process.argv[1]);if(a.APP!=='3.5.0'||a.RELEASE!=='v3.5.0'||a.VERSION!==2||a.DATASET!=='legacy24-v1'||JSON.stringify(a.IDS)!==JSON.stringify(b.IDS)||a.IDS.length!==24)process.exit(1);console.log('PASS exact ordered 24 IDs and schema2/legacy24-v1')"
        subprocess.check_call(['node','-e',check,str(oldfile)])
if sys.argv[1]=='date':
    import os, subprocess, pathlib
    p=pathlib.Path('tests/adr008-browser.cjs')
    original=p.read_text()
    prefix=original.split('\nfor(const [name,engine] of Object.entries({chromium,webkit})){',1)[0]
    source=subprocess.check_output(['git','show',os.environ['DATE_FIX']+':tests/adr008-browser.cjs']).decode()
    anchor="\nfor(const [name,engine] of Object.entries({chromium,webkit})){\n test(name+' BUG-UI-004"
    assert source.count(anchor)==1
    target=source[source.index(anchor):]
    target=target.replace("await p.keyboard.press('ArrowUp');","await p.keyboard.press('ArrowUp');await ready(p);console.log('DATE_PROBE arrow before confirm',name,await storedDate(),await field.inputValue(),JSON.parse(await raw(p,A.KEY)).revision);assert.equal(await raw(p,A.KEY),original,'keyboard edit committed before confirmation');")
    target=target.replace("await field.fill('2027-04-01');\n     assert.equal","await field.fill('2027-04-01');await ready(p);console.log('DATE_PROBE selection before confirm',name,await storedDate(),JSON.parse(await raw(p,A.KEY)).revision);\n     assert.equal")
    confirm="await field.press('Enter');await ready(p);assert.equal(await storedDate(),'2028-03-01');"
    assert target.count(confirm)==1
    target=target.replace(confirm,confirm+"""
      const afterConfirm=await raw(p,A.KEY),a=JSON.parse(afterConfirm),o=JSON.parse(original);
      assert.equal(a.revision,o.revision+1,'one revision for confirmed date');
      assert.equal(await raw(p,A.PREV),original,'previous snapshot retained');
      assert.equal(await raw(p,A.LEGACY),legacy,'legacy retained');
      const withoutDate=d=>{const x=JSON.parse(JSON.stringify(d));for(const k of ['exam','examPeriod','examUnset'])delete x.settings[k];return x};
      assert.deepEqual(withoutDate(a.data),withoutDate(o.data),'unrelated data unchanged');
    """)
    clear="await settings();await field.fill('');"
    assert target.count(clear)==1
    target=target.replace(clear,"await settings();const beforeClear=await raw(p,A.KEY);await field.fill('');")
    endclear="await ready(p);assert.equal(await storedDate(),'');"
    assert target.count(endclear)==2
    target=target.replace(endclear,endclear+"""
      const cleared=JSON.parse(await raw(p,A.KEY));assert.equal(cleared.revision,JSON.parse(beforeClear).revision+1,'one revision for clear');
      assert.equal(await raw(p,A.PREV),beforeClear);assert.equal(await raw(p,A.LEGACY),legacy);
      assert.deepEqual(withoutDate(cleared.data),withoutDate(JSON.parse(beforeClear).data));
    """,1)
    intro=target.replace('BUG-UI-004 edit','BUG-UI-004 onboarding edit').replace("const settings=()=>p.getByRole('button',{name:'설정',exact:true}).click();","const settings=async()=>{await p.getByRole('button',{name:'설정',exact:true}).click();await p.getByRole('button',{name:'오프닝 다시 보기',exact:true}).click();await p.getByRole('button',{name:'시작하기',exact:true}).click();await ready(p)};").replace("p.locator('.settingsExamInput')","p.getByLabel('시험일 직접 선택',{exact:true})")
    assert target!=intro
    pathlib.Path('tests/release-date-target.cjs').write_text(prefix+'\n'+target+'\n'+intro)
if sys.argv[1]=='adr008':
    from pathlib import Path
    s=Path('tests/adr008-browser.cjs').read_text()
    old="await p.locator('.settingsExamInput').fill('2027-04-01');await ready(p);assert.equal(A.state(await raw(p,A.KEY)).data.settings.exam,'2027-04-01');"
    new="""const examField=p.locator('.settingsExamInput');
      await examField.fill('2027-04-01');
      if(await examField.evaluate(field=>field===document.activeElement))await p.keyboard.press('Enter');
      await p.waitForFunction(key=>VocabSafety.state(localStorage.getItem(key)).data.settings.exam==='2027-04-01',A.KEY);
      await ready(p);assert.equal(A.state(await raw(p,A.KEY)).data.settings.exam,'2027-04-01');"""
    assert s.count(old)==1
    Path('tests/release-adr008-browser.cjs').write_text(s.replace(old,new))
if sys.argv[1]=='adr024':
    import os,subprocess,json
    from pathlib import Path
    s=Path('tests/adr024-browser.cjs').read_text()
    assert s.count("newRelease='v3.5.0-ui-4'")==1
    s=s.replace("newRelease='v3.5.0-ui-4'","newRelease='v3.5.0'").replace('frozen ui-3 vs ui-4 layout','frozen ui-3 vs final release layout')
    approved=subprocess.check_output(['git','show',os.environ['DATE_FIX']+':index.html']).decode()
    anchor="function noExam(){chooseDate('')}"
    start=approved.index('// Native pickers signal a completed selection with change.')
    block=approved[start:approved.index(anchor,start)]
    oldattr='onchange="chooseDate(this.value)"'
    newattr='onkeydown="examDateKey(event)" onblur="finishExamDate(this)" onchange="examDateChanged(this)"'
    old="assert.equal(candidate['index.html'].toString(),oldHTML.replace(tag,'').replaceAll(oldRelease,newRelease));"
    assert s.count(old)==1
    terms=[(r'/^v\d+\.\d+\.\d+(?:-[a-z0-9]+)+$/',r'/^v\d+\.\d+\.\d+(?:-[a-z0-9]+)*$/'),(anchor,block+anchor),(oldattr,newattr)]
    expr="oldHTML.replace(tag,'').replaceAll(oldRelease,newRelease)"
    for i,(a,b) in enumerate(terms):
        expr+=('.replaceAll(' if i==2 else '.replace(')+json.dumps(a)+','+json.dumps(b)+')'
    s=s.replace(old,"assert.equal(candidate['index.html'].toString(),"+expr+");")
    Path('tests/release-adr024-browser.cjs').write_text(s)
