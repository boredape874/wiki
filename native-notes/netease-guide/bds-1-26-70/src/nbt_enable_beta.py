import struct, sys
# minimal little-endian NBT reader/writer (Bedrock level.dat)
class R:
    def __init__(s,b): s.b=b; s.p=0
    def u(s,fmt):
        v=struct.unpack_from("<"+fmt,s.b,s.p); s.p+=struct.calcsize("<"+fmt); return v[0]
    def str(s):
        n=s.u("H"); v=s.b[s.p:s.p+n].decode("utf8","surrogateescape"); s.p+=n; return v
    def payload(s,t):
        if t==1: return ("b",s.u("b"))
        if t==2: return ("s",s.u("h"))
        if t==3: return ("i",s.u("i"))
        if t==4: return ("l",s.u("q"))
        if t==5: return ("f",s.u("f"))
        if t==6: return ("d",s.u("d"))
        if t==7:
            n=s.u("i"); v=s.b[s.p:s.p+n]; s.p+=n; return ("ba",v)
        if t==8: return ("str",s.str())
        if t==9:
            et=s.u("B"); n=s.u("i"); return ("list",(et,[s.payload(et) for _ in range(n)]))
        if t==10:
            d={}; order=[]
            while True:
                tt=s.u("B")
                if tt==0: break
                name=s.str(); d[name]=(tt,s.payload(tt)); order.append(name)
            return ("comp",(order,d))
        if t==11:
            n=s.u("i"); return ("ia",[s.u("i") for _ in range(n)])
        if t==12:
            n=s.u("i"); return ("la",[s.u("q") for _ in range(n)])
        raise Exception("tag %d"%t)
def ws(x): b=x.encode("utf8","surrogateescape"); return struct.pack("<H",len(b))+b
def wp(t,v):
    k,val=v
    if t==1: return struct.pack("<b",val)
    if t==2: return struct.pack("<h",val)
    if t==3: return struct.pack("<i",val)
    if t==4: return struct.pack("<q",val)
    if t==5: return struct.pack("<f",val)
    if t==6: return struct.pack("<d",val)
    if t==7: return struct.pack("<i",len(val))+val
    if t==8: return ws(val)
    if t==9:
        et,items=val; return struct.pack("<Bi",et,len(items))+b"".join(wp(et,i) for i in items)
    if t==10:
        order,d=val; out=b""
        for n in order:
            tt,pv=d[n]; out+=bytes([tt])+ws(n)+wp(tt,pv)
        return out+b"\x00"
    if t==11: return struct.pack("<i",len(val))+b"".join(struct.pack("<i",x) for x in val)
    if t==12: return struct.pack("<i",len(val))+b"".join(struct.pack("<q",x) for x in val)
path=sys.argv[1]
raw=open(path,"rb").read()
ver,ln=struct.unpack_from("<ii",raw,0)
r=R(raw[8:8+ln])
t=r.u("B"); name=r.str(); root=r.payload(t)
order,d=root[1]
exp=d.get("experiments")
print("existing experiments:", None if not exp else {k:v for k,v in exp[1][1][1].items()})
if not exp:
    exp=(10,("comp",([],{}))); d["experiments"]=exp; order.append("experiments")
eo,ed=exp[1][1]
import os
for k in ["gametest","experiments_ever_used","saved_with_toggled_experiments"]+[x for x in os.environ.get("EXTRA_EXP","").split(",") if x]:
    if k not in ed: eo.append(k)
    ed[k]=(1,("b",1))
body=bytes([10])+ws(name)+wp(10,root)
open(path,"wb").write(struct.pack("<ii",ver,len(body))+body)
print("patched", path)
