# ✏️ رسمتك تمشي (doodle-walks)

ارسم أي شي بإصبعك، يطلع له عيون ورجلين، يمشي، ينط على راسك ويرقص. بدون كلام.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الشخص مرسوم، والخطوط الحمراء = حدود المنطقة الآمنة). **اشتغل في Preview داخل Lens Studio 5.26، وسامر جربه على جواله وقال «اكملو ممتاز».**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `DoodleWalks`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. اضغط **+** ← **Scene Object**، وسمّه `DoodleWalks`. من **Inspector** ← **Add Component** ← `DoodleWalks`.
6. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Head** | اسحب `Head Binding` |

7. **Preview:** اختر فيديو فيه وجه. الرسم بالماوس.
8. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب
- **أهم شي:** الخط يلحق الإصبع بدون تقطيع، وحوله حافة بيضا، ومو مقلوب.
- اليد تعلّم في البداية، وتختفي مع أول لمسة.
- السلة تمسح، والألوان الأربعة تتبدل.
- ✓ تشغّل الرسمة، أو تشتغل لحالها بعد ثانيتين من رفع الإصبع. أي لمسة قبلها توقف العد.
- نقطة صغيرة ما تكفي: ✓ يبقى رمادي.
- تمشي يسار، تلف، وتنط على الراس. رجولها على الشعر مو طايرة ولا داخل الجبهة، وتلحق الراس لو تحرك.
- لو طلع الوجه من الشاشة، أو قرب الراس من فوق، ترقص على الأرض. ولو رجع، تنط له.
- زر القلم يرجع للرسم من جديد.
- ضغطتين على الشاشة ما تقلب الكاميرا. والسحب للفلاتر الثانية يرجع بعد ما تشتغل الرسمة.
- الأصوات السبعة، وحجم الفلتر، وFPS وقت الرسم ووقت الرقص.

## أرقام الضبط
- مكان الأقدام فوق الراس: `HAIR` في `DoodleWalks.ts` (أكبر = أعلى).
- الحجم على الراس وأقل حجم وأعلى مكان: `FACE` و `LEAST` و `TOP` أول `Show.ts`.
- وقت الانتظار قبل ما تشتغل لحالها: `QUIET` في `DoodleWalks.ts`.
- لو الرسم بطيء: `DRAW.pixel` من 2 إلى 3 في `Layout.ts`.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui، و Head Binding...` | خانة فاضية، أو Head Binding مو تحت Camera Object |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| `ProceduralTextureProvider.createWithFormat` و `setPixels` (الصف الأول تحت) | `StudioLib.d.ts`، ومجرّبة في Preview في فلتر التوقيع |
| `TouchStartEvent` و `TouchMoveEvent` و `TouchEndEvent` | مجرّبة على الجوال في «طيّر خويك» |
| `Head.onLandmarksUpdate`: 93 نقطة على الوجه | [توثيق Face Landmark](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark)، ومجرّبة في «مسبحة» |
| `camera.worldSpaceToScreenSpace` مع Head Binding | مجرّبة في «ارسم بخشمك» |
| `requireAsset` و `AudioComponent` و `ScreenTransform` و `touchBlocking` | مجرّبة في الفلاتر السابقة |

⚠️ ما تأكد بند بند على الجوال: رقم FPS، والأصوات، وإن ضغطتين ما تقلب الكاميرا.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/ts
node tools/test.cjs /tmp/ts       # القلم + العرض + الفلتر نفسه على Lens Studio وهمي
node tools/test_rig.cjs /tmp/ts/Assets/Scripts/Rig.js # العيون والرجلين
node tools/preview.cjs /tmp/ts    # preview/screens.png
node tools/make_assets.cjs        # الصور والأيقونة و Layout.ts
python3 tools/make_left.py        # الجزمة اليسار، بعد make_assets
python3 tools/make_audio.py       # الأصوات
```
يحتاج `playwright` و `Pillow`. خطة التصميم في `DESIGN.md`.
