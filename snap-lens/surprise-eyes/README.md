# 😳 عيون الدهشة (surprise-eyes)

ارفع حواجبك فتكبر عيونك ويصغر فمك، ونزلها فيرجع وجهك بنطة. بدون كلام ولا ضغط.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الشخص مرسوم، والخطوط الحمراء = حدود المنطقة الآمنة). قراءة الحواجب وقوة التكبير مقاسة في Preview داخل Lens Studio 5.26. **الفلتر الكامل ما انجرب داخل Lens Studio ولا على الجوال للحين.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `SurpriseEyes`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. في **Asset Browser** اضغط **+** ← `Face Mesh`. لا تحطه في المشهد.
6. في **Scene Hierarchy** اضغط **+** ← **Scene Object**، وسمّه `SurpriseEyes`. من **Inspector** ← **Add Component** ← `SurpriseEyes`.
7. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Head** | اسحب `Head Binding` |
| **Face Mesh** | اسحب `Face Mesh` من Asset Browser |
| **Numbers** | خلها مقفلة. تنفتح للتجربة بس، تكتب قراءة الحواجب على الشاشة |

8. **Preview:** اختر فيديو شخص يرفع حواجبه.
9. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب
- **أهم شي:** الحواجب تنقرا مع النظارات وبدونها، ومع غرة، وبإضاءة ضعيفة.
- وأنت ساكت: الوجه طبيعي تمامًا، وما يشتغل لحاله.
- العيون تكبر مع الحواجب لحظة بلحظة، والفم يصغر، والذقن ما يتشوه.
- لو ثبتّ أكثر من نص ثانية: العيون ترجف وتطلع الخطوط حول الراس.
- لما تنزل الحواجب يرجع الوجه بنطة.
- الوجه الأصفر تحت الذقن، ويختفي بعد أول مرة.
- لو طلع الوجه ورجع: يشتغل من جديد عادي.
- الأصوات مسموعة وما تزعج، وحجم الفلتر، وFPS.

## أرقام الضبط
- سهولة الحواجب: `BROW` أول `Rules.ts`. ما توصل للآخر بسهولة: نزّل `span`. تشتغل لحالها: كبّر `dead`. لو ثبّتها مرفوعة أكثر من 8 ثواني (`longest`) يرجع الوجه طبيعي بهدوء.
- حجم العيون والفم وأعلى الراس: `LOOK`، وحجم كل دائرة: `REACH`. في `LOOK` الرقم 1 يعني بدون تغيير.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui، و Head Binding...` | خانة فاضية، أو Head Binding مو تحت Camera Object |
| `خانة Face Mesh فاضية` | اسحب Face Mesh. بدونها الفلتر يشتغل من نقاط الوجه |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| `onExpressionWeightsUpdate` و `BrowsUpLeft` و `BrowsUpRight` | [FaceRenderObjectProvider](https://docs.lensstudio.com/api/lens-scripting/FaceRenderObjectProvider) و [Expressions](https://docs.lensstudio.com/api/lens-scripting/Expressions)، ومقاسة في Preview: ساكت 0.18، ومرفوعة 0.41 إلى 0.54 |
| `LiquifyVisual` | [LiquifyVisual](https://docs.lensstudio.com/api/lens-scripting/LiquifyVisual). المستند ما يذكر المدى، فقسناه في Preview: 1 بدون تغيير، وأكثر يكبر، وأقل يصغر |
| `Head.onLandmarksUpdate`: 93 نقطة على الوجه | [توثيق Face Landmark](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark)، ومجرّبة في «شفاطة العصير» |
| `Camera.screenSpaceToWorldSpace` | `StudioLib.d.ts`، ومجرّبة في Preview في تجربة الحواجب |
| `requireAsset` و `AudioComponent` و `ScreenTransform` | مجرّبة في الفلاتر السابقة |

⚠️ ما تأكد: النظارات، والأصوات، والسرعة على الجوال.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/ts
node tools/test.cjs /tmp/ts       # الفلتر نفسه على Lens Studio وهمي
node tools/test_rules.cjs /tmp/ts/Assets/Scripts/Rules.js
node tools/preview.cjs /tmp/ts    # preview/screens.png
python3 tools/make_audio.py && node tools/make_assets.cjs   # الأصوات والصور والأيقونة و Layout.ts
```
يحتاج `playwright` و `ffmpeg`. خطة التصميم في `DESIGN.md`.
