# 💡 حزّر فزّر — فلتر سناب شات (Lens Studio)

١٠ ألغاز بالعربي، ولكل لغز ٤ اختيارات تضغط عليها. في الآخر تطلع لك نتيجتك ولقب تشاركه.

![الشاشات](preview/screens.png)

> الصورة فوق **محاكاة** بنفس الصور والمقاسات اللي يستخدمها الفلتر. الرمادي مكان الكاميرا (وجه اللاعب).

---

## كيف يشتغل

1. **البداية:** كرت "حزّر فزّر" + زر **ابدأ التحدي**.
2. **الألغاز (١٠ بالجولة):**
   - فوق: النقاط ⭐ و"سؤال ٣ من ١٠"، وتحتها شريط الوقت (**١٥ ثانية** لكل لغز). يصير أحمر بآخر ٥ ثواني، ويتكتك بآخر ٣.
   - كرت اللغز، وتحته ٤ اختيارات (٢×٢).
   - تضغط: الصح يصير **أخضر**. لو غلطت زرك يصير **أحمر** والصح يطلع أخضر. وتنط علامة "صح!" أو "غلط" أو "خلص الوقت!" مع صوت.
   - بعد ثانية ونص يجي اللغز اللي بعده.
3. **النتيجة:** "٧ من ١٠" + صورة المرتبة + "صوّر نتيجتك وتحدّى ربعك" + زر **العب مرة ثانية**.

| الدرجة | المرتبة |
|---|---|
| ٠ – ٣ | ☕ تحتاج قهوة |
| ٤ – ٦ | 🤔 ذكي بس مستعجل |
| ٧ – ٨ | 💡 مخ ذهبي |
| ٩ | 🧠 عبقري الحزازير |
| ١٠ | 👑 أسطورة الألغاز |

- **الكاميرا ظاهرة** بين الكروت، فوجه اللاعب يطلع في السناب وهو يفكر.
- **العب مرة ثانية** = ألغاز جديدة ما طلعت لك قبل، لين تخلص الـ ٥٤ لغز وبعدين تبدأ من جديد.
- مكان الجواب الصح يتغير كل مرة (الاختيارات تنخلط).

### 🛟 المنطقة الآمنة
كل الأزرار بعيدة عن **أعلى ١٢٪** و**أسفل ٢٥٪** من الشاشة (أزرار سناب). مُختبر بالكود على جوالات 9:16 و 9:19.5 و 9:21.
الأحمر = المناطق الممنوعة، والأزرق = أماكن ضغط الاختيارات (زر البداية وزر "العب مرة ثانية" بنفس المنطقة):

![المنطقة الآمنة](preview/safe-zones.png)

---

## الملفات

```
Assets/
  Scripts/      ← 5 ملفات .ts (كلها لازم تدخل المشروع)
    HazzirFazzir.ts   السكربت الرئيسي (يسوي كل الشاشات والأصوات بنفسه بالكود)
    RiddleData.ts     ✏️ الألغاز والمراتب
    Quiz.ts           منطق اللعبة (اختيار الألغاز، الخلط، المرتبة)
    Layout.ts         أماكن كل شي على الشاشة + المنطقة الآمنة
    ArabicText.ts     حل احتياطي للعربي (نفس اللي في "اكتب اسمك")
  Textures/     ← 18 صورة PNG (مولّدة بسكربت)
  Audio/        ← 5 أصوات WAV (مولّدة بسكربت، ولا صوت من النت)
  Fonts/        ← HazzirTajawal-ExtraBold.ttf (نفس خط "اكتب اسمك"، رخصة OFL مجانية)
tools/          ← أدوات للمطوّر بس. لا تدخلها Lens Studio.
preview/        ← صور المحاكاة
```

حجم الفلتر تقريباً **0.6 ميقا** (هدفنا أقل من 4).

> ⚠️ **مهم:** السكربت يجيب الصور والأصوات بنفسه بأسمائها (`requireAsset("../Textures/card.png")` مثلاً).
> عشان كذا **لا تغيّر أسماء المجلدات** `Scripts` و `Textures` و `Audio`، وخلها **جنب بعض بنفس المستوى**،
> ولا تغيّر أسماء الملفات. بالمقابل: **ما تحتاج تسحب ولا صورة ولا صوت للخانات.**

---

## الخطوات داخل Lens Studio 5.26 (خطوة بخطوة)

