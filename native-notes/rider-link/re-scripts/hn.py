import re,sys,pickle,os
f='C:/Users/debe3/AppData/Local/Temp/claude/s/074871569746/scratchpad/re/hn.pkl'
def fnv(s):
    h=0x811c9dc5
    for c in s.encode(): h=((h^c)*0x1000193)&0xffffffff
    return h
if os.path.exists(f): D=pickle.load(open(f,'rb'))
else:
    d=open('C:/Users/debe3/re-inputs/mcbe-win-1.26.71.1/Minecraft.Windows.exe','rb').read()
    D={}
    for m in re.finditer(rb'\[Type = ([^\]\x00]+(?:\][^\]\x00]*)*)\]\x00',d):
        n=m.group(1).decode('latin1')
        for v in (n,n.replace('struct ','').replace('class ','')):
            D[fnv(v)]=v
    pickle.dump(D,open(f,'wb'))
if __name__=='__main__':
    for a in sys.argv[1:]:
        h=int(a,16); print(hex(h),D.get(h))
