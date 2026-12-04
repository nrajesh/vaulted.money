import type { AreaTranslations } from "./types";

/**
 * The app lock on iPhone and Android: the Settings card, the lock screen and
 * the prompts the phone shows. Machine-written for es, zh, nl and ta: ask a
 * native speaker to review.
 */
export const appLock: AreaTranslations = {
  en: {
    appLock: {
      card: {
        title: "App lock",
        description:
          "Ask for Face ID, a fingerprint or your phone's passcode when you open the app.",
        switchLabel: "Lock the app",
        timeoutLabel: "Lock after being away for",
        minutes_one: "{{count}} minute",
        minutes_other: "{{count}} minutes",
        noPasscode: "Set a passcode in your phone's settings to use App lock.",
        note: "It stops someone using your unlocked phone. It does not encrypt your books.",
        turnedOn: "App lock is on.",
        turnedOff: "App lock is off.",
        turnOnReason: "Confirm it is you to turn on App lock",
        turnOffReason: "Confirm it is you to turn off App lock",
        droppedNoPasscode:
          "App lock was turned off because your phone no longer has a passcode.",
        secretsLost:
          "Your phone cleared the saved secrets. Enter your AI keys, sync passphrase and backup passwords again.",
      },
      lock: {
        title: "Vaulted Money is locked",
        body: "Unlock with Face ID, a fingerprint or your passcode to continue.",
        failed: "Could not unlock. Try again.",
        unlock: "Unlock",
        unlockReason: "Unlock Vaulted Money",
      },
    },
  },
  es: {
    appLock: {
      card: {
        title: "Bloqueo de la app",
        description:
          "Pide Face ID, una huella o el código de tu teléfono al abrir la app.",
        switchLabel: "Bloquear la app",
        timeoutLabel: "Bloquear tras estar fuera",
        minutes_one: "{{count}} minuto",
        minutes_other: "{{count}} minutos",
        noPasscode:
          "Define un código en los ajustes del teléfono para usar el bloqueo de la app.",
        note: "Evita que alguien use tu teléfono desbloqueado. No cifra tus libros.",
        turnedOn: "El bloqueo de la app está activado.",
        turnedOff: "El bloqueo de la app está desactivado.",
        turnOnReason: "Confirma que eres tú para activar el bloqueo de la app",
        turnOffReason:
          "Confirma que eres tú para desactivar el bloqueo de la app",
        droppedNoPasscode:
          "El bloqueo de la app se desactivó porque tu teléfono ya no tiene código.",
        secretsLost:
          "Tu teléfono borró los secretos guardados. Vuelve a introducir tus claves de IA, la frase de sincronización y las contraseñas de copia.",
      },
      lock: {
        title: "Vaulted Money está bloqueada",
        body: "Desbloquea con Face ID, una huella o tu código para continuar.",
        failed: "No se pudo desbloquear. Inténtalo de nuevo.",
        unlock: "Desbloquear",
        unlockReason: "Desbloquear Vaulted Money",
      },
    },
  },
  zh: {
    appLock: {
      card: {
        title: "应用锁",
        description: "打开应用时要求 Face ID、指纹或手机密码。",
        switchLabel: "锁定应用",
        timeoutLabel: "离开多久后锁定",
        minutes_other: "{{count}} 分钟",
        noPasscode: "请先在手机设置中设置密码，才能使用应用锁。",
        note: "它能防止他人使用已解锁的手机，但不会加密你的账本。",
        turnedOn: "应用锁已开启。",
        turnedOff: "应用锁已关闭。",
        turnOnReason: "确认是你本人，以开启应用锁",
        turnOffReason: "确认是你本人，以关闭应用锁",
        droppedNoPasscode: "手机已不再设置密码，因此应用锁已关闭。",
        secretsLost:
          "手机已清除保存的密钥。请重新输入 AI 密钥、同步口令和备份密码。",
      },
      lock: {
        title: "Vaulted Money 已锁定",
        body: "使用 Face ID、指纹或密码解锁以继续。",
        failed: "无法解锁，请重试。",
        unlock: "解锁",
        unlockReason: "解锁 Vaulted Money",
      },
    },
  },
  nl: {
    appLock: {
      card: {
        title: "Appvergrendeling",
        description:
          "Vraag om Face ID, een vingerafdruk of de toegangscode van je telefoon als je de app opent.",
        switchLabel: "De app vergrendelen",
        timeoutLabel: "Vergrendelen na afwezigheid van",
        minutes_one: "{{count}} minuut",
        minutes_other: "{{count}} minuten",
        noPasscode:
          "Stel een toegangscode in via de instellingen van je telefoon om appvergrendeling te gebruiken.",
        note: "Het voorkomt dat iemand je ontgrendelde telefoon gebruikt. Je boeken worden niet versleuteld.",
        turnedOn: "Appvergrendeling staat aan.",
        turnedOff: "Appvergrendeling staat uit.",
        turnOnReason:
          "Bevestig dat jij het bent om appvergrendeling aan te zetten",
        turnOffReason:
          "Bevestig dat jij het bent om appvergrendeling uit te zetten",
        droppedNoPasscode:
          "Appvergrendeling is uitgezet omdat je telefoon geen toegangscode meer heeft.",
        secretsLost:
          "Je telefoon heeft de bewaarde geheimen gewist. Voer je AI-sleutels, synchronisatiewachtzin en back-upwachtwoorden opnieuw in.",
      },
      lock: {
        title: "Vaulted Money is vergrendeld",
        body: "Ontgrendel met Face ID, een vingerafdruk of je toegangscode om door te gaan.",
        failed: "Ontgrendelen mislukt. Probeer het opnieuw.",
        unlock: "Ontgrendelen",
        unlockReason: "Vaulted Money ontgrendelen",
      },
    },
  },
  ta: {
    appLock: {
      card: {
        title: "ஆப் பூட்டு",
        description:
          "ஆப்பைத் திறக்கும்போது Face ID, கைரேகை அல்லது தொலைபேசியின் கடவுக்குறியீட்டைக் கேட்கும்.",
        switchLabel: "ஆப்பைப் பூட்டு",
        timeoutLabel: "இவ்வளவு நேரம் விலகியிருந்தால் பூட்டு",
        minutes_one: "{{count}} நிமிடம்",
        minutes_other: "{{count}} நிமிடங்கள்",
        noPasscode:
          "ஆப் பூட்டைப் பயன்படுத்த, தொலைபேசி அமைப்புகளில் கடவுக்குறியீட்டை அமைக்கவும்.",
        note: "திறந்த தொலைபேசியை வேறொருவர் பயன்படுத்துவதைத் தடுக்கும். உங்கள் கணக்குப் புத்தகங்களை மறையாக்கம் செய்யாது.",
        turnedOn: "ஆப் பூட்டு இயக்கத்தில் உள்ளது.",
        turnedOff: "ஆப் பூட்டு அணைக்கப்பட்டுள்ளது.",
        turnOnReason: "ஆப் பூட்டை இயக்க நீங்கள்தான் என உறுதிப்படுத்துங்கள்",
        turnOffReason: "ஆப் பூட்டை அணைக்க நீங்கள்தான் என உறுதிப்படுத்துங்கள்",
        droppedNoPasscode:
          "தொலைபேசியில் கடவுக்குறியீடு இல்லாததால் ஆப் பூட்டு அணைக்கப்பட்டது.",
        secretsLost:
          "சேமித்த ரகசியங்களைத் தொலைபேசி அழித்துவிட்டது. AI விசைகள், ஒத்திசைவு கடவுச்சொற்றொடர், காப்புப்பிரதி கடவுச்சொற்களை மீண்டும் உள்ளிடவும்.",
      },
      lock: {
        title: "Vaulted Money பூட்டப்பட்டுள்ளது",
        body: "தொடர Face ID, கைரேகை அல்லது கடவுக்குறியீட்டால் திறக்கவும்.",
        failed: "திறக்க முடியவில்லை. மீண்டும் முயலவும்.",
        unlock: "திற",
        unlockReason: "Vaulted Money ஐத் திற",
      },
    },
  },
};
