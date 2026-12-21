Unicode true
RequestExecutionLevel user
Name "Antlered Task"
Icon "cut.ico"
OutFile "${DEST}"
SetCompressor /SOLID lzma
SetCompressorDictSize 16
!ifdef PORTABLE
SilentInstall silent
Section
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\app"
  File /r "${PAYLOAD}/*"
  ExecWait '"$PLUGINSDIR\app\Antlered Task.exe"'
  SetOutPath "$TEMP"
SectionEnd
!else
InstallDir "$LOCALAPPDATA\Programs\Antlered Task"
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\AntleredTask"
Section
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "${PAYLOAD}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Antlered Task.lnk" "$INSTDIR\Antlered Task.exe" "" "$INSTDIR\Uninstall.exe" 0
  CreateShortcut "$SMPROGRAMS\Antlered Task.lnk" "$INSTDIR\Antlered Task.exe" "" "$INSTDIR\Uninstall.exe" 0
  WriteRegStr HKCU "${KEY}" "DisplayName" "Antlered Task"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "1.0 Beta 10"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\Uninstall.exe"
  Exec '"$INSTDIR\Antlered Task.exe"'
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  StrCmp "$INSTDIR" "$LOCALAPPDATA\Programs\Antlered Task" +2
  Abort
  Delete "$INSTDIR\Antlered Task.exe"
  IfFileExists "$INSTDIR\Antlered Task.exe" 0 +3
  MessageBox MB_OK "Close Antlered Task and try again."
  Abort
  Delete "$DESKTOP\Antlered Task.lnk"
  Delete "$SMPROGRAMS\Antlered Task.lnk"
  DeleteRegKey HKCU "${KEY}"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\*.dll"
  Delete "$INSTDIR\*.pak"
  Delete "$INSTDIR\*.bin"
  Delete "$INSTDIR\icudtl.dat"
  Delete "$INSTDIR\vk_swiftshader_icd.json"
  Delete "$INSTDIR\LICENSE"
  Delete "$INSTDIR\LICENSES.chromium.html"
  Delete "$INSTDIR\version"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
!endif
