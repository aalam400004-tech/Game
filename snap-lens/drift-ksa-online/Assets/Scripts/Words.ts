// Every word on the screen, in both languages. The game opens in Arabic (سامر asked for it, for this lens).
export type Lang = "en" | "ar";
export const FIRST: Lang = "ar";
export const WORDS = {
    title: { en: "DRIFT KSA", ar: "درفت السعودية" },
    under: { en: "Drift with people online", ar: "فحّط مع الناس أونلاين" },
    day: { en: "Day", ar: "نهار" }, sunset: { en: "Sunset", ar: "غروب" }, night: { en: "Night", ar: "ليل" },
    other: { en: "عربي", ar: "English" }, // the language button shows the other language
    go: { en: "LET'S DRIFT", ar: "يلا نفحّط" },
    gas: { en: "GAS", ar: "دعسة" }, brake: { en: "BRAKE", ar: "فرامل" }, hand: { en: "DRIFT", ar: "جلنط" },
    kmh: { en: "km/h", ar: "كم/س" }, angle: { en: "Angle", ar: "زاوية" },
    clean: { en: "Clean drift", ar: "لفة نظيفة" }, strong: { en: "Big drift", ar: "تفحيطة قوية" }, full: { en: "Full spin", ar: "لفة كاملة" }, combo: { en: "Combo", ar: "كومبو" }, start: { en: "Hold DRIFT and turn", ar: "اضغط جلنط ولف" },
    cars: { en: "Change car", ar: "غيّر السيارة" }, people: { en: "online", ar: "المتصلين" }, looking: { en: "Finding people", ar: "ندوّر ناس" }, find: { en: "Find people", ar: "دوّر ناس" },
    joined: { en: "You are with people now", ar: "دخلت مع الناس" }, came: { en: "Came in", ar: "دخل معكم" }, guest: { en: "Player", ar: "لاعب" }, me: { en: "You", ar: "أنت" },
};
export type Word = keyof typeof WORDS;
