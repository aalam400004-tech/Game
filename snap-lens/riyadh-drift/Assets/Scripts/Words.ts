// Every word on the screen, in both languages. The game opens in Arabic (سامر asked for it, for this lens).
export type Lang = "en" | "ar";
export const FIRST: Lang = "ar";
export const WORDS = {
    title: { en: "DRIFT KSA", ar: "درفت السعودية" },
    under: { en: "Drift past Riyadh's towers", ar: "فحّط قدام برج المملكة والمالية" },
    day: { en: "Day", ar: "نهار" }, sunset: { en: "Sunset", ar: "غروب" }, night: { en: "Night", ar: "ليل" },
    other: { en: "عربي", ar: "English" }, // the language button shows the other language
    go: { en: "LET'S DRIFT", ar: "يلا نفحّط" },
    gas: { en: "GAS", ar: "دعسة" }, brake: { en: "BRAKE", ar: "فرامل" }, hand: { en: "DRIFT", ar: "جلنط" },
    kmh: { en: "km/h", ar: "كم/س" }, points: { en: "Drift points", ar: "نقاط التفحيط" }, angle: { en: "Angle", ar: "زاوية" },
    clean: { en: "Clean drift", ar: "لفة نظيفة" }, strong: { en: "Big drift", ar: "تفحيطة قوية" }, full: { en: "Full spin", ar: "لفة كاملة" }, combo: { en: "Combo", ar: "كومبو" }, crash: { en: "Combo lost", ar: "راح الكومبو" }, start: { en: "Hold DRIFT and turn", ar: "اضغط جلنط ولف" },
    combos: { en: "Best combo", ar: "أعلى كومبو" }, record: { en: "Your best", ar: "أعلى رقم لك" }, angles: { en: "Best angle", ar: "أعلى زاوية" }, dare: { en: "Share it and dare a friend", ar: "صوّرها وتحدّ ربعك" }, fresh: { en: "New record", ar: "رقم جديد" },
    again: { en: "Play again", ar: "مرة ثانية" }, cars: { en: "Change car", ar: "غيّر السيارة" }, colour: { en: "Colour", ar: "اللون" },
    map: { en: "Streets © OpenStreetMap contributors", ar: "Streets © OpenStreetMap contributors" },
};
export type Word = keyof typeof WORDS;
