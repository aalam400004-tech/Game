# 💐 Bloom Name (name-bouquet)

تكتب اسم، وكل حرف له وردة تدخل الباقة. بعدها تختار لون الفيونكة، وتطلع لك الباقة وعليها شريط بالاسم. يفتح بالإنجليزي، وزر اللغة يحوّل للعربي.

![إنجليزي](preview/screens.png)
![عربي](preview/screens_ar.png)

> الصور محاكاة من نفس كود الفلتر (الوجه مرسوم). **ما انجرب داخل Lens Studio للحين.** وردة كل حرف: `preview/flowers_en.png` و `flowers_ar.png`.

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `BloomName`.
2. من مجلد `Assets` اسحب المجلدات الأربعة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio` و `Fonts`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← **Scene Object**، وسمّه `BloomName`. من **Inspector** ← **Add Component** ← `BloomName`.
5. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Font** | اسحب `QamoosTajawal-ExtraBold` |
| Arabic Fallback | مطفي. فعّله بس لو الحروف العربية طلعت مقطعة أو بالمقلوب |
| Text Scale | خلها `1`. كبّرها أو صغّرها لو الاسم مو مناسب |
| Demo | مطفي. يكتب اسم ويكمل لحاله، للتجربة وتسجيل فيديو المعاينة بس |

6. **Preview:** شغّل **Demo** أول وتأكد إن الباقة والفيونكة والخلفيات تطلع. بعدها طفّه واكتب بالماوس.
7. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب على الجوال
- الورد يميل يمين ويسار مثل الصور، وكل السيقان تتجمع عند الفيونكة.
- الحروف تنضغط بسهولة، خصوصاً العربي لأن أزراره أصغر، وآخر سطر مو تحت أزرار سناب.
- اضغط «تم» أو زر الإعادة مرتين بسرعة: ما يتغير شي زيادة في الشاشة اللي بعدها.
- اكتب بسرعة: كل الحروف تنكتب، والكاميرا ما تنقلب.
- الاسم العربي متصل ومن اليمين لليسار، وحد الاسم الغامق واضح فوق الكاميرا.
- الخلفية الملونة تغطي الشاشة كلها بدون حواف.
- الفلتر ما يعلّق مع اسم 10 حروف.
- اسحب الشاشة يمين ويسار: سناب يستجيب عادي.

## أشياء سهل تغييرها ✏️
كلها أول `Assets/Scripts/Layout.ts`:
- `BOUQUET`: مكان الباقة وحجمها في كل شاشة (`type` الكتابة، `bow` الفيونكة، `done` الأخيرة). `y` أكبر = أنزل، و `scale` أصغر = أصغر.
- `BACKGROUNDS`: الخلفيات بالترتيب. `""` = الكاميرا. زيد أو احذف أي لون.

لغة البداية: `lang` في `NameEntry.ts` (`"en"` أو `"ar"`). سماكة حد الاسم: `OUTLINE` في `BloomName.ts`.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui، والخط...` | وحدة من الخانتين فاضية |
| `ما لقيت ...png` | المجلدات مو جنب بعض أو تغيّر اسمها |
| الحروف العربية مقطعة أو مقلوبة | فعّل **Arabic Fallback** |
| الاسم كبير أو صغير | غيّر **Text Scale** (مثلاً `1.2` أو `0.85`) |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| `ScreenTransform.rotation` مع `quat.angleAxis` (ميلان الورد) | [Spectacles-Sample](https://github.com/Snapchat/Spectacles-Sample): `BLE Playground/Assets/Scripts/Helpers/RotateScreenTransform.ts`، و `StudioLib.d.ts` من Lens Studio |
| `Text.outlineSettings` (`enabled`، `size` من 0 إلى 1، `fill.color`) | `StudioLib.d.ts`، و Spectacles-Sample: `High Five/Assets/HighFive/Scripts/Utils/SharedFunctions.ts` |
| `touchSystem.touchBlocking` و `enableTouchBlockingException("TouchTypeSwipe", true)` | [توثيق Lens Studio](https://docs.lensstudio.com/develop/foundation/scripting/touch-input)، ومجرّب في «عقد الخوّة» |
| `Component.Text`، `TapEvent`، `requireAsset`، `AudioComponent`، `ScreenTransform.anchors`، `Image` | جدول `snap-lens/face-band/README.md` و `ismak-fil-qamoos/Assets/Scripts/DictionaryLens.ts` (منشورين) |

⚠️ يتأكد في Preview: اتجاه ميلان الورد، وسماكة حد الاسم (`OUTLINE = 0.5` رقم تقديري)، واختفاء التلميح بالتدريج.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/bn
node tools/test.cjs /tmp/bn                         # الكتابة + الفلتر نفسه على Lens Studio وهمي
python3 tools/check_font.py                         # الخط فيه كل الحروف
node tools/preview.cjs /tmp/bn                      # preview/screens*.png + قياس عرض النصوص
node tools/make_assets.cjs /tmp/bn/Assets/Scripts   # الصور والأيقونة وورد الحروف
```
يحتاج `playwright` و `fonttools`.
