# 📖 اسمك في القاموس — فلتر سناب شات (Lens Studio)

تكتب اسمك بكيبورد داخل الفلتر ← "جاري البحث في القاموس..." ← تطلع لك بطاقة تعريف مضحكة.

![الشاشات الثلاث](preview/screens.png)

> الصورة فوق **محاكاة** بنفس الصور والمقاسات اللي يستخدمها الفلتر.

---

## كيف يشتغل

1. **شاشة البداية:** كتاب + "اسمك في القاموس" + خانة الاسم + زر **ابحث في القاموس** + كيبورد داخل الفلتر
   (عربي، وزر **ABC** يحوّل للإنجليزي).
2. **شاشة البحث:** كتاب ينط + "جاري البحث في القاموس..." لمدة ثانيتين.
3. **البطاقة:** تطلع بحركة نطّة. فيها الاسم، معنيين مرقمين، مثال، 3 مرادفات، **الشعبية** و**الندرة**،
   وتحتها زر **جرّب اسم ثاني** يرجعك للبداية.

- **أول نتيجة ثابتة:** نفس الاسم يطلع له نفس البطاقة.
- **نفس الاسم مرة ثانية** (من زر "جرّب اسم ثاني") = إعادة بحث، تطلع نتيجة جديدة.
- **أسماء خاصة** (محمد، عبدالله، سارة، نورة، أحمد، فهد، خالد، فاطمة، عبدالرحمن، ريم، سلطان):
  شعبية 999% ونكتة خاصة تحت المربعات.
- **ولد أو بنت:** الجمل مكتوبة بالصيغتين، والسكربت يخمّن من الاسم.

---

## الملفات

```
Assets/
  Scripts/      ← 5 ملفات .ts (كلها لازم تدخل المشروع)
    DictionaryLens.ts   السكربت الرئيسي
    DictionaryData.ts   كل المحتوى ✏️ (معاني، أمثلة، مرادفات، ندرة، أسماء خاصة)
    CardGenerator.ts    يختار محتوى البطاقة
    Layout.ts           أماكن كل شي على الشاشة
    ArabicText.ts       حل احتياطي للعربي
  Fonts/QamoosTajawal-ExtraBold.ttf   خط عربي عريض (مجاني، رخصة OFL)
  Textures/     ← 8 صور: bg, start, kb_ar, kb_en, press, book, loading, result
tools/          ← أدوات للمطوّر فقط. لا تدخلها Lens Studio.
```

حجم الفلتر تقريباً **450 كيلوبايت** (الحد 8 ميقا).

---

## الخطوات داخل Lens Studio 5 (خطوة بخطوة)

### 1) نزّل الملفات
افتح الرابط هذا في المتصفح، ويتنزل ZIP. فكه.
`https://github.com/aalam400004-tech/Game/archive/refs/heads/claude/beautiful-goldberg-kbcweu.zip`
الملفات داخل: `snap-lens/ismak-fil-qamoos/Assets`

### 2) مشروع جديد
1. افتح Lens Studio ← اضغط **Default** (مشروع فاضي).
2. **File ← Save As** ← سمّه `IsmakFilQamoos`.

### 3) أدخل الملفات
اسحب لـ **Asset Browser** (تحت):
- مجلد `Scripts` كامل
- الخط `QamoosTajawal-ExtraBold.ttf`
- مجلد `Textures` كامل (8 صور)

### 4) الخلفية
1. في **Scene Hierarchy** (يسار) اضغط **+** ← دوّر على **Screen Image** ← اختاره.
   (Lens Studio يسوي **Orthographic Camera** وتحتها الصورة. طبيعي.)
2. سمّ الصورة `Background`.
3. في **Inspector** (يمين) ← قسم **Image** ← **Texture** ← اختر `bg`.

### 5) السكربت
1. **+** ← **Empty Object** (أو Scene Object) ← سمّه `Dictionary`.
2. **Add Component** ← اكتب `DictionaryLens` ← اختاره.
3. عبّ الخانات بالسحب:

| الخانة | اسحب لها |
|---|---|
| Background | `Background` من Scene Hierarchy |
| Font | `QamoosTajawal-ExtraBold` |
| Start Tex | `start` |
| Kb Ar Tex | `kb_ar` |
| Kb En Tex | `kb_en` |
| Press Tex | `press` |
| Book Tex | `book` |
| Loading Tex | `loading` |
| Result Tex | `result` |

الباقي خلّه على الافتراضي.

### 6) جرّب في Preview
- لازم تشوف شاشة البداية والكيبورد. **اضغط بالماوس على الحروف** داخل Preview، بعدين **ابحث في القاموس**.
- **الحروف مقطعة أو مقلوبة؟** فعّل ✅ **Arabic Fallback**.
- **الإيموجي مربعات؟** طفّ **Show Emoji**.
- **نص البطاقة صغير أو كبير؟** غيّر **Text Scale** (مثلاً 1.3 أو 0.8).
- تبي تشوف البطاقة على طول؟ اكتب اسم في **Preview Name** (وامسحه قبل النشر).

### 7) جرّب على جوالك
فوق: **Send to Snapchat** (يطلب تسجيل دخول أول مرة) ← امسح الكود من سناب.

### 8) قبل النشر
- امسح **Preview Name**.
- **Project Info**: الحجم أقل من 8 ميقا.

---

## إضافة محتوى ✏️

افتح `Assets/Scripts/DictionaryData.ts`:
- `MEANINGS` المعاني، `EXAMPLES` الأمثلة (لازم فيها `{name}`)، `SYNONYMS` المرادفات.
- `{كلمة الولد|كلمة البنت}` الصيغة حسب الاسم.
- `SPECIAL_NAMES` الأسماء الخاصة. `RARITIES` نسب الندرة (`weight`).
- لا تنسى الفاصلة `,` آخر كل سطر.

نصوص الواجهة اللي جنبها **(صورة)** مرسومة داخل الصور. تغييرها يحتاج إعادة توليد الصور (قل لي).

---

## لو صار خطأ
**Window ← Logger**: أي خطأ يطلع بالأحمر. صوّره وأرسله.

---

## للمطوّر
```bash
OUT=/tmp/qbuild
tsc -p tools/tsconfig.json --outDir $OUT      # فحص الأنواع (tools/lens-stubs.d.ts بدل Lens API)
node tools/test.cjs $OUT                      # اختبارات المحتوى والمنطق
node tools/make_assets.cjs $OUT               # يرسم Assets/Textures/*.png من Layout.ts
node tools/preview.cjs $OUT preview/screens.png سامر [--fallback]
python3 tools/build_font.py <Tajawal_800ExtraBold.ttf> Assets/Fonts/QamoosTajawal-ExtraBold.ttf
```
