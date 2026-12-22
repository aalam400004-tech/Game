# 👃 ارسم دائرة بخشمك (nose-draw)

تحرك راسك وخشمك يرسم: دائرة، قلب، نجمة، هلال. كل شكل 5 ثواني وبعده نسبة دقتك، وفي النهاية المتوسط والنجوم. **بدون أي كلام.**

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الوجه مرسوم، والأحمر = مناطق أزرار سناب). **ما انجرب داخل Lens Studio للحين.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `NoseDraw`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. اضغط **+** ← **Scene Object**، وسمّه `NoseDraw`. من **Inspector** ← **Add Component** ← `NoseDraw`.
6. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Head** | اسحب `Head Binding` |
| Sensitivity | خلها `1`. كبّرها لو تحتاج تلف راسك كثير |
| Demo | مطفي. يرسم لحاله، للتجربة وتسجيل فيديو المعاينة بس |

7. **Preview:** شغّل **Demo** أول وتأكد إن الأشكال والأصوات والنهاية تطلع. بعدها طفّه وجرّب بالـ Webcam.
8. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب على الجوال
- المؤشر يمشي **بنفس اتجاه الراس**: لف يمين يروح يمين، ونزّل راسك ينزل.
- توصل لكل أطراف الشكل بدون ما تلف راسك كثير.
- المؤشر ما يرجف وما يتأخر.
- زر الإعادة ينضغط، والفلتر ما يعلّق مع الأثر الطويل.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui` | خانة Ui فاضية أو فيها شي ثاني |
| `حط Head Binding في خانة Head` | الخانة فاضية، أو Head Binding مو تحت Camera Object |
| `ما لقيت ...png` | المجلدات الثلاثة مو جنب بعض أو تغيّر اسمها |
| المؤشر بطيء أو سريع | غيّر **Sensitivity** (مثلاً `1.3` أو `0.8`) |
| ما يبدأ العد | لازم وجهك كامل باين. جرّب تفتح فمك |

## أرقام الضبط
كلها أول `Assets/Scripts/Game.ts`: `GAIN` (سرعة المؤشر)، `TOLERANCE` (التسامح، 45)، مدة العد والرسم.
`GAIN = 75` معناها: كل 1 سم من الخشم يحرك المؤشر 75 بكسل، قريب كان الجوال أو بعيد.

## مصادر الـ API

ما فيه أي دالة جديدة. كل اللي تحت مستخدم في **Face Band** المنشور، وجدوله الكامل في `snap-lens/face-band/README.md`. المستودع المرجعي: [Snapchat/Spectacles-Sample](https://github.com/Snapchat/Spectacles-Sample) (commit `6afd40c`).

| الاستخدام | المصدر |
|---|---|
| `camera.worldSpaceToScreenSpace` (مكان الخشم على الشاشة) | `Navigation Kit/Assets/MapComponent/Scripts/QuestMarkerPlace.ts` سطر 63 (تأكدنا منه مرة ثانية) |
| `getWorldTransform()` | `Navigation Kit/Assets/MapComponent/ContainerMover.ts` سطر 218 (تأكدنا منه مرة ثانية) |
| `mat4.multiplyPoint` | `MapManipulation.ts` سطر 625 (من جدول Face Band) |
| `FaceFoundEvent`, `FaceLostEvent`, `MouthOpenedEvent`, `SmileStartedEvent`, `BrowsRaisedEvent` | `DJ Specs/Assets/DJRemote/Scripts/Behavior.js` سطر 31 (من جدول Face Band) |
| `TapEvent`, `getTapPosition()` | `Behavior.js` سطر 28 و 1488 (من جدول Face Band) |
| `requireAsset`, `AudioComponent`, `ScreenTransform`, `Image` | جدول Face Band |
| Head Binding: الخشم = 10 سم قدام مركز الراس | ⚠️ رقم تقديري. الاعتماد على حركته مو على مكانه بالضبط |
| نفس الـ Material لكل نقاط الأثر | ⚠️ استخدام جديد لخاصية معروفة، يتأكد في Preview |

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/nd
node tools/test.cjs /tmp/nd                      # المنطق + الفلتر نفسه على Lens Studio وهمي
node tools/make_assets.cjs /tmp/nd/Assets/Scripts # الصور والأيقونة
node tools/preview.cjs /tmp/nd                   # preview/screens.png
```
يحتاج `playwright`.
