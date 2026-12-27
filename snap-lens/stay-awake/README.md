# 😴 لا تنام! (stay-awake)

النعاس يزيد، وترفع حواجبك عشان تصحى لين تطلع الشمس. إذا غمضت أو امتلى العداد تنحفظ صورتك، وينرسم عليها نظارة وشنب. جولة 13 ثانية، بدون كلام.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الشخص مرسوم، والخطوط الحمراء = حدود المنطقة الآمنة). الفلتر الكامل اشتغل في Preview داخل Lens Studio 5.26: الخسارة والصورة، والفوز، وزر الإعادة. **على الجوال انجربت قراءة العين والصورة بس.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `StayAwake`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. في **Asset Browser** اضغط **+** ← `Face Mesh`. لا تحطه في المشهد.
6. في **Scene Hierarchy** اضغط **+** ← **Scene Object**، وسمّه `StayAwake`. من **Inspector** ← **Add Component** ← `StayAwake`.
7. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Head** | اسحب `Head Binding` |
| **Face Mesh** | اسحب `Face Mesh` من Asset Browser |
| **Camera Tex** | اختر `Device Camera Texture` |
| **Numbers** | خلها مقفلة. تنفتح للتجربة بس، تكتب قراءة العيون والحواجب على الشاشة |

8. **Preview:** اختر فيديو شخص يرفع حواجبه ويرمش.
9. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب
- **أهم شي:** الرمشة العادية ما تخسّر، والغمض أكثر من نص ثانية يخسّر. مع النظارات وبدونها، ومع عيون ضيقة.
- كل رفعة حواجب تنزل العداد مرة وحدة، والتثبيت على الرفع ما ينفع.
- الصورة معدولة وما هي ممطوطة، وتبقى نفسها لما تصغر وتدخل الإطار.
- النظارة على العيون، والشنب فوق الشفايف وما يغطيها، حتى لو الراس مايل.
- لو طلع الوجه وقت اللعب: الجولة تنتظر واللحن يوقف، ويكملون لما يرجع.
- الزر الأخضر بس هو اللي ينضغط، والضغط مرتين ما يقلب الكاميرا.
- عشر جولات ورا بعض: ما يعلّق. والأصوات، و FPS.

## أرقام الضبط
كلها أول `Assets/Scripts/Rules.ts`:
- الرمشة العادية تخسّر: كبّر `EYES.asleep`. ما يحس بالغمض: نزّل `EYES.shut`.
- رفع الحواجب ما ينحسب: نزّل `BROW.span`. ينحسب لحاله: كبّر `BROW.dead`.
- الصعوبة: `ROUND`. أوقات الرسم على الصورة: `LOST`.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui...` | فيه خانة فاضية |
| `خانة Camera Tex فاضية` أو `copyFrame` | حط Device Camera Texture في الخانة. بدونها الرسم يطلع على الكاميرا نفسها بدون إطار |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| `onExpressionWeightsUpdate` و `EyeBlinkLeft` و `EyeBlinkRight` و `BrowsUpLeft` و `BrowsUpRight` | [Face Expressions](https://docs.lensstudio.com/develop/capabilities/ar/face/face-expressions). الحواجب مجرّبة على الجوال في «عيون الدهشة» |
| `Texture.copyFrame` (تثبيت الصورة) | [Texture](https://docs.lensstudio.com/api/lens-scripting/Texture) |
| `createFromTexture` و `getPixels` و `createWithFormat` و `setPixels` (قص الصورة) | `StudioLib.d.ts`، ومجرّبة على الجوال في «طيّر خويك» |
| `Head.onLandmarksUpdate`: 93 نقطة على الوجه | [Face Landmark](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark)، ومجرّبة في «شفاطة العصير» |
| `touchBlocking` و `TouchStartEvent` و `requireAsset` و `AudioComponent` | مجرّبة في الفلاتر السابقة |

`copyFrame` والقص: الصورة تطلع معدولة وغير ممطوطة في Preview (26-12).

⚠️ ما تأكد: الجولة كاملة على الجوال، والغمض مع النظر لتحت، والأصوات.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/sa
node tools/test.cjs /tmp/sa       # الفلتر نفسه على Lens Studio وهمي
node tools/test_rules.cjs /tmp/sa/Assets/Scripts/Rules.js
node tools/preview.cjs /tmp/sa    # preview/screens.png
python3 tools/make_audio.py && node tools/make_assets.cjs   # الأصوات والصور والأيقونة والفيلم و Layout.ts
```
يحتاج `playwright` و `ffmpeg`. خطة التصميم في `DESIGN.md`، وتجربة قراءة العين في `tools/eye-test/`.
