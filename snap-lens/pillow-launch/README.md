# 🛌 Pillow Launch (طيّر خويك)

وجّه الكاميرا على خويك، اسحب المخدة لفوق بسرعة، ويطير راسه الحقيقي فوق البيوت والجمال، ويطلع كم متر طار. لو لحالك، صوّر وجهك. **بدون أي كلام.** المجلد: `pillow-launch`.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الوجه البسيط مكان وجه خويك، والخطوط الحمراء = حدود المنطقة الآمنة). اشتغل داخل Lens Studio بـ Demo (23-12). **الرمية باليد والجوال باقي ينجربون.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `PillowLaunch`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. في **Asset Browser** اضغط **+** واكتب `Face Crop Texture` واختره. خل **Face Index** = 0، و**لازم** تحط في **Input Texture** ← `Device Camera Texture`.
5. في **Scene Hierarchy** اضغط **+** ← **Scene Object**، وسمّه `PillowLaunch`. من **Inspector** ← **Add Component** ← `PillowLaunch`.
6. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Face** | اسحب `Face Crop Texture` |
| Face Zoom | خله 1. مثلاً 1.2 يقرّب الوجه داخل الإطار، و 0.8 يبعّده |
| Face Up | خله 0. مثلاً 20 يرفع الوجه، و -20 ينزله |
| Demo | مطفي. يرمي لحاله، للتجربة وتسجيل فيديو المعاينة بس |

7. **Project Settings:** الفلتر يشتغل على الجهتين. من **Platform Settings ← Mobile ← Camera Settings** خل **Activation Camera** = **Rear Camera** عشان يفتح على خويك، وفي **Lens Works On** خل Front و Back مفعلين.
8. **Preview:** اسحب بالماوس من المخدة لفوق بسرعة واترك.
9. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب على الجوال
- **أهم شي:** بعد الرمية يطير وجه خويك نفسه، مقصوص بيضاوي داخل الإطار الأبيض، حتى لو لفّيت الكاميرا عنه.
- عدة رميات ورا بعض: ما يعلّق ولا يطيح سناب.
- الكاميرا الخلفية والأمامية.
- السحبة الخفيفة تطلع مسافة قليلة، والقوية كبيرة. والسحبة ما تقلب الكاميرا ولا تغيّر الفلتر.
- التصوير: اضغط التصوير وثبّته، وبعدها ارمِ.

## القواعد وأرقام الضبط
كلها أول `Assets/Scripts/Game.ts`: `SLOW` و `FAST` (سرعة السحبة الضعيفة والقوية)، `MIN_METRES` و `MAX_METRES` (من 10 إلى 150)، `LUCK` (الحظ 10%)، `TIMES` (مدة كل مرحلة).
- أي سحبة لفوق ترمي، والبطيئة مسافتها قليلة. الضغطة والسحبة على الجنب ما ترمي، ولو رجّعت المخدة تحت تلغي الرمية.
- لو ما فيه وجه وقت الرمية يطير الراس المرسوم.
- صورة الوجه تبقى داخل الفلتر لين الرمية الجاية، ما تنحفظ ولا تنرسل.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui` | خانة Ui فاضية أو فيها شي ثاني |
| `خانة Face فاضية` | حط فيها Face Crop Texture. بدونه يطلع الراس المرسوم |
| يطلع نص الوجه بس، أو مزاح | في Face Crop Texture حط **Input Texture** = `Device Camera Texture` |
| `FaceCut ...` ويطير الراس المرسوم | ما قدر ياخذ صورة الوجه. صوّر الرسالة وأرسلها |
| `ما لقيت ...png` | المجلدات الثلاثة مو جنب بعض أو تغيّر اسمها |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| الرسم يغطي الكاميرا والوجه ورا فتحة | [توثيق Lens Studio: Face in Picture](https://docs.lensstudio.com/develop/capabilities/ar/face/face-in-picture) |
| `Face Crop Texture` | [Crop Textures](https://docs.lensstudio.com/develop/capabilities/snapml/crop-textures)، ومجرّب داخل Lens Studio في «تحت الطاولة» |
| فلاتر الوجه على الجهتين: "Face Lenses will automatically be enabled on both sides as long as a face is found"، و Activation Camera | [Configuring Project Info](https://docs.lensstudio.com/publish/project-settings-and-store-listing/configuring-project-info) |
| `Texture.copyFrame`، `ProceduralTextureProvider.createFromTexture` و `createWithFormat` و `getPixels` و `setPixels` ، و `FaceCropTextureProvider.textureScale` | `StudioLib.d.ts` من Lens Studio، ومجرّبة في Preview بـ `tools/probe` |
| `TouchStartEvent` و `TouchMoveEvent` و `TouchEndEvent`، و `touchSystem.touchBlocking` و `enableTouchBlockingException` | [Touch Input](https://docs.lensstudio.com/develop/foundation/scripting/touch-input) و `StudioLib.d.ts` |
| `ScreenTransform.rotation` مع `quat.angleAxis` | [Spectacles-Sample](https://github.com/Snapchat/Spectacles-Sample): `BLE Playground/Assets/Scripts/Helpers/RotateScreenTransform.ts` |
| `requireAsset`، `Image`، `ScreenTransform.anchors`، `AudioComponent`، `FaceFoundEvent`، `FaceLostEvent` | جدول `snap-lens/face-band/README.md` (منشور) |

⚠️ ما قدرت أتأكد منه بدون جوال:
- أخذ صورة الوجه على الآيفون. فيه [بلاغ قديم](https://community.snap.com/snapar/discussion/comment/548) إن `copyFrame` تطيّح التطبيق، فالكود يستخدم `createFromTexture` أول، و `copyFrame` احتياط بس.
- وضوح الوجه من بعيد بالكاميرا الخلفية.
- أرقام سرعة السحبة تقديرية.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/pl
node tools/test.cjs /tmp/pl       # القواعد + الفلتر نفسه على Lens Studio وهمي
node tools/preview.cjs /tmp/pl    # preview/screens.png
node tools/make_assets.cjs        # الصور والأيقونة
python3 tools/make_audio.py       # الأصوات
```
يحتاج `playwright`. و `tools/probe/FaceProbe.ts` تجربة صغيرة لقص الوجه بس، مو من الفلتر.
