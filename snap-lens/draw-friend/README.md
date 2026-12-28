# ✏️ Draw Your Friend (ارسم خويك)

ترسم على وجه خويك بإصبعك، وكل خط يصحى: العين ترمش معه، والفم يتكلم معه. ورقة جنب راسه عليها نفس الرسمة وهي حية. بعد 12 ثانية تطلع نسبة الشبه، وبعدها يرسمك هو، وتطلع الرسمتين جنب بعض والتاج على الأقرب.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الشخص مرسوم، والخطوط الحمراء = حدود المنطقة الآمنة). النسخة الكاملة اشتغلت في Preview على ويندوز (بعدها خففنا شغل الورقتين عشان السرعة، وهذا التعديل ما انجرب هناك للحين). وعلى الجوال انجربت نسخة التجربة بس.

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `DrawYourFriend`. (مشروع جديد، مو مشروع التجربة.)
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. في **Asset Browser** اضغط **+** ← `Face Mesh`. لا تحطه في المشهد.
6. في **Scene Hierarchy** اضغط **+** ← **Scene Object**، وسمّه `DrawFriend`. من **Inspector** ← **Add Component** ← `DrawFriend`.
7. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Head** | اسحب `Head Binding` |
| **Face Mesh** | اسحب `Face Mesh` من Asset Browser |
| **Numbers** | خله بدون صح. الصح للتجربة بس: يكتب الأرقام على الشاشة. **شيله قبل النشر** |

8. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### في Preview
1. قبل أول خط: يد ترسم حول العين وقلم تحت، **وما فيه ورقة ولا كلام**.
2. ارسم وجه كامل بالماوس: الألوان نفس الصورة فوق، وخطوط الورقة شمعية. لو طلعت الألوان غلط أو مخططة: صوّر لنا.
3. حط صح على **Numbers** وشف `FPS` (الحين / أقل رقم) في النهاية والورقتين مع بعض.
4. اضغط بعد النتيجة وارسم مرة ثانية: تطلع الورقتين والتاج على الأعلى.

### على الجوال
1. الكاميرا **الخلفية** على شخص: ارسم وجهه كامل. الأصوات واضحة؟ وصوت القلم يوقف لما يوقف إصبعك؟
2. اضغط بعد النتيجة، **اقلب الكاميرا** من زر سناب، وخله يرسمك: تطلع الرسمتين جنب بعض؟ (لو سناب يعيد تشغيل الفلتر، الرسمة الأولى محفوظة دقيقة ونص وترجع.)
3. يميل ويلف راسه ويتكلم: الخطوط لاصقة، والورقة تتحرك معه؟

## أرقام الضبط
- الرمش والابتسامة: `FEEL` في `Face.ts`. الرمش ضعيف نزّل ثاني رقم في `blink`، والعين تغمض مع الابتسامة كبّر أول رقم.
- الأماكن والألوان والسماكات: `Layout.ts`. لو تغيّر لون، شغّل `python3 tools/make_palette.py`.
- الوقت والحركة: `PLAY` في `Rules.ts`. مدة حفظ الرسمة: `FRESH` في `DrawFriend.ts`.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui...` | خانة فاضية |
| `ما لقيت ...` | مجلد ناقص أو تغيّر اسمه |
| الورقة تطلع والخطوط لا | حط صح على **Numbers** وصوّر `CORNERS` |
| ما تطلع اليد | الوجه مو باين. الوقت يوقف وينتظر |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| `MeshBuilder` و `RenderMeshVisual` (الخطوط) | [Procedural Mesh](https://docs.lensstudio.com/develop/foundation/lens-studio-workflow/scene-set-up/procedural-mesh) و [MeshBuilder](https://docs.lensstudio.com/api/lens-scripting/MeshBuilder). مجرّبة في نسخة التجربة |
| `ScreenTransform.localPointToWorldPoint` | `StudioLib.d.ts`، ومجرّبة في نسخة التجربة |
| `onExpressionWeightsUpdate` | [Face Expressions](https://docs.lensstudio.com/develop/capabilities/ar/face/face-expressions)، ومجرّبة في Stay Awake |
| `Head.onLandmarksUpdate`: 93 نقطة على الوجه | [Face Landmark](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark)، ومجرّبة في الفلاتر السابقة |
| `TouchStartEvent` و `TouchMoveEvent` و `TouchEndEvent` و `touchBlocking` | [Touch Input](https://docs.lensstudio.com/develop/foundation/scripting/touch-input)، ومجرّبة في Doodle Walks |
| `CameraFrontEvent` و `CameraBackEvent` | `StudioLib.d.ts`، ومجرّبة في Juice Straw |
| `persistentStorageSystem.store` (أعلى نسبة وآخر رسمة) | `StudioLib.d.ts`. `getInt` مجرّبة في فلاتر سابقة |
| `AudioComponent.play(-1)` و `LowLatency` | `StudioLib.d.ts`، ومجرّبة في فلاتر سابقة |

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/df
node tools/test.cjs /tmp/df       # الفلتر نفسه على Lens Studio وهمي
node tools/test_rules.cjs /tmp/df/Assets/Scripts/Rules.js
python3 tools/make_palette.py      # Assets/Textures/palette.png من ألوان Layout.ts
node tools/preview.cjs /tmp/df    # preview/screens.png
```
`make_assets.cjs` يطلّع بعد `crayon` و `pupil` و `cheek` و `tongue`: ما نستخدمها (صارت في `palette.png`)، احذفها من `Assets/Textures`.

خطة التصميم في `DESIGN.md`.
