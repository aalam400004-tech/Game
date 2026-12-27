# 🍡 مارشميلو (marshmallow)

ترمي حلاوة بسحبة إصبع لفمك المفتوح، أو لفم خويك إذا طلع بالكادر. 5 رميات ونتيجة بالرقم والنجوم، واللي تخيب تلصق على الوجه لآخر الجولة. بدون كلام.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الأشخاص مرسومين، والخطوط الحمراء = حدود المنطقة الآمنة). الفلتر اشتغل في Preview داخل Lens Studio 5.26 بوجه وبوجهين. **الجوال باقي.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `Marshmallow`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته. الوجه الثاني السكربت يسويه لحاله.
5. في **Scene Hierarchy** اضغط **+** ← **Scene Object**، وسمّه `Marshmallow`. من **Inspector** ← **Add Component** ← `Marshmallow`.
6. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Head** | اسحب `Head Binding` |
| **Numbers** | خلها مقفلة. تنفتح للتجربة بس، تكتب معلومات الوجهين على الشاشة |

7. **Preview:** اختر فيديو وجه يفتح فمه، وبعده فيديو فيه شخصين.
8. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب
- **أهم شي:** وجهين بالكاميرا الخلفية على الجوال. الحلاوة تدخل فم الثاني، وتلصق عليه هو لو فمه مقفول.
- السحبة ما تقلب الكاميرا ولا تغيّر الفلتر.
- الحلاوة توصل مكان النقط. أول رميتين المسار كامل، وبعدها أول 3 نقط بس.
- الفم المفتوح شوي ينحسب مفتوح، والكلام العادي ما يهم.
- اللي تلصق ما تغطي العيون ولا الفم، وتمشي مع الوجه ومع ميلانه.
- بدون أي وجه: ما ترمي، ويطلع الوجه الأصفر.
- سحبة لتحت أو قصيرة: تنلغي وما تنحسب.
- النتيجة بعد الخامسة، والزر الأخضر يبدأ من جديد.
- الأصوات، وحجم الفلتر، و FPS.

## أرقام الضبط
- الفم ما ينحسب مفتوح: نزّل `OPEN` أول `Mouth.ts`. ينحسب مفتوح وهو مقفول: كبّره. الرقم مقابله `GAP` لما تشغّل Numbers.
- الصعوبة: `CATCH` في `Rules.ts` (أكبر = أسهل)، وسرعة السحبة `DRAG.gain`، والأوقات `TIME`.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui...` | خانة فاضية، أو Head Binding مو تحت Camera Object |
| `الوجه الثاني ما اشتغل` | الفلتر يكمل بوجه واحد. بلّغ المبرمج |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| وجهين: `Head.faceIndex` و `faceIndex` في أحداث الوجه | [Multiple Faces](https://docs.lensstudio.com/develop/capabilities/ar/face/working-with-multiple-faces) و `StudioLib.d.ts` |
| `Head.onLandmarksUpdate`: 93 نقطة على الوجه، ومنها فتحة الفم | [Face Landmark](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark)، ومجرّبة في «شفاطة العصير» |
| `MouthOpenedEvent` و `MouthClosedEvent` (في أرقام التجربة بس) | [MouthOpenedEvent](https://docs.lensstudio.com/api/lens-scripting/MouthOpenedEvent) |
| `TouchStartEvent` و `TouchMoveEvent` و `TouchEndEvent` و `touchBlocking` | [Touch Input](https://docs.lensstudio.com/develop/foundation/scripting/touch-input)، ومجرّبة على الجوال في «رسمتك تمشي» |
| `requireAsset` و `AudioComponent` و `ScreenTransform` | مجرّبة في الفلاتر السابقة |

الوجه الثاني وفتحة الفم اشتغلوا في Preview (27-12): الفم المقفول 0 إلى .03، والابتسامة بأسنان .12 إلى .19، والمفتوح .21 إلى .41.

⚠️ ما تأكد: الوجه الثاني على الجوال، ولو طلع الأول هل ينتقل الترتيب للثاني، والأصوات.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/mm
node tools/test.cjs /tmp/mm       # الفلتر نفسه على Lens Studio وهمي، بوجه وبوجهين
node tools/test_rules.cjs /tmp/mm/Assets/Scripts/Rules.js
node tools/preview.cjs /tmp/mm    # preview/screens.png
python3 tools/make_audio.py && node tools/make_assets.cjs   # الأصوات والصور والأيقونة والفيلم و Layout.ts
```
يحتاج `playwright` و `ffmpeg`. خطة التصميم في `DESIGN.md`.
