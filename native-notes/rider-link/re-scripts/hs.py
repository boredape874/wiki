import sys,re,struct
from dx import p
def fnv(s):
    h=0x811c9dc5
    for c in s.encode(): h=((h^c)*0x1000193)&0xffffffff
    return h
name,va,vs,raw,rs=[s for s in p.sections if s[0]=='.text'][0]
text=p.data[raw:raw+rs]
for n in sys.argv[1:]:
    for suf in ('',']'):
        h=fnv(n+suf); b=struct.pack('<I',h); fs={}
        for m in re.finditer(re.escape(b),text):
            a=p.image_base+va+m.start(); f=p.func_of_rva(a-p.image_base)
            fs.setdefault(hex(p.image_base+f[0]) if f else '-',[]).append(hex(a))
        print(n+suf,hex(h),len(fs)); 
        for k,v in list(fs.items())[:60]: print('   ',k,v[:4])
