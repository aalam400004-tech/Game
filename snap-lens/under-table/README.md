# 🦵 Sneaky Legs (تحت الطاولة)

اجتماع جاد فوق الطاولة، ورقص تحتها. إصبعين، كل إصبع يحرّك رجل على الموسيقى. ثلاث غلطات والمدير يقفشك، ولو كملت 24 ثانية تطير الطاولة. **بدون أي كلام.** المجلد: `under-table`.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الوجه البسيط مكان وجه اللاعب، والخطوط الحمراء = حدود المنطقة الآمنة). **ما انجرب داخل Lens Studio ولا على جوال للحين.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `SneakyLegs`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. في **Asset Browser** اضغط **+** واكتب `Face Crop Texture` واختره. خل **Face Index** = 0.
5. في **Scene Hierarchy** اضغط **+** ← **Scene Object**، وسمّه `SneakyLegs`. من **Inspector** ← **Add Component** ← `SneakyLegs`.
6. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Face** | اسحب `Face Crop Texture` |
| Face Zoom | خله 1. أكبر = الوجه أكبر داخل الفتحة |
| Face Up | خله 0. مثلاً 20 يرفع الوجه، و -20 ينزله |
| Audio Delay | خله 0. لو الموسيقى تتأخر عن النوتات على الجوال جرّب 0.05 ثم 0.1 |
| Demo | مطفي. يرقص لحاله ويفوز، للتجربة وتسجيل فيديو المعاينة بس |

7. **Preview:** شغّل **Demo** أول وتأكد إن العد والنوتات والنهاية تطلع. بعدها طفّه وجرّب بالماوس (الماوس إصبع واحد، فالنوتات الذهبية ما تنلعب فيه).
8. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب على الجوال
- **إصبعين مع بعض:** النوتتين الذهبيتين تنحسب لما تضغط الجهتين سوا.
- **التوقيت:** النوتة توصل الزر مع الدقة، من أول الجولة لآخرها (24 ثانية).
- **الوجه:** يملى الفتحة، وفي نص الراس، وما يبان طرف الصورة. جرّب تقرب وتبعد وتميل راسك.
- ضغط سريع بإصبعين: الكاميرا ما تنقلب، والفلتر ما يتغيّر.
- غطّ الكاميرا: يطلع الوجه المرسوم، والجولة تكمل.
- بعد القفشة أو الفوز، الضغط السريع ما يعيد الجولة بالغلط.

## القواعد وأرقام الضبط
كلها أول `Assets/Scripts/Game.ts`: `HIT_WINDOW` (سماحية الوقت، 0.18 ثانية)، `MAX_MISSES` (3 غلطات)، `EMPTY_PRESSES` (كل 3 ضغطات بدون نوتة = غلطة).
- الضغط الفاضي قبل أول نوتة ما ينحسب.
- النوتة الذهبية تحتاج الجهتين، ولو جت وحدة بس تنحسب غلطة.
- الضغط ينحسب في أي مكان من النص السفلي (من ارتفاع الطاولة وتحت)، كل نص لرجله.
- يبدأ لما يشوف وجه، أو مع أول لمسة.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui` | خانة Ui فاضية أو فيها شي ثاني |
| `خانة Face فاضية` | حط فيها Face Crop Texture. بدونه يطلع الوجه المرسوم |
| `ما لقيت ...png` | المجلدات الثلاثة مو جنب بعض أو تغيّر اسمها |
| الوجه المرسوم يطلع دايم وأنت قدام الكاميرا | أضف **Head Binding** من **+** في Scene Hierarchy، واحذف **Face Occluder** اللي تحته. وجرّب مرة ثانية |
| الوجه صغير أو طالع عن مكانه | عدّل Face Zoom و Face Up |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| الرسم يغطي الكاميرا والوجه ورا فتحة | [توثيق Lens Studio: Face in Picture](https://docs.lensstudio.com/develop/capabilities/ar/face/face-in-picture) |
| `Face Crop Texture` على Screen Image | [Crop Textures](https://docs.lensstudio.com/develop/capabilities/snapml/crop-textures) و [Face Texture](https://docs.lensstudio.com/develop/capabilities/ar/face/face-texture) |
| `TouchStartEvent` لكل إصبع | [Touch Input](https://docs.lensstudio.com/develop/foundation/scripting/touch-input)، و `StudioLib.d.ts`: ‏`getTouchId` "Useful for distinguishing between touches when multiple are occurring simultaneously" |
| `touchSystem.touchBlocking` و `enableTouchBlockingException("TouchTypeSwipe", …)` | [Touch Input](https://docs.lensstudio.com/develop/foundation/scripting/touch-input) |
| `AudioComponent.position` و `play(loops)` و `playbackMode` | `StudioLib.d.ts` من Lens Studio، و [Playing Audio](https://docs.lensstudio.com/develop/foundation/audio-and-voice/playing-audio) |
| `ScreenTransform.rotation` مع `quat.angleAxis` | [Spectacles-Sample](https://github.com/Snapchat/Spectacles-Sample): `BLE Playground/Assets/Scripts/Helpers/RotateScreenTransform.ts` |
| `requireAsset`، `Image`، `ScreenTransform.anchors`، `FaceFoundEvent`، `FaceLostEvent` | جدول `snap-lens/face-band/README.md` (منشور) |

⚠️ ما قدرت أتأكد منه بدون Lens Studio وجوال:
- إن لمستين بنفس اللحظة توصل للسكربت كلها.
- كم Face Crop Texture يقص حول الوجه، وهل يعدّل ميلان الراس.
- هل Face Crop Texture يكفي لحاله لتشغيل `FaceFoundEvent`، أو يحتاج Head Binding.
- هل `position` يرجع من الصفر مع كل إعادة للموسيقى (الكود يمشي مع الحالتين)، وكم يتأخر الصوت على الجوال.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/ut
node tools/test.cjs /tmp/ut       # القواعد + الفلتر نفسه على Lens Studio وهمي
node tools/preview.cjs /tmp/ut    # preview/screens.png
tsc Assets/Scripts/Layout.ts --target es2019 --module commonjs --outDir /tmp/utl && node tools/make_assets.cjs /tmp/utl   # الصور والأيقونة
python3 tools/make_audio.py       # الأصوات و Chart.ts
```
يحتاج `playwright`.
