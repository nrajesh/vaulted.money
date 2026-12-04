import type { AreaTranslations } from "./types";

/**
 * Quick hide on desktop and the website: the Settings card, the top-bar
 * button and the cover. Machine-written for es, zh, nl and ta: ask a native
 * speaker to review.
 */
export const quickHide: AreaTranslations = {
  en: {
    quickHide: {
      card: {
        title: "Quick hide",
        description:
          "Cover the whole app with one press, for when someone walks past or you step away.",
        hideNow: "Hide now",
        onBlurLabel: "Hide when this window loses focus",
        idleLabel: "Hide after being idle for",
        idleOff: "Never",
        passkeyLabel: "Unlock with this device's passkey",
        passkeyHelp:
          "Uses your fingerprint, face or PIN. The key stays on this device.",
        passkeySetUp: "Set up passkey",
        passkeyRemove: "Remove passkey",
        passkeyReady: "Passkey set up.",
        passkeyRemoved: "Passkey removed.",
        passkeyFailed: "The passkey was not set up.",
        recoveryHint:
          "If the passkey stops working, the recovery code you saved is the only way past it.",
        recoveryTitle: "Save your recovery code",
        recoveryBody:
          "If this device's passkey stops working, this code unlocks quick hide. It is shown once. Write it down or keep it in a password manager.",
        recoveryCopy: "Copy code",
        recoveryCopied: "Code copied.",
        recoveryCopyFailed: "Could not copy. Select the code instead.",
        recoverySaved: "I have saved it",
        minutes_one: "{{count}} minute",
        minutes_other: "{{count}} minutes",
        methodBiometric: "Unlocking asks for Touch ID.",
        methodPasskey: "Unlocking asks for this device's passkey.",
        methodClick:
          "Unlocking is one click, so anyone at this computer can unlock it.",
        note: "It hides the screen from anyone looking at it. It does not encrypt your books.",
      },
      header: {
        hide: "Hide the app",
      },
      cover: {
        title: "Vaulted Money is hidden",
        bodyClick: "Unlock to show your books again.",
        bodyBiometric: "Use Touch ID to show your books again.",
        bodyPasskey: "Use this device's passkey to show your books again.",
        failed: "Could not unlock. Try again.",
        unlock: "Unlock",
        unlockReason: "unlock Vaulted Money",
        without: "Unlock without Touch ID",
        recoveryHelp:
          "The passkey did not work. Enter the recovery code you saved when you set it up.",
        recoveryUnlock: "Unlock with recovery code",
        recoveryWrong: "That code does not match. Check it and try again.",
        recoveryNote:
          "This turns the passkey off for quick hide. No code? Open the site in a private window and restore a backup.",
        recoveryDone: "Passkey turned off. Set it up again in Settings.",
        withoutNoteBiometric:
          "Touch ID will ask again the next time you unlock.",
      },
    },
  },
  es: {
    quickHide: {
      card: {
        title: "Ocultar rápido",
        description:
          "Cubre toda la app con una sola pulsación, para cuando alguien pasa cerca o te levantas un momento.",
        hideNow: "Ocultar ahora",
        onBlurLabel: "Ocultar cuando esta ventana pierde el foco",
        idleLabel: "Ocultar tras estar inactivo durante",
        idleOff: "Nunca",
        passkeyLabel: "Desbloquear con la llave de acceso de este dispositivo",
        passkeyHelp:
          "Usa tu huella, tu cara o tu PIN. La llave se queda en este dispositivo.",
        passkeySetUp: "Configurar llave de acceso",
        passkeyRemove: "Quitar llave de acceso",
        passkeyReady: "Llave de acceso configurada.",
        passkeyRemoved: "Llave de acceso quitada.",
        passkeyFailed: "No se configuró la llave de acceso.",
        recoveryHint:
          "Si la llave de acceso deja de funcionar, el código de recuperación que guardaste es la única forma de superarla.",
        recoveryTitle: "Guarda tu código de recuperación",
        recoveryBody:
          "Si la llave de acceso de este dispositivo deja de funcionar, este código desbloquea Ocultar rápido. Se muestra una sola vez. Anótalo o guárdalo en un gestor de contraseñas.",
        recoveryCopy: "Copiar código",
        recoveryCopied: "Código copiado.",
        recoveryCopyFailed: "No se pudo copiar. Selecciona el código.",
        recoverySaved: "Ya lo guardé",
        minutes_one: "{{count}} minuto",
        minutes_other: "{{count}} minutos",
        methodBiometric: "Para desbloquear se pide Touch ID.",
        methodPasskey:
          "Para desbloquear se pide la llave de acceso de este dispositivo.",
        methodClick:
          "Desbloquear es un solo clic, así que cualquiera en este equipo puede hacerlo.",
        note: "Oculta la pantalla a quien la mire. No cifra tus libros.",
      },
      header: {
        hide: "Ocultar la app",
      },
      cover: {
        title: "Vaulted Money está oculto",
        bodyClick: "Desbloquea para volver a ver tus libros.",
        bodyBiometric: "Usa Touch ID para volver a ver tus libros.",
        bodyPasskey:
          "Usa la llave de acceso de este dispositivo para volver a ver tus libros.",
        failed: "No se pudo desbloquear. Inténtalo de nuevo.",
        unlock: "Desbloquear",
        unlockReason: "desbloquear Vaulted Money",
        without: "Desbloquear sin Touch ID",
        recoveryHelp:
          "La llave de acceso no funcionó. Escribe el código de recuperación que guardaste al configurarla.",
        recoveryUnlock: "Desbloquear con código de recuperación",
        recoveryWrong: "El código no coincide. Revísalo e inténtalo de nuevo.",
        recoveryNote:
          "Esto desactiva la llave de acceso para Ocultar rápido. ¿Sin código? Abre el sitio en una ventana privada y restaura una copia de seguridad.",
        recoveryDone:
          "Llave de acceso desactivada. Vuelve a configurarla en Ajustes.",
        withoutNoteBiometric:
          "Touch ID volverá a pedirse la próxima vez que desbloquees.",
      },
    },
  },
  zh: {
    quickHide: {
      card: {
        title: "快速隐藏",
        description: "一键遮住整个应用，适合有人走近或你暂时离开时使用。",
        hideNow: "立即隐藏",
        onBlurLabel: "此窗口失去焦点时隐藏",
        idleLabel: "闲置多久后隐藏",
        idleOff: "从不",
        passkeyLabel: "使用此设备的通行密钥解锁",
        passkeyHelp: "使用指纹、面容或 PIN。密钥只保存在此设备上。",
        passkeySetUp: "设置通行密钥",
        passkeyRemove: "移除通行密钥",
        passkeyReady: "通行密钥已设置。",
        passkeyRemoved: "通行密钥已移除。",
        passkeyFailed: "未能设置通行密钥。",
        recoveryHint: "如果通行密钥无法使用，你保存的恢复码是唯一的解锁办法。",
        recoveryTitle: "保存你的恢复码",
        recoveryBody:
          "如果此设备的通行密钥无法使用，可用此恢复码解除快速隐藏。恢复码只显示一次。请抄写下来，或存入密码管理器。",
        recoveryCopy: "复制恢复码",
        recoveryCopied: "恢复码已复制。",
        recoveryCopyFailed: "无法复制。请手动选中恢复码。",
        recoverySaved: "我已保存",
        minutes_one: "{{count}} 分钟",
        minutes_other: "{{count}} 分钟",
        methodBiometric: "解锁时需要 Touch ID。",
        methodPasskey: "解锁时需要此设备的通行密钥。",
        methodClick: "解锁只需点一下，所以任何坐在这台电脑前的人都能解锁。",
        note: "它会对看着屏幕的人隐藏内容，但不会加密你的账本。",
      },
      header: {
        hide: "隐藏应用",
      },
      cover: {
        title: "Vaulted Money 已隐藏",
        bodyClick: "解锁后即可再次查看你的账本。",
        bodyBiometric: "使用 Touch ID 再次查看你的账本。",
        bodyPasskey: "使用此设备的通行密钥再次查看你的账本。",
        failed: "无法解锁，请重试。",
        unlock: "解锁",
        unlockReason: "解锁 Vaulted Money",
        without: "不使用 Touch ID 解锁",
        recoveryHelp: "通行密钥未能使用。请输入设置时保存的恢复码。",
        recoveryUnlock: "使用恢复码解锁",
        recoveryWrong: "恢复码不匹配。请检查后重试。",
        recoveryNote:
          "这会关闭快速隐藏的通行密钥。没有恢复码？请在隐私窗口中打开本站，并恢复备份。",
        recoveryDone: "通行密钥已关闭。可在“设置”中重新设置。",
        withoutNoteBiometric: "下次解锁时仍会要求使用 Touch ID。",
      },
    },
  },
  nl: {
    quickHide: {
      card: {
        title: "Snel verbergen",
        description:
          "Bedek de hele app met één druk, voor als iemand voorbijloopt of je even weg bent.",
        hideNow: "Nu verbergen",
        onBlurLabel: "Verberg als dit venster de focus verliest",
        idleLabel: "Verberg na inactiviteit van",
        idleOff: "Nooit",
        passkeyLabel: "Ontgrendel met de passkey van dit apparaat",
        passkeyHelp:
          "Gebruikt je vingerafdruk, gezicht of pincode. De sleutel blijft op dit apparaat.",
        passkeySetUp: "Passkey instellen",
        passkeyRemove: "Passkey verwijderen",
        passkeyReady: "Passkey ingesteld.",
        passkeyRemoved: "Passkey verwijderd.",
        passkeyFailed: "De passkey is niet ingesteld.",
        recoveryHint:
          "Werkt de passkey niet meer, dan is de herstelcode die je hebt bewaard de enige manier om erlangs te komen.",
        recoveryTitle: "Bewaar je herstelcode",
        recoveryBody:
          "Werkt de passkey van dit apparaat niet meer, dan ontgrendelt deze code snel verbergen. De code wordt één keer getoond. Schrijf hem op of bewaar hem in een wachtwoordmanager.",
        recoveryCopy: "Code kopiëren",
        recoveryCopied: "Code gekopieerd.",
        recoveryCopyFailed: "Kopiëren is mislukt. Selecteer de code zelf.",
        recoverySaved: "Ik heb hem bewaard",
        minutes_one: "{{count}} minuut",
        minutes_other: "{{count}} minuten",
        methodBiometric: "Ontgrendelen vraagt om Touch ID.",
        methodPasskey: "Ontgrendelen vraagt om de passkey van dit apparaat.",
        methodClick:
          "Ontgrendelen is één klik, dus iedereen bij deze computer kan het.",
        note: "Het verbergt het scherm voor wie meekijkt. Het versleutelt je boeken niet.",
      },
      header: {
        hide: "App verbergen",
      },
      cover: {
        title: "Vaulted Money is verborgen",
        bodyClick: "Ontgrendel om je boeken weer te zien.",
        bodyBiometric: "Gebruik Touch ID om je boeken weer te zien.",
        bodyPasskey:
          "Gebruik de passkey van dit apparaat om je boeken weer te zien.",
        failed: "Ontgrendelen is niet gelukt. Probeer het opnieuw.",
        unlock: "Ontgrendelen",
        unlockReason: "Vaulted Money te ontgrendelen",
        without: "Ontgrendel zonder Touch ID",
        recoveryHelp:
          "De passkey werkte niet. Vul de herstelcode in die je bij het instellen hebt bewaard.",
        recoveryUnlock: "Ontgrendel met herstelcode",
        recoveryWrong:
          "Die code klopt niet. Controleer hem en probeer het opnieuw.",
        recoveryNote:
          "Hiermee gaat de passkey voor snel verbergen uit. Geen code? Open de site in een privévenster en herstel een back-up.",
        recoveryDone: "Passkey uitgezet. Stel hem opnieuw in via Instellingen.",
        withoutNoteBiometric: "Touch ID wordt de volgende keer weer gevraagd.",
      },
    },
  },
  ta: {
    quickHide: {
      card: {
        title: "விரைவாக மறை",
        description:
          "யாராவது அருகில் வரும்போது அல்லது நீங்கள் சற்று விலகும்போது, ஒரே அழுத்தத்தில் முழு ஆப்பையும் மூடுங்கள்.",
        hideNow: "இப்போது மறை",
        onBlurLabel: "இந்த சாளரம் கவனத்தை இழந்தால் மறை",
        idleLabel: "இவ்வளவு நேரம் செயலற்று இருந்தால் மறை",
        idleOff: "ஒருபோதும் இல்லை",
        passkeyLabel: "இந்தச் சாதனத்தின் பாஸ்கீ மூலம் திற",
        passkeyHelp:
          "உங்கள் கைரேகை, முகம் அல்லது PIN ஐப் பயன்படுத்தும். சாவி இந்தச் சாதனத்திலேயே இருக்கும்.",
        passkeySetUp: "பாஸ்கீ அமை",
        passkeyRemove: "பாஸ்கீயை நீக்கு",
        passkeyReady: "பாஸ்கீ அமைக்கப்பட்டது.",
        passkeyRemoved: "பாஸ்கீ நீக்கப்பட்டது.",
        passkeyFailed: "பாஸ்கீ அமைக்கப்படவில்லை.",
        recoveryHint:
          "பாஸ்கீ வேலை செய்யாவிட்டால், நீங்கள் சேமித்த மீட்புக் குறியீடே ஒரே வழி.",
        recoveryTitle: "உங்கள் மீட்புக் குறியீட்டைச் சேமிக்கவும்",
        recoveryBody:
          "இந்தச் சாதனத்தின் பாஸ்கீ வேலை செய்யாவிட்டால், இந்தக் குறியீடு “விரைவாக மறை” அம்சத்தைத் திறக்கும். இது ஒரு முறை மட்டுமே காட்டப்படும். எழுதி வைக்கவும் அல்லது கடவுச்சொல் மேலாளரில் சேமிக்கவும்.",
        recoveryCopy: "குறியீட்டை நகலெடு",
        recoveryCopied: "குறியீடு நகலெடுக்கப்பட்டது.",
        recoveryCopyFailed: "நகலெடுக்க முடியவில்லை. குறியீட்டைத் தேர்ந்தெடுக்கவும்.",
        recoverySaved: "சேமித்துவிட்டேன்",
        minutes_one: "{{count}} நிமிடம்",
        minutes_other: "{{count}} நிமிடங்கள்",
        methodBiometric: "திறக்க Touch ID கேட்கப்படும்.",
        methodPasskey: "திறக்க இந்தச் சாதனத்தின் பாஸ்கீ கேட்கப்படும்.",
        methodClick:
          "திறப்பது ஒரே கிளிக் தான், எனவே இந்தக் கணினி அருகில் இருப்பவர் யாரும் திறக்கலாம்.",
        note: "திரையைப் பார்ப்பவரிடமிருந்து மறைக்கிறது. உங்கள் புத்தகங்களை என்கிரிப்ட் செய்யாது.",
      },
      header: {
        hide: "ஆப்பை மறை",
      },
      cover: {
        title: "Vaulted Money மறைக்கப்பட்டுள்ளது",
        bodyClick: "உங்கள் புத்தகங்களை மீண்டும் காண திறக்கவும்.",
        bodyBiometric: "உங்கள் புத்தகங்களை மீண்டும் காண Touch ID பயன்படுத்தவும்.",
        bodyPasskey:
          "உங்கள் புத்தகங்களை மீண்டும் காண இந்தச் சாதனத்தின் பாஸ்கீயைப் பயன்படுத்தவும்.",
        failed: "திறக்க முடியவில்லை. மீண்டும் முயலவும்.",
        unlock: "திற",
        unlockReason: "Vaulted Money ஐத் திறக்க",
        without: "Touch ID இல்லாமல் திற",
        recoveryHelp:
          "பாஸ்கீ வேலை செய்யவில்லை. அமைக்கும்போது சேமித்த மீட்புக் குறியீட்டை உள்ளிடவும்.",
        recoveryUnlock: "மீட்புக் குறியீட்டால் திற",
        recoveryWrong: "குறியீடு பொருந்தவில்லை. சரிபார்த்து மீண்டும் முயலவும்.",
        recoveryNote:
          "இது “விரைவாக மறை”க்கான பாஸ்கீயை அணைக்கும். குறியீடு இல்லையா? தளத்தை தனிப்பட்ட சாளரத்தில் திறந்து காப்புப்பிரதியை மீட்டெடுக்கவும்.",
        recoveryDone: "பாஸ்கீ அணைக்கப்பட்டது. அமைப்புகளில் மீண்டும் அமைக்கவும்.",
        withoutNoteBiometric:
          "அடுத்த முறை திறக்கும்போது Touch ID மீண்டும் கேட்கப்படும்.",
      },
    },
  },
};
