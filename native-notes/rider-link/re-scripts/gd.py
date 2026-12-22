import sys,subprocess,os
bat=os.path.join(os.path.dirname(os.path.abspath(__file__)),'decomp2.bat')
cmd='cmd.exe /c ""%s" %s"'%(bat,' '.join('"%s"'%a for a in sys.argv[1:]))
print(subprocess.run(cmd,shell=False).returncode)
