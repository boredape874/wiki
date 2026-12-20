import sys
from dx import p
import numpy as np
name,va,vs,raw,rs=[s for s in p.sections if s[0]=='.text'][0]
seg=np.frombuffer(p.data,dtype=np.uint8,count=rs,offset=raw); base=p.image_base+va
idx=[]
e=np.concatenate([np.nonzero(seg==0xe8)[0],np.nonzero(seg==0xe9)[0]]); e=e[e<rs-5]; e.sort()
d=seg[e+1].astype(np.int64)|(seg[e+2].astype(np.int64)<<8)|(seg[e+3].astype(np.int64)<<16)|(seg[e+4].astype(np.int64)<<24)
d=np.where(d>=1<<31,d-(1<<32),d); t=base+e+5+d
q=np.frombuffer(b'',dtype=np.uint8)
for a in sys.argv[1:]:
    T=int(a,16); fs={}
    for i in np.nonzero(t==T)[0]:
        x=base+int(e[i]); f=p.func_of_rva(x-p.image_base); fs.setdefault(hex(p.image_base+f[0]) if f else '-'+hex(x),[]).append(hex(x))
    print(a,len(fs)); [print('   ',k,v[:3]) for k,v in list(fs.items())[:50]]
    import struct
    b=struct.pack('<Q',T); o=p.data.find(b); n=0
    while o>=0 and n<30:
        for s in p.sections:
            if s[3]<=o<s[3]+s[4]: print('    ptr',hex(p.image_base+s[1]+o-s[3]))
        o=p.data.find(b,o+1); n+=1
