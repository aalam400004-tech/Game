# 🐑 شد الحبل (sheep-tug)

كل ما فتحت فمك سحبت الحبل. لحالك ضد الخروف 10 ثواني، ولو معك أحد تلعبون ضد بعض. **بدون أي كلام.**

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الوجه مرسوم، والأحمر = مناطق أزرار سناب). **ما انجرب داخل Lens Studio للحين.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `SheepTug`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته. واحد يكفي، السكربت ينسخه للوجه الثاني.
5. اضغط **+** ← **Scene Object**، وسمّه `SheepTug`. من **Inspector** ← **Add Component** ← `SheepTug`.
6. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Head** | اسحب `Head Binding` |
| Demo | مطفي. يلعب لحاله ويفوز، للتجربة وتسجيل فيديو المعاينة بس |

7. **Preview:** شغّل **Demo** أول وتأكد إن العد والحبل والنهاية تطلع. بعدها طفّه وجرّب بفمك من الـ Webcam، وبعدها على فيديو فيه وجهين.
8. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب على الجوال
- كل فتحة فم تنحسب مرة وحدة، حتى لو كنت سريع.
- الفوز على الخروف صعب شوي بس ممكن (تقريباً فتحتين ونص بالثانية أو أكثر).
- **شخصين:** الخروف يختفي، وكل واحد يسحب لجهته هو، وفم كل واحد ينحسب له بس.
- شخصين وواحد منهم يطلع أثناء الجولة: ترجع للعد.
- خويك يدخل ويطلع أثناء العد: العد يرجع من 3 مرة وحدة بس، وما يعلّق.
- التاج فوق راس الفائز، ويمشي معه.
- لما يختفي الوجه الوقت يوقف، وزر الإعادة ينضغط. اضغطه مرتين بسرعة: الكاميرا ما تنقلب.

## أرقام الضبط
كلها أول `Assets/Scripts/Game.ts`: `CHOMP_PULL` (سحبة الفم، 0.07)، `SHEEP_START` و `SHEEP_END` (سحب الخروف بالثانية، من 0.10 إلى 0.20)، `ROUND_SECONDS` (10).
لو طور الشخصين ما ضبط على الجوال: خل `TWO_PLAYERS = false` ويصير ضد الخروف بس.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui` | خانة Ui فاضية أو فيها شي ثاني |
| `حط Head Binding في خانة Head` | الخانة فاضية، أو Head Binding مو تحت Camera Object |
| `ما لقيت ...png` | المجلدات الثلاثة مو جنب بعض أو تغيّر اسمها |
| `ما قدرت أجهز الوجه الثاني` | يشتغل ضد الخروف بس. صوّر الرسالة |
| ما يبدأ العد | لازم وجهك كامل باين. جرّب تفتح فمك |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| `faceIndex` لأحداث `MouthOpenedEvent` و `FaceFoundEvent` و `FaceLostEvent` | `StudioLib.d.ts` من Lens Studio (`FaceTrackingEvent.faceIndex`)، و [Spectacles-Sample](https://github.com/Snapchat/Spectacles-Sample) (commit `6afd40c`): `DJ Specs/Assets/DJRemote/Scripts/Behavior.js` سطر 1027 |
| نسخ Head Binding ورفع Face Index للوجه الثاني | [توثيق Lens Studio: أكثر من وجه](https://docs.lensstudio.com/develop/capabilities/ar/face/working-with-multiple-faces) (الترقيم يبدأ من 0) |
| `Head.faceIndex` و `SceneObject.copyWholeHierarchy` | `StudioLib.d.ts` |
| `global.touchSystem.touchBlocking` و `enableTouchBlockingException("TouchTypeSwipe", true)` | [توثيق Lens Studio](https://docs.lensstudio.com/develop/foundation/scripting/touch-input)، ومجرّب في «عقد الخوّة» |
| `worldSpaceToScreenSpace`، `getWorldTransform`، `multiplyPoint`، `TapEvent`، `requireAsset`، `AudioComponent`، `ScreenTransform`، `Image` | جدول `snap-lens/face-band/README.md` (منشور) |

⚠️ ما قدرت أتأكد منه بدون جوال:
- التوثيق يشرح الوجهين من الـ Inspector، وما يتكلم عن أحداث الفم من السكربت ولا وش يصير لترقيم الوجوه لو اختفى الأول.
- نسخ Head Binding من السكربت وقت التشغيل.
- مكان التاج وحجمه (17 سم فوق مركز الراس) رقم تقديري.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/st
node tools/test.cjs /tmp/st       # القواعد + الفلتر نفسه على Lens Studio وهمي
node tools/preview.cjs /tmp/st    # preview/screens.png
node tools/make_assets.cjs        # الصور والأيقونة والأرقام
```
يحتاج `playwright`.
