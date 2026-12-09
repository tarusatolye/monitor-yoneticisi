; Kurulum "tüm bilgisayar"a taşındı: eski kullanıcı bazlı kopya kaldırılır (ayarlar korunur).
!macro NSIS_HOOK_PREINSTALL
  SetShellVarContext current
  ${If} ${FileExists} "$LOCALAPPDATA\${PRODUCTNAME}\uninstall.exe"
    ExecWait '"$LOCALAPPDATA\${PRODUCTNAME}\uninstall.exe" /S _?=$LOCALAPPDATA\${PRODUCTNAME}'
    Delete "$LOCALAPPDATA\${PRODUCTNAME}\uninstall.exe"
    RMDir "$LOCALAPPDATA\${PRODUCTNAME}"
  ${EndIf}
  SetShellVarContext all
!macroend
