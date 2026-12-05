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
        description: "Covers the app at once, for when someone walks past.",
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
        passkeyWarning: "If this passkey is lost, restore a backup.",
        minutes_one: "{{count}} minute",
        minutes_other: "{{count}} minutes",
        methodBiometric: "Unlocking asks for Touch ID.",
        methodPasskey: "Unlocking asks for this device's passkey.",
        methodClick: "Anyone at this computer can unlock it with one click.",
        note: "Hides the screen only. Your data is not encrypted.",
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
        passkeyFailedHelp:
          "The passkey didn't work. Try again, or erase this browser's data.",
        erase: "Erase and start fresh",
        eraseConfirm:
          "Deletes every book in this browser for good. You can restore a backup afterwards.",
        eraseSlide: "Slide to erase everything",
        eraseKeys: "Press the right arrow key to fill the slider.",
        eraseCancel: "Cancel",
        eraseFailed: "Could not erase. Try again.",
      },
    },
  },
  es: {
    quickHide: {
      card: {
        title: "Ocultar rápido",
        description:
          "Cubre la app al instante, para cuando alguien pasa cerca.",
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
        passkeyWarning:
          "Si se pierde esta llave de acceso, restaura una copia de seguridad.",
        minutes_one: "{{count}} minuto",
        minutes_other: "{{count}} minutos",
        methodBiometric: "Para desbloquear se pide Touch ID.",
        methodPasskey:
          "Para desbloquear se pide la llave de acceso de este dispositivo.",
        methodClick:
          "Cualquiera en este equipo puede desbloquearlo con un clic.",
        note: "Solo oculta la pantalla. Tus datos no están cifrados.",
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
        passkeyFailedHelp:
          "La llave de acceso no funcionó. Inténtalo de nuevo o borra los datos de este navegador.",
        erase: "Borrar y empezar de cero",
        eraseConfirm:
          "Elimina todos los libros de este navegador para siempre. Después podrás restaurar una copia de seguridad.",
        eraseSlide: "Desliza para borrar todo",
        eraseKeys: "Pulsa la flecha derecha para llenar el control.",
        eraseCancel: "Cancelar",
        eraseFailed: "No se pudo borrar. Inténtalo de nuevo.",
      },
    },
  },
  zh: {
    quickHide: {
      card: {
        title: "快速隐藏",
        description: "立即遮住整个应用，适合有人走近时使用。",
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
        passkeyWarning: "如果此通行密钥丢失，请恢复备份。",
        minutes_one: "{{count}} 分钟",
        minutes_other: "{{count}} 分钟",
        methodBiometric: "解锁时需要 Touch ID。",
        methodPasskey: "解锁时需要此设备的通行密钥。",
        methodClick: "这台电脑前的任何人，点一下就能解锁。",
        note: "只会隐藏屏幕，你的数据不会被加密。",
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
        passkeyFailedHelp: "通行密钥未能使用。请重试，或清除此浏览器中的数据。",
        erase: "清除并重新开始",
        eraseConfirm: "将永久删除此浏览器中的所有账本。之后可以恢复备份。",
        eraseSlide: "滑动以清除全部",
        eraseKeys: "按右方向键将滑块滑满。",
        eraseCancel: "取消",
        eraseFailed: "无法清除。请重试。",
      },
    },
  },
  nl: {
    quickHide: {
      card: {
        title: "Snel verbergen",
        description: "Bedekt de app meteen, voor als iemand voorbijloopt.",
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
        passkeyWarning: "Raak je deze passkey kwijt, herstel dan een back-up.",
        minutes_one: "{{count}} minuut",
        minutes_other: "{{count}} minuten",
        methodBiometric: "Ontgrendelen vraagt om Touch ID.",
        methodPasskey: "Ontgrendelen vraagt om de passkey van dit apparaat.",
        methodClick:
          "Iedereen bij deze computer kan het met één klik ontgrendelen.",
        note: "Verbergt alleen het scherm. Je gegevens zijn niet versleuteld.",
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
        passkeyFailedHelp:
          "De passkey werkte niet. Probeer het opnieuw, of wis de gegevens van deze browser.",
        erase: "Wissen en opnieuw beginnen",
        eraseConfirm:
          "Verwijdert alle boeken in deze browser voorgoed. Daarna kun je een back-up herstellen.",
        eraseSlide: "Schuif om alles te wissen",
        eraseKeys: "Druk op de pijl-rechts om de schuif te vullen.",
        eraseCancel: "Annuleren",
        eraseFailed: "Wissen is mislukt. Probeer het opnieuw.",
      },
    },
  },
  ta: {
    quickHide: {
      card: {
        title: "விரைவாக மறை",
        description: "யாராவது அருகில் வரும்போது, ஆப்பை உடனே மூடும்.",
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
        passkeyWarning: "இந்த பாஸ்கீ தொலைந்தால், காப்புப்பிரதியை மீட்டெடுக்கவும்.",
        minutes_one: "{{count}} நிமிடம்",
        minutes_other: "{{count}} நிமிடங்கள்",
        methodBiometric: "திறக்க Touch ID கேட்கப்படும்.",
        methodPasskey: "திறக்க இந்தச் சாதனத்தின் பாஸ்கீ கேட்கப்படும்.",
        methodClick: "இந்தக் கணினி அருகில் இருப்பவர் யாரும் ஒரே கிளிக்கில் திறக்கலாம்.",
        note: "திரையை மட்டும் மறைக்கும். உங்கள் தரவு என்கிரிப்ட் செய்யப்படாது.",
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
        passkeyFailedHelp:
          "பாஸ்கீ வேலை செய்யவில்லை. மீண்டும் முயலவும், அல்லது இந்த உலாவியின் தரவை அழிக்கவும்.",
        erase: "அழித்து புதிதாகத் தொடங்கு",
        eraseConfirm:
          "இந்த உலாவியில் உள்ள அனைத்துப் புத்தகங்களையும் நிரந்தரமாக நீக்கும். பின்னர் காப்புப்பிரதியை மீட்டெடுக்கலாம்.",
        eraseSlide: "அனைத்தையும் அழிக்க நகர்த்தவும்",
        eraseKeys: "நகர்த்தி நிரம்ப வலது அம்புக்குறியை அழுத்தவும்.",
        eraseCancel: "ரத்துசெய்",
        eraseFailed: "அழிக்க முடியவில்லை. மீண்டும் முயலவும்.",
      },
    },
  },
};
