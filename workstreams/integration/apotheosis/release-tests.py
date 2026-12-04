from pathlib import Path
import subprocess, sys
from hashlib import sha256
for mode in ('date','adr008','adr024'):
    subprocess.run([sys.executable,'scripts/v350-release-gate.py',mode], check=True)
p=Path('tests/release-adr024-browser.cjs')
s=p.read_text()
start=s.index(" assert.equal(candidate['index.html'].toString(),")
end=s.index('\n',start)
base=subprocess.check_output(['git','show','31153245cba0f67b375e33cdf0c44085ac57bc27:index.html'])
assert sha256(base).hexdigest()=='3ee2e1f5af426b4c3691a8b5018be3e27ef1479ef9867c915e5922d8bf9fd02c'
historical=s[start:end].replace("candidate['index.html'].toString()", "execFileSync('git',['show','31153245:index.html'],{encoding:'utf8'})").replace('replaceAll(oldRelease,newRelease)',"replaceAll(oldRelease,'v3.5.0')")
s=s[:start]+historical+"\n assert.equal(digest(candidate['index.html']),'32921d955555845e5320c2b4e800ed5fb69b3ee31f7cbff6ec649795153801f2');"+s[end:]
p.write_text(s.replace("newRelease='v3.5.0'","newRelease='v3.5.1-rc.1'"))
