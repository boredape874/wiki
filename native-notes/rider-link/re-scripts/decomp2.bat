@echo off
call "%RE_TOOLS%\env.bat"
call "%GHIDRA%\support\analyzeHeadless.bat" "%GHIDRA_PROJECTS%" mcwin71 -process Minecraft.Windows.exe -noanalysis -scriptPath "%RE_TOOLS%" -postScript DecompileTargets.java "%~dp0dec2" %* > "%~dp0decomp.out.txt" 2>&1
echo exit %ERRORLEVEL%
