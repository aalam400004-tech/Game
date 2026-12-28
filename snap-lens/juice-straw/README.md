# 🧃 شفاطة العصير (juice-straw)

شفاطة تتحرك فوق علبة عصير، اضغط لما تصير فوق الفتحة. صح: تشرب العصير. غلط: العصير يرش على وجهك. بدون كلام.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الشخص مرسوم، والخطوط الحمراء = حدود المنطقة الآمنة). **اشتغل في Preview داخل Lens Studio 5.26، وسامر جربه على جواله وقال «ممتاز اكمل».**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `JuiceStraw`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. اضغط **+** ← **Scene Object**، وسمّه `JuiceStraw`. من **Inspector** ← **Add Component** ← `JuiceStraw`.
6. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Head** | اسحب `Head Binding` |

7. **Preview:** اختر فيديو فيه وجه، والضغط بالماوس بأي مكان.
8. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب
- **أهم شي:** وقت الشرب طرف الشفاطة عند الفم، والعلبة تحت الذقن، حتى لو الوجه قريب.
- البقع ما تغطي العيون ولا الفم، وتلف مع الراس.
- الضغطة تنحسب صح لما الشفاطة فوق الفتحة، والصعوبة مناسبة للإصبع.
- بعد كل علبة تتغير النكهة وتزيد السرعة، ومن خامس نجاح تثبت.
- بعد الغلط، الضغطة ما تعيد إلا لما تطلع اليد وعلامة ✗.
- **حجم العلبة (28-12):** بدّل بين الكاميرا الأمامية والخلفية عدة مرات، قبل الضغط وبعده وفي نص الشرب. بدون وجه، العلبة ترجع كبيرة خلال ثانية. ومع الوجه القريب تصغر لين 0.8 بس.
- بدون وجه: العلبة تنعصر في مكانها، وبقعتين على الشاشة بس.
- ضغطتين على الشاشة ما تقلب الكاميرا. والأصوات الستة، وحجم الفلتر.

## أرقام الضبط
- الصعوبة: `HIT` (أكبر = أسهل) و `SPEED` في `Rules.ts`. والتوقيت `TIME` في نفس الملف.
- أصغر حجم للعلبة: `SMALLEST` في `Rules.ts`.
- نقاط الوجه: `POINTS` أول `Face.ts` (تأكدنا منها في Preview). ولو ما وصلت، البديل `HEAD` من Head Binding.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui، و Head Binding...` | خانة فاضية، أو Head Binding مو تحت Camera Object |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| `CameraFrontEvent` و `CameraBackEvent`: تبديل الكاميرا | `StudioLib.d.ts` |
| `Head.onLandmarksUpdate`: 93 نقطة على الوجه | [توثيق Face Landmark](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark)، ومجرّبة في «مسبحة» و «رسمتك تمشي» |
| `camera.worldSpaceToScreenSpace` مع Head Binding | مجرّبة في «ارسم بخشمك» |
| `TouchStartEvent` | مجرّبة على الجوال في «طيّر خويك» |
| `requireAsset` و `AudioComponent` و `ScreenTransform` و `touchBlocking` | مجرّبة في الفلاتر السابقة |

⚠️ ما تأكد بند بند على الجوال: صعوبة السرعة بالإصبع، والأصوات.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/ts
node tools/test.cjs /tmp/ts       # الفلتر نفسه على Lens Studio وهمي، وشروط الوجه الثلاثة
node tools/test_rules.cjs /tmp/ts/Assets/Scripts/Rules.js
node tools/preview.cjs /tmp/ts    # preview/screens.png
node tools/make_assets.cjs        # الصور والأيقونة و Layout.ts
python3 tools/make_flips.py       # الصور المعكوسة، بعد make_assets
python3 tools/make_audio.py       # الأصوات
```
يحتاج `playwright` و `Pillow`. خطة التصميم في `DESIGN.md`.
