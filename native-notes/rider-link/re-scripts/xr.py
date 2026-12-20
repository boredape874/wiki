import sys,re,struct
sys.path.insert(0,'D:/project/minecraft-bedrock/bedrock-json-ui-research/native-binary/tools')
from pe import PE
import numpy as np, pickle, os
P={'71':'C:/Users/debe3/re-inputs/mcbe-win-1.26.71.1/Minecraft.Windows.exe','70':'C:/Users/debe3/re-inputs/mcbe-win-1.26.70/Minecraft.Windows.exe'}
p=PE(P[os.environ.get('V','71')])
def off2va(o):
    for n,va,vs,raw,rs in p.sections:
        if raw<=o<raw+rs: return p.image_base+va+o-raw
name,va,vs,raw,rs=[s for s in p.sections if s[0]=='.text'][0]
seg=np.frombuffer(p.data,dtype=np.uint8,count=rs,offset=raw)
base=p.image_base+va
def xrefs(targets):
    out={t:[] for t in targets}
    CH=1<<26
    for s in range(0,rs,CH):
        a=seg[s:s+CH+3].astype(np.int64)
        d=a[:-3]|(a[1:-2]<<8)|(a[2:-1]<<16)|(a[3:]<<24)
        d=np.where(d>=1<<31,d-(1<<32),d)
        addr=base+s+np.arange(len(d))+4
        tv=addr+d
        for t in targets:
            for ex in(0,1,2,4):
                for h in np.nonzero(tv+ex==t)[0]:
                    a0=base+s+int(h)
                    f=p.func_of_rva(a0-p.image_base)
                    out[t].append((hex(a0),p.data[raw+s+int(h)-3:raw+s+int(h)].hex(),ex,hex(p.image_base+f[0]) if f else '-'))
    return out
if __name__=='__main__':
    ts=[]
    for x in sys.argv[1:]:
        if x.startswith('0x'): ts.append((x,int(x,16)))
        else:
            for m in re.finditer(re.escape(x.encode())+b'\0',p.data): ts.append((x,off2va(m.start())))
    r=xrefs([t for _,t in ts if t])
    for n,t in ts:
        if not t: continue
        print(n,hex(t)); [print('   ',*q) for q in r[t][:40]]
