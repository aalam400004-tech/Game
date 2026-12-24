# ✍️ توقيع باسمك (signature)

تكتب اسمك، والقلم يوقّعه لك على ورقة، ثم الذيل. بعدها تعليق خفيف وثلاثة أشكال: السريع، الفخم، العريض، وزر «اسم جديد». يفتح بالإنجليزي، وزر اللغة يحوّل للعربي.

![الشاشات](preview/screens.png)

> الصور محاكاة من نفس كود الفلتر (الوجه مرسوم). انجرب في Preview داخل Lens Studio 5.26 ونجح. **الجوال والصوت لسا ما تأكدوا.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `SignMyName`.
2. من مجلد `Assets` اسحب المجلدات الأربعة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio` و `Fonts`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← **Scene Object**، وسمّه `SignMyName`. من **Inspector** ← **Add Component** ← `SignMyName`.
5. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Font** | اسحب `QamoosTajawal-ExtraBold` |
| Arabic Fallback | مطفي. فعّله بس لو الاسم العربي في الخانة طلع مقطع أو بالمقلوب (ما له علاقة بالتوقيع) |
| Demo | مطفي. يكتب ويوقّع لحاله، للتجربة وتسجيل فيديو المعاينة بس |

6. **Preview:** شغّل **Demo** أول وتأكد إن القلم يكتب والأشكال تتغير. بعدها طفّه واكتب بالماوس.
7. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب على الجوال
- رأس الريشة على الخط بالضبط وقت الكتابة، والحركة ناعمة ما تقطّع.
- الحبر كحلي على ورقة كريمي، وما حوله إطار أو مربع.
- الأزرار تنضغط بسهولة، خصوصاً العربي، وآخر سطر مو تحت أزرار سناب.
- اكتب بسرعة: كل الحروف تنكتب، والكاميرا ما تنقلب.
- غيّر الشكل والقلم يكتب: يبدأ من ورقة نظيفة.
- «وقّع لي» والخانة فاضية: الخانة تهتز وما ينتقل.
- كرر «اسم جديد» ثم توقيع عشر مرات: الفلتر ما يعلّق ولا يثقل.
- اسم من 12 حرف، واسمين بينهم مسافة.

الأيقونة: `preview/icon.png` (معتمدة).

## أشياء سهل تغييرها ✏️
- سرعة القلم: `FIRST_WRITE` (أول مرة) و `NEXT_WRITE` (تغيير الشكل) في `SignMyName.ts`، بالثواني.
- لغة البداية: `lang` في `NameEntry.ts`.
- أماكن الأشياء: `Layout.ts`. لون الحبر: `INK_COLOR` في `Ink.ts`.
- الكلام والتعليقات: `WORDS` في `tools/make_ui.cjs`، ثم شغّله عشان تنرسم من جديد.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui، والخط...` | وحدة من الخانتين فاضية |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |
| الاسم في الخانة مقطع أو مقلوب | فعّل **Arabic Fallback** |
| القلم يتحرك والورقة فاضية | صوّر الـ Logger وأرسله للمبرمج |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| `ProceduralTextureProvider.createWithFormat` و `setPixels` و `TextureFormat.RGBA8Unorm` (الحبر) | `StudioLib.d.ts` من Lens Studio، ومجرّب في Preview في «طيّر خويك» مع الشفافية |
| `touchSystem.touchBlocking` و `enableTouchBlockingException("TouchTypeSwipe", true)` | [توثيق Lens Studio](https://docs.lensstudio.com/develop/foundation/scripting/touch-input)، ومجرّب في «عقد الخوّة» |
| `Component.Text`، `TapEvent`، `requireAsset`، `AudioComponent`، `ScreenTransform.anchors`، `Image` | `Bloom Name` (منشور) |

`setPixels` على جزء من الصورة كل لقطة: مجرّب في Preview. ⚠️ ما تأكدت سرعته على الجوال.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/sg
node tools/test.cjs /tmp/sg                       # الكتابة والقلم والفلتر نفسه على Lens Studio وهمي
node tools/preview.cjs /tmp/sg                    # preview/screens.png
node tools/make_ui.cjs /tmp/sg/Assets/Scripts     # الكيبوردات والأزرار والتعليقات والورقة والقلم
```
يحتاج `playwright`.