### 1) نزّل الملفات
افتح الرابط هذا في المتصفح، ويتنزل ZIP. فكه.
`https://github.com/aalam400004-tech/Game/archive/refs/heads/claude/hazzir-fazzir-riddles.zip`
الملفات داخل: `snap-lens/hazzir-fazzir/Assets`

### 2) مشروع جديد
1. افتح Lens Studio ← اختر **Default** (المشروع الفاضي). **لا تختار** أي قالب فيه Bitmoji أو أفاتار.
2. **File ← Save As** ← سمّه `HazzirFazzir`.

### 3) أدخل الملفات
من مجلد `Assets` اللي فكيته، اسحب لـ **Asset Browser** (تحت):
- مجلد `Scripts` كامل
- مجلد `Textures` كامل
- مجلد `Audio` كامل
- الخط `Fonts/HazzirTajawal-ExtraBold.ttf`

لازم تطلع المجلدات الثلاثة جنب بعض:
```
Scripts/   Textures/   Audio/
```

### 4) وش تضيف في Scene Hierarchy (يسار)
1. **الواجهة:** اضغط **+** ← اكتب `Screen Image` ← اختاره.
   Lens Studio يسوي **Orthographic Camera** وتحتها الصورة. طبيعي.
   سمّ الصورة `UI`. **لا تحط لها صورة** (السكربت يخفيها ويستخدمها قالب بس).
2. **السكربت:** اضغط **+** ← **Scene Object** ← سمّه `HazzirFazzir`.

### 5) Add Component
1. اختر `HazzirFazzir` في Scene Hierarchy.
2. في **Inspector** (يمين) ← **Add Component** ← اكتب `HazzirFazzir` ← اختاره.
   (لو ما طلع بالاسم: **Add Component ← Script** وبعدين اختر `HazzirFazzir` من القائمة.)

### 6) عبّ الخانات (اثنين بس، والباقي اختياري)
| الخانة | وش تحط فيها | لازم؟ |
|---|---|---|
| **Ui** | اسحب `UI` (الـ Screen Image) من Scene Hierarchy | ✅ لازم |
| **Font** | اسحب `HazzirTajawal-ExtraBold` من Asset Browser | ✅ لازم |
| Arabic Fallback | خله مطفي. فعّله ✅ **بس** لو الحروف طلعت مقطعة أو بالمقلوب | اختياري |
| Text Scale | حجم نص الألغاز والاختيارات. خله `1` (جرّب `1.2` أو `0.85` لو تبي) | اختياري |
| Volume | مستوى الصوت. خله `0.9` (و `0` = بدون صوت) | اختياري |

### 7) جرّب في Preview
1. لازم تشوف كرت "حزّر فزّر" وزر **ابدأ التحدي** فوق الكاميرا.
2. **اضغط بالماوس** على الزر، وبعدين على الاختيارات.
3. تأكد إن السماعة في Preview مو مكتومة 🔈 عشان تسمع صوت الصح والغلط.
4. خلّ لغز بدون ما تجاوب ١٥ ثانية ← لازم يطلع "خلص الوقت!".
5. كمّل العشرة ← لازم تطلع النتيجة وزر **العب مرة ثانية**.

### 8) جرّب على جوالك
**File ← Send to Snapchat ← Send to All Snapchat**. لو جوالك فتح نسخة قديمة، سكّر سناب كامل وافتح آخر إشعار.

### 9) قبل النشر
- **Project Info**: الحجم أقل من 4 ميقا (المفروض أقل من 1).

---

## لو صار خطأ
افتح **Window ← Logger**. أي خطأ يطلع بالأحمر. صوّره وأرسله.

| المشكلة | الحل |
|---|---|
| `❌ HazzirFazzir: لازم تحط Ui و Font في الـ Inspector` | وحدة من الخانتين فاضية. ارجع للخطوة 6 |
| `❌ HazzirFazzir: خانة Ui لازم تكون Screen Image` | حطيت شي غير Screen Image في خانة **Ui** |
| `⚠️ HazzirFazzir: ما لقيت card.png...` (أو أي ملف) | المجلدات مو جنب بعض أو تغيّر اسمها. لازم `Scripts` و `Textures` و `Audio` بنفس المستوى وبنفس الأسماء |
| الحروف العربية مقطعة أو بالمقلوب | فعّل ✅ **Arabic Fallback** |
| النص صغير أو كبير على الأزرار | غيّر **Text Scale** |
| فيه مربع أبيض بالنص | خانة **Ui** فيها صورة، أو السكربت ما اشتغل. شوف Logger |
| ما فيه صوت | السماعة في Preview مكتومة؟ جوالك على الصامت؟ **Volume** فوق الصفر؟ |

