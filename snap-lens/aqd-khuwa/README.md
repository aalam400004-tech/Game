# 🤝 عقد الخوّة (aqd-khuwa)

تكتب اسمك واسم خويك، ويطلع لكم عقد مضحك: نسبة الخوّة، و3 بنود بأسمائكم، وختم. نفس الاسمين تطلع لهم نفس النتيجة دايم، مهما كان الترتيب.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الوجه مرسوم، والأحمر = مناطق أزرار سناب). آخر شاشة هي شكل خيار **Arabic Fallback**. الفلتر انجرب في Lens Studio وعلى الجوال، وبعدها تغيّر مكان علامة ٪ بس.

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `AqdKhuwa`.
2. من مجلد `Assets` اسحب المجلدات الأربعة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio` و `Fonts`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← **Scene Object**، وسمّه `AqdKhuwa`. من **Inspector** ← **Add Component** ← `AqdKhuwa`.
5. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Font** | اسحب `QamoosTajawal-ExtraBold` |
| Arabic Fallback | مطفي. فعّله بس لو الحروف طلعت مقطعة أو بالمقلوب |
| Text Scale | خلها `1`. كبّرها أو صغّرها لو النص مو مناسب |
| Demo | مطفي. يكتب اسمين ويوقّع لحاله، لتسجيل فيديو المعاينة بس |

6. **Preview:** اضغط بالماوس على الحروف، واكتب الاسمين، ووقّع.
7. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب على الجوال
- آخر سطر بالكيبورد (المسح، المسافة، التالي) ينضغط بسهولة ومو تحت أزرار سناب.
- الحروف متصلة ومن اليمين لليسار، في الأسماء والبنود والنسبة.
- اكتب بسرعة، واضغط المسح مرتين ورا بعض: الكاميرا ما تنقلب، والحروف كلها تنكتب.
- اسحب الشاشة يمين ويسار: سناب يستجيب عادي.
- علامة ٪ على يسار الرقم.
- اسم طويل (12 حرف) يدخل في الخانة والبند.
- الختم ما يغطي كلام، وزر "عقد جديد" يمسح الاسمين.

## تعديل الكلام ✏️
كل البنود في `Assets/Scripts/Texts.ts`. لازم كل بند فيه `{ن}` مرة وحدة، ولا تنسى الفاصلة آخر السطر. وعدّل نفس البند في `DESIGN.md`، لأن الاختبار يقارن بينهم.
كلام الأزرار والعنوان والختم مرسوم في الصور، ويتغير من `tools/make_assets.cjs`.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui، والخط...` | وحدة من الخانتين فاضية |
| `ما لقيت ...png` | المجلدات مو جنب بعض أو تغيّر اسمها |
| الحروف مقطعة أو مقلوبة | فعّل **Arabic Fallback** |
| النص كبير أو صغير | غيّر **Text Scale** (مثلاً `1.2` أو `0.85`) |

## مصادر الـ API

الجديد هنا `touchSystem` بس، والباقي مستخدم في فلاترك المنشورة:

| الاستخدام | المصدر |
|---|---|
| `Component.Text` (الخط، الحجم، اللون، المحاذاة، `Wrap` و `Shrink`)، `TapEvent.getTapPosition()`، `UpdateEvent`، `getTime()` | `ismak-fil-qamoos/Assets/Scripts/DictionaryLens.ts` (منشور) |
| `ScreenTransform.anchors`، `Rect.create`، `Image.mainMaterial.clone()`، `setRenderOrder`، `Camera.aspect` | نفس الملف |
| `requireAsset`، `AudioComponent`، `Audio.PlaybackMode.LowLatency`، `mainPass.baseColor` | `face-band/README.md` جدول المصادر (منشور)، من [Snapchat/Spectacles-Sample](https://github.com/Snapchat/Spectacles-Sample) |
| `global.touchSystem.touchBlocking` و `enableTouchBlockingException("TouchTypeSwipe", true)` | [توثيق Lens Studio](https://docs.lensstudio.com/develop/foundation/scripting/touch-input)، و Spectacles-Sample (commit `6afd40c`): `DJ Specs/Assets/DJRemote/Scripts/Behavior.js` سطر 2021 و 2027 |

التوثيق ما يقول صراحة إن `TapEvent` يستمر يوصل للفلتر مع `touchBlocking`، بس انجرب في Preview والكيبورد يكتب عادي.

علامة ٪ نص مستقل (`PercentSign`)، لأن Lens Studio يحطها على يمين الرقم لو كانت معه في نفس النص.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/ak
node tools/test.cjs /tmp/ak                       # النتيجة + الفلتر نفسه على Lens Studio وهمي
python3 tools/check_font.py                       # الخط فيه كل الحروف
node tools/preview.cjs /tmp/ak                    # preview/screens.png + قياس عرض النصوص
```
تحتاج `playwright` و `fonttools`.
`tools/make_assets.cjs` يرسم الصور، ويكتب فوق `preview/screens.png`، فشغّل `preview.cjs` بعده.
