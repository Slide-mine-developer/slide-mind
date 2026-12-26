# Своё окно установки вместо стандартного (build/setup-ui/SetupUI.cs).
# Если оно не запустилось, установка идёт со стандартным окном. С ключом /S окна нет, как и раньше.

!macro customInit
  ${IfNot} ${Silent}
    InitPluginsDir
    CreateDirectory "$TEMP\Slide-Mind-setup"
    Delete "$TEMP\Slide-Mind-setup\done.txt"
    SetOverwrite try
    File "/oname=$TEMP\Slide-Mind-setup\SetupUI.exe" "${BUILD_RESOURCES_DIR}\setup-ui\SetupUI.exe"
    SetOverwrite on
    System::Call 'kernel32::GetCurrentProcessId() i .R7'
    ClearErrors
    Exec '"$TEMP\Slide-Mind-setup\SetupUI.exe" ui $R7 "$PLUGINSDIR" "$INSTDIR" ${APP_64_UNPACKED_SIZE} ${VERSION}'
    ${IfNot} ${Errors}
      SetSilent silent
      ExecWait '"$TEMP\Slide-Mind-setup\SetupUI.exe" close "$INSTDIR"'
    ${EndIf}
    ClearErrors
  ${EndIf}
!macroend

!macro customInstall
  # знак для окна, что всё установлено
  ${If} ${FileExists} "$TEMP\Slide-Mind-setup\SetupUI.exe"
    FileOpen $R9 "$TEMP\Slide-Mind-setup\done.txt" w
    FileWrite $R9 "ok"
    FileClose $R9
    ClearErrors
  ${EndIf}
!macroend
