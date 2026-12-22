import sys,subprocess
bat=r'C:\Users\debe3\AppData\Local\Temp\claude\s\074871569746\scratchpad\re\decomp2.bat'
cmd='cmd.exe /c ""%s" %s"'%(bat,' '.join('"%s"'%a for a in sys.argv[1:]))
print(subprocess.run(cmd,shell=False).returncode)