---

## إضافة ألغاز ✏️

افتح `Assets/Scripts/RiddleData.ts`، وأضف سطر بنفس الشكل داخل `RIDDLES`:
```ts
{ q: "اللغز هنا؟", a: ["الجواب الصح", "غلط ١", "غلط ٢", "غلط ٣"] },
```
- **الأول دايماً هو الصح** (السكربت يخلطهم وقت اللعب).
- الاختيار قصير (١٤ حرف تقريباً). بدون إيموجي وبدون تشكيل.
- لا تنسى الفاصلة `,` آخر السطر.
- لازم يكون أقل شي ٥٠ لغز. وتقدر تغيّر `SECONDS_PER_RIDDLE` (الثواني) من نفس الملف.

نصوص الأزرار والمراتب مرسومة داخل الصور. تغييرها يحتاج إعادة توليد الصور (`tools/make_assets.cjs`).

---

## مصادر الـ API

ما استخدمت **ولا اسم API جديد**. كل اسم في `HazzirFazzir.ts` مستخدم قبل في فلاترك المنشورة اللي اشتغلت على الجوال،
واللي مصادرها مكتوبة في README حقها:

| اللي استخدمته | وين اشتغل قبل |
|---|---|
| `TapEvent` + `getTapPosition()`، `UpdateEvent`، `getTime()` | `ismak-fil-qamoos/Assets/Scripts/DictionaryLens.ts` سطر 131–132 و 294 |
| `createComponent("Component.Text")`، `text`، `font`، `size`، `textFill.color` | نفس الملف سطر 220–223 |
| `HorizontalAlignment` / `VerticalAlignment` / `HorizontalOverflow.Wrap` / `VerticalOverflow.Shrink` | نفس الملف سطر 224–228 |
| `Camera.aspect` | نفس الملف سطر 245 |
| `ScreenTransform.anchors` و `offsets` و `Rect.create` | نفس الملف (`place`) |
| `ScreenTransform.scale = new vec3(...)` (حركة النطّة) | نفس الملف سطر 397 |
| `getRenderOrder` / `setRenderOrder`، `mainMaterial.clone()`، `mainPass.baseTex` | نفس الملف سطر 122 و 211–212 |
| `requireAsset("../Textures/x.png")` و `requireAsset("../Audio/x.wav")` | `face-band/Assets/Scripts/FaceBand.ts` سطر 17 وما بعده |
| `createComponent("Component.AudioComponent")`، `audioTrack`، `volume`، `play(1)`، `stop(false)`، `isPlaying()` | نفس الملف سطر 283–305 |
| `playbackMode = Audio.PlaybackMode.LowLatency` | نفس الملف سطر 285 |
| `mainPass.baseColor` (تلوين شريط الوقت) | نفس الملف سطر 269 |
| `image.enabled = false` (إخفاء صورة القالب) | نفس الملف سطر 186 |

ومصدرها الأصلي من Snap: مستودع [Snapchat/Spectacles-Sample](https://github.com/Snapchat/Spectacles-Sample)
وصفحات `https://developers.snap.com/lens-studio/api/lens-scripting/` (جدول المصادر الكامل في README حق face-band).

---

## للمطوّر
```bash
OUT=/tmp/hbuild
tsc -p tools/tsconfig.json --outDir $OUT        # فحص الأنواع (tools/lens-stubs.d.ts بدل Lens API)
node tools/make_assets.cjs $OUT                 # يرسم Assets/Textures/*.png من Layout.ts (Playwright)
python3 tools/make_audio.py                     # يولّد Assets/Audio/*.wav (numpy)
node tools/test.cjs $OUT                        # الألغاز، الجولات، المراتب، المنطقة الآمنة، الحجم
python3 tools/check_font.py                     # كل حرف بالألغاز موجود في الخط (fonttools)
node tools/preview.cjs $OUT preview [--fallback]  # preview/screens.png و safe-zones.png
```

---

## النشر
- **الاسم:** حزّر فزّر
- **الأيقونة:** `preview/icon.png` (320×320، بدون كلام). تتولد بـ `node tools/make_icon.cjs`.
- **فيديو المعاينة:** `preview/preview.mp4` (720×1280، 9.5 ثانية). مسجّل من Preview في Lens Studio على فيديو الوجه الجاهز.
- **التاقات (8):** riddles, quiz, arabic, puzzle, brain, trivia, saudi, challenge
