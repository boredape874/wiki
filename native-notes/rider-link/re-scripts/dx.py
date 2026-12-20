import sys,os
sys.path.insert(0,'D:/project/minecraft-bedrock/bedrock-json-ui-research/native-binary/tools')
from pe import PE
import capstone,struct
P={'71':'C:/Users/debe3/re-inputs/mcbe-win-1.26.71.1/Minecraft.Windows.exe','70':'C:/Users/debe3/re-inputs/mcbe-win-1.26.70/Minecraft.Windows.exe'}
p=PE(P[os.environ.get('V','71')])
md=capstone.Cs(capstone.CS_ARCH_X86,capstone.CS_MODE_64);md.detail=True
def note(i):
    for o in i.operands:
        if o.type==3 and o.mem.base==capstone.x86.X86_REG_RIP:
            t=i.address+i.size+o.mem.disp; off=p.rva2off(t-p.image_base)
            if off is None or off+16>len(p.data): return hex(t)
            b=p.data[off:off+60]; s=b.split(b'\0')[0]
            e=''
            if len(s)>3 and all(32<=c<127 for c in s): e=repr(s.decode())
            elif i.mnemonic.startswith(('movss','mulss','addss','subss','divss','ucomiss','comiss','movd')): e='f32 %g'%struct.unpack('<f',b[:4])
            else: e='q '+b[:8][::-1].hex()
            return hex(t)+' '+e
    return ''
def dis(a,n):
    off=p.rva2off(a-p.image_base)
    for i in md.disasm(p.data[off:off+n],a): print(hex(i.address),i.mnemonic,i.op_str,'  ;',note(i))
def fend(a):
    f=p.func_of_rva(a-p.image_base); return p.image_base+f[1][1] if f else a+0x80
if __name__=='__main__':
    a=int(sys.argv[1],16); n=int(sys.argv[2],16) if len(sys.argv)>2 else fend(a)-a
    dis(a,n)
