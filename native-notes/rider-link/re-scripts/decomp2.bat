@echo off
call "D:\project\minecraft-bedrock\bedrock-json-ui-research\native-binary\tools\env.bat"
call "%GHIDRA%\support\analyzeHeadless.bat" "C:\Users\debe3\ghidra-projects-dh" mcwin71 -process Minecraft.Windows.exe -noanalysis -scriptPath "D:\project\minecraft-bedrock\bedrock-json-ui-research\native-binary\tools" -postScript DecompileTargets.java "%~dp0dec2" %* > "%~dp0decomp.out.txt" 2>&1
echo exit %ERRORLEVEL%
