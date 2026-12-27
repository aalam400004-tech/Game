# 🏓 Cup Toss Duel (cup-toss)

ترمي كرة بسحبة إصبع داخل أوعية لها وجوه. بالدور مع خويك بإرسال السناب، أو على نفس الجوال، أو لحالك برقم قياسي. بدون كلام.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الأشخاص مرسومين، والخطوط الحمراء = حدود المنطقة الآمنة). في Preview داخل Lens Studio 5.26 (27-12) اشتغل اللعب على نفس الجوال ولحالك ودور الخوي. **الجوال باقي.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `CupTossDuel`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. **Asset Library** ← ابحث `Turn Based` ← **Install**. بعدها حطه في المشهد من **+** في Asset Browser.
6. في مكوّن Turn Based: خل **Auto Capture** شغال، و **Require Turn Submission** شغال إذا موجود، و **Auto Restore Turn** مقفل، و **Use Turn Limit** مقفل. لا تحط Tappable Areas.
7. اضغط **+** ← **Scene Object**، وسمّه `CupToss`. من **Inspector** ← **Add Component** ← `CupToss`.
8. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Head** | اسحب `Head Binding` |
| **Turns** | مكوّن `Turn Based`. لو فاضية، اللعب بين اثنين يصير على نفس الجوال |
| **Numbers** | خلها مقفلة. تنفتح للتجربة بس، تكتب حالة اللعبة على الشاشة |

9. **Preview:** في Turn Based اختر **Debug Mode ← Simulate Turns** و **Swap Players After Simulated Turn**.
10. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.
11. **النشر:** لازم **Public**. مع Hidden أو Offline ما تنتقل الأدوار بين الجوالات.

### وش نجرب
- زر الشخصين: 3 رميات، ثم زر الإرسال، ثم السناب يلتقط لحاله نظيف: كرة كبيرة وأوعية خايفة، بدون أزرار.
- الدور الثاني: تنعاد رميات الأول، وزر التخطي يشتغل، ثم أوعية تركوازية والكرة عنده.
- لو رجع اللاعب بدون ما يرسل: زر الإرسال يرجع بعد 5 ثواني ويرسل نفس الدور.  وإذا سكت Turn Based تماماً بعد 3 مرات في أول دور (بدون onTurnEnd)، يصير زر تمرير الجوال.
- بدون مكوّن Turn Based: زر الإرسال يصير زر تمرير الجوال، والمباراة تكمل.
- آخر المباراة: التاج فوق راس الفايز والورق. الخسران بدونهم.
- لحالك: بعد إصابتين تتحرك الأوعية، و 3 كور، والتاج إذا كسر رقمه بس، والرقم يبقى بعد ما تقفل الفلتر.
- **لحالك هل يقدر يصور بزر سناب العادي؟** مستند سناب يقول إن Auto Capture يمنع التصوير اليدوي، وما وضّح متى.
- السحبة ما تقلب الكاميرا ولا تغيّر الفلتر.
- الأصوات، وحجم الفلتر، و FPS.

## أرقام الضبط
- الصعوبة: `CATCH` في `Rules.ts` (أكبر = أسهل)، وسرعة السحبة `DRAG.gain`، ولحالك `SOLO_EASE` و `speed`.
- مكان التاج وحجمه: `CROWN` في `Layout.ts`.
- انتظار سناب عند الفتح: `WAIT` في `CupToss.ts`. لو الأزرار تطلع لحظة قبل دور خويك، كبّره.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui...` | خانة فاضية، أو Head Binding مو تحت Camera Object |
| `Turns: no component` | خانة Turns فاضية أو فيها شي ثاني. الفلتر يكمل على نفس الجوال |
| `Turns: ...` غيرها | رسالة من Turn Based. صوّرها للمبرمج، والفلتر يكمل |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| Turn Based: `onTurnStart` و `onTurnEnd` و `onError` و `getGlobalVariable` و `setGlobalVariable` و `setCurrentTurnVariable` و `getPreviousTurnVariable` و `setIsFinalTurn` و `endTurn` | [Turn Based](https://developers.snap.com/lens-studio/features/games/turn-based) |
| الرقم القياسي: `persistentStorageSystem.store` و `getInt` و `putInt` | `StudioLib.d.ts` |
| `Head.onLandmarksUpdate`: 93 نقطة على الوجه، ومنها مكان التاج | [Face Landmark](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark)، ومجرّبة في الفلاتر السابقة |
| `TouchStartEvent` و `TouchMoveEvent` و `TouchEndEvent` و `touchBlocking` | [Touch Input](https://docs.lensstudio.com/develop/foundation/scripting/touch-input)، ومجرّبة على الجوال في «رسمتك تمشي» |
| `requireAsset` و `AudioComponent` و `ScreenTransform` | مجرّبة في الفلاتر السابقة |

⚠️ ما تأكد: وصول الدور بين جوالين، والتقاط السناب لحاله بعد زر الإرسال، والتصوير اليدوي للاعب لحاله، والأصوات.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/ct
node tools/test.cjs /tmp/ct       # الفلتر نفسه على Lens Studio وهمي: جوالين، وجوال واحد، ولحالك
node tools/test_rules.cjs /tmp/ct/Assets/Scripts/Rules.js
node tools/preview.cjs /tmp/ct    # preview/screens.png
python3 tools/make_audio.py && node tools/make_assets.cjs   # الأصوات والصور والأيقونة والفيلم و Layout.ts
```
يحتاج `playwright` و `ffmpeg`. خطة التصميم في `DESIGN.md`. تجربة Turn Based الصغيرة في `tools/turn-test`.
