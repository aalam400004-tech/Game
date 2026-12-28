# 🏔️ Face Climber (المتسلق)

وحش صغير يتسلق وجهك من الذقن لقمة ثلج فوق راسك، وأنت توجهه بلف وجهك يمين ويسار. كل وجه 100 متر، والهدف 1000. بدون كلام.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الشخص مرسوم، والخطوط الحمراء = حدود المنطقة الآمنة). اشتغل في Preview داخل Lens Studio 5.26 (28-12) بسرعة 30 إطار، قبل إضافة لف الوجه. **الجوال باقي.** الشكل المطلوب في `preview/film.mp4`.

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `FaceClimber`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. اضغط **+** ← **Scene Object**، وسمّه `FaceClimber`. من **Inspector** ← **Add Component** ← `FaceClimber`.
6. عبّ الخانات: **Ui** ← اسحب `UI`، و **Head** ← اسحب `Head Binding`، و **Numbers** ← خلها مقفلة (تنفتح للتجربة بس، تكتب FPS وحالة اللعبة).
7. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب
1. **قمة الثلج** على وجه حقيقي: تثبت مع اللف والميلان؟ تغطي الشعر بشكل مقبول؟ وما تنزل على العيون؟
2. المتسلق والنحلة ما يوقفون فوق العين.
3. الراس قريب من أعلى الشاشة: القمة تنزل وتبقى داخل الصورة.
4. افتح فمك وهو عنده: ياكله ويطلعه.
5. FPS و `LOW` مع Numbers، خصوصا عند 1000.
6. اقلب الكاميرا وارجع، وغطّ وجهك وارجع: يكمل من نفس المكان.
7. الرقم القياسي يبقى بعد ما تقفل الفلتر، والأصوات كلها (ما أحد سمعها للحين).

## أرقام الضبط
- التحكم والصعوبة في `Rules.ts`: `LEAN` و `TOUCH` و `PACE`. السرعة جربها سامر على الجوال: مناسبة.
- القمة مع لف الوجه: `BACK` في `Rules.ts` (1.1 تقديري). إذا القمة تمشي مع اتجاه اللف كبّره، وإذا تمشي عكسه صغّره.
- مكان القمة: `CAP` في `Layout.ts`. الملف مولّد، والتعديل من المصمم.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui...` | خانة فاضية، أو Head Binding مو تحت Camera Object |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |
| المتسلق مختفي والأرقام باقية | الوجه مو باين للكاميرا. يكمل لما يرجع |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| `Head.onLandmarksUpdate`: 93 نقطة على الوجه | [Face Landmark](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark)، ومجرّبة في الفلاتر السابقة |
| `touchBlocking` | [Touch Input](https://docs.lensstudio.com/develop/foundation/scripting/touch-input)، ومجرّبة في الفلاتر السابقة |
| `CameraFrontEvent` و `CameraBackEvent` | `StudioLib.d.ts`، ومجرّبة في Juice Straw |
| الرقم القياسي: `persistentStorageSystem.store` | `StudioLib.d.ts`، ومجرّب في الفلاتر السابقة |
| `requireAsset` و `AudioComponent` و `ScreenTransform` | مجرّبة في الفلاتر السابقة |

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/fc
node tools/test.cjs /tmp/fc       # الفلتر نفسه على Lens Studio وهمي
node tools/test_rules.cjs /tmp/fc/Assets/Scripts/Rules.js
node tools/preview.cjs /tmp/fc    # preview/screens.png
```
خطة التصميم وترتيب توليد الصور والأصوات في `DESIGN.md`.
