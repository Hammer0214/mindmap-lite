; MindMap Lite NSIS hooks
; Current-user install: no admin rights, writes only to HKCU.
; Registers "Open with MindMap Lite" for .xmind / .mm, with an optional
; finish-page checkbox to also make MindMap Lite the default handler.

!define MML_VERSION "0.3.2"
!define MML_APP_KEY "MindMapLite"
!define MML_CAPABILITIES_KEY "Software\MindMapLite\Capabilities"
!define MML_XMIND_PROGID "MindMapLite.XMind"
!define MML_MM_PROGID "MindMapLite.FreeMind"

Var MML_DefaultAssocCheckbox
Var MML_InstallParams
Var MML_OptionValue
Var MML_RegValue

; Writes per-user default associations. Windows 10/11 may still protect
; UserChoice; deleting our UserChoice key lets the ProgID default take effect
; when the OS permits it. The app is also registered in Default Programs so
; the user can finish the change in Settings if the OS blocks the write.
Function MML_SetDefaultAssociations
  WriteRegStr HKCU "Software\Classes\.xmind" "" "${MML_XMIND_PROGID}"
  WriteRegStr HKCU "Software\Classes\.mm" "" "${MML_MM_PROGID}"
  ClearErrors
  DeleteRegKey HKCU "Software\Classes\.xmind\UserChoice"
  ClearErrors
  DeleteRegKey HKCU "Software\Classes\.mm\UserChoice"
  ClearErrors
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
FunctionEnd

Function MML_FinishShow
  ${If} ${Silent}
    Return
  ${EndIf}
  ${NSD_CreateCheckbox} 120u 150u 100% 12u "Set MindMap Lite as default for .xmind and .mm"
  Pop $MML_DefaultAssocCheckbox
  ${NSD_SetState} $MML_DefaultAssocCheckbox 0
FunctionEnd

Function MML_FinishLeave
  ${If} ${Silent}
    Return
  ${EndIf}
  ${NSD_GetState} $MML_DefaultAssocCheckbox $MML_RegValue
  ${If} $MML_RegValue == 1
    Call MML_SetDefaultAssociations
  ${EndIf}
FunctionEnd

!macro NSIS_HOOK_PREFINISHPAGE
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW MML_FinishShow
  !define MUI_PAGE_CUSTOMFUNCTION_LEAVE MML_FinishLeave
!macroend

!macro MML_REGISTER_ASSOC ext progid label
  WriteRegStr HKCU "Software\Classes\.${ext}\OpenWithProgids" "${progid}" ""
  WriteRegStr HKCU "Software\Classes\${progid}" "" "${label}"
  WriteRegStr HKCU "Software\Classes\${progid}\DefaultIcon" "" '"$INSTDIR\${MAINBINARYNAME}.exe",0'
  WriteRegStr HKCU "Software\Classes\${progid}\shell\open" "" "Open with MindMap Lite"
  WriteRegStr HKCU "Software\Classes\${progid}\shell\open\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" "%1"'
!macroend

!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr HKCU "Software\MindMapLite" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\MindMapLite" "Version" "${MML_VERSION}"
  WriteRegStr HKCU "Software\MindMapLite" "Publisher" "Liham"
  WriteRegStr HKCU "Software\MindMapLite" "InstallMode" "currentUser"

  ; Register as a Default Programs application. This does not change the
  ; current default by itself; it only makes the checkbox/Settings work.
  WriteRegStr HKCU "${MML_CAPABILITIES_KEY}" "ApplicationName" "MindMap Lite"
  WriteRegStr HKCU "${MML_CAPABILITIES_KEY}" "ApplicationDescription" "A minimal local mind map editor"
  WriteRegStr HKCU "${MML_CAPABILITIES_KEY}\FileAssociations" ".xmind" "${MML_XMIND_PROGID}"
  WriteRegStr HKCU "${MML_CAPABILITIES_KEY}\FileAssociations" ".mm" "${MML_MM_PROGID}"
  WriteRegStr HKCU "Software\RegisteredApplications" "${MML_APP_KEY}" "${MML_CAPABILITIES_KEY}"

  !insertmacro MML_REGISTER_ASSOC "xmind" "${MML_XMIND_PROGID}" "XMind Mind Map"
  !insertmacro MML_REGISTER_ASSOC "mm" "${MML_MM_PROGID}" "FreeMind / Freeplane Mind Map"

  ; Silent/unattended opt-in for testing and scripted installs:
  ;   setup.exe /S /DEFAULTASSOC
  ${GetParameters} $MML_InstallParams
  ${GetOptions} $MML_InstallParams "/DEFAULTASSOC" $MML_OptionValue
  IfErrors mml_skip_defaultassoc
  Call MML_SetDefaultAssociations
mml_skip_defaultassoc:

  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
  DetailPrint "MindMap Lite registry entries and OpenWith associations written."
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  DeleteRegValue HKCU "Software\RegisteredApplications" "${MML_APP_KEY}"
  DeleteRegKey HKCU "${MML_CAPABILITIES_KEY}"

  ReadRegStr $MML_RegValue HKCU "Software\Classes\.xmind" ""
  ${If} $MML_RegValue == "${MML_XMIND_PROGID}"
    DeleteRegValue HKCU "Software\Classes\.xmind" ""
  ${EndIf}
  ReadRegStr $MML_RegValue HKCU "Software\Classes\.xmind\UserChoice" "ProgId"
  ${If} $MML_RegValue == "${MML_XMIND_PROGID}"
    ClearErrors
    DeleteRegKey HKCU "Software\Classes\.xmind\UserChoice"
    ClearErrors
  ${EndIf}

  ReadRegStr $MML_RegValue HKCU "Software\Classes\.mm" ""
  ${If} $MML_RegValue == "${MML_MM_PROGID}"
    DeleteRegValue HKCU "Software\Classes\.mm" ""
  ${EndIf}
  ReadRegStr $MML_RegValue HKCU "Software\Classes\.mm\UserChoice" "ProgId"
  ${If} $MML_RegValue == "${MML_MM_PROGID}"
    ClearErrors
    DeleteRegKey HKCU "Software\Classes\.mm\UserChoice"
    ClearErrors
  ${EndIf}

  DeleteRegKey HKCU "Software\MindMapLite"

  DeleteRegValue HKCU "Software\Classes\.xmind\OpenWithProgids" "${MML_XMIND_PROGID}"
  DeleteRegKey HKCU "Software\Classes\${MML_XMIND_PROGID}"

  DeleteRegValue HKCU "Software\Classes\.mm\OpenWithProgids" "${MML_MM_PROGID}"
  DeleteRegKey HKCU "Software\Classes\${MML_MM_PROGID}"

  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
  DetailPrint "MindMap Lite registry entries removed."
!macroend
