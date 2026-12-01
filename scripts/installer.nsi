; INVICTUS per-user installer (no admin). Built with makensis on Linux/CI; WriteUninstaller runs at install time.
Unicode true
!include "MUI2.nsh"
!ifndef VERSION
  !define VERSION "0.1.0"
!endif
Name "INVICTUS"
OutFile "..\release\INVICTUS-${VERSION}-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\INVICTUS"
InstallDirRegKey HKCU "Software\INVICTUS" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "INVICTUS ${VERSION}"
!define MUI_ICON "..\build\icon.ico"
!define MUI_UNICON "..\build\icon.ico"
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\INVICTUS.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Turkish"
!insertmacro MUI_LANGUAGE "English"

Section "INVICTUS" SecMain
  SetOutPath "$INSTDIR"
  ; close a running copy before overwriting
  nsExec::Exec 'taskkill /IM INVICTUS.exe /F'
  File /r "..\release\win-unpacked\*"
  WriteUninstaller "$INSTDIR\Uninstall INVICTUS.exe"
  CreateDirectory "$SMPROGRAMS\INVICTUS"
  CreateShortCut "$SMPROGRAMS\INVICTUS\INVICTUS.lnk" "$INSTDIR\INVICTUS.exe" "" "$INSTDIR\INVICTUS.exe" 0
  CreateShortCut "$DESKTOP\INVICTUS.lnk" "$INSTDIR\INVICTUS.exe" "" "$INSTDIR\INVICTUS.exe" 0
  WriteRegStr HKCU "Software\INVICTUS" "InstallDir" "$INSTDIR"
  !define UK "Software\Microsoft\Windows\CurrentVersion\Uninstall\INVICTUS"
  WriteRegStr HKCU "${UK}" "DisplayName" "INVICTUS"
  WriteRegStr HKCU "${UK}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UK}" "Publisher" "KUMCAP"
  WriteRegStr HKCU "${UK}" "DisplayIcon" "$INSTDIR\INVICTUS.exe"
  WriteRegStr HKCU "${UK}" "UninstallString" '"$INSTDIR\Uninstall INVICTUS.exe"'
  WriteRegDWORD HKCU "${UK}" "NoModify" 1
  WriteRegDWORD HKCU "${UK}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM INVICTUS.exe /F'
  Delete "$DESKTOP\INVICTUS.lnk"
  RMDir /r "$SMPROGRAMS\INVICTUS"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\INVICTUS"
  DeleteRegKey HKCU "Software\INVICTUS"
  ; Personal data in %APPDATA%\INVICTUS is intentionally kept (delete it from Settings → Privacy if wanted).
SectionEnd
