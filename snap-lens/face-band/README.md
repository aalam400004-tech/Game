# 🥁 Face Band — أوركسترا الوجه (فلتر سناب شات، Lens Studio 5)

وجهك هو الآلة الموسيقية. كل حركة في وجهك تطلع صوت وانفجار ألوان نيون جنب مكانها.
**ما فيه ولا كلمة** في الفلتر: أيقونات وأرقام وألوان بس، عشان يفهمه أي أحد في العالم.

![الشاشات](preview/screens.png)

> الصورة فوق **محاكاة** (الوجه مرسوم بدل الكاميرا، والدوائر الرمادية = أزرار سناب نفسه).
> من اليسار: البداية ← أثناء العزف ← اللوب شغّال ← الكاميرا الخلفية.

---

## وش يسوي

| الحركة | الصوت | التأثير | اللون |
|---|---|---|---|
| ترفع حواجبك | طبل (kick) | دائرة تكبر فوق الحواجب | سماوي |
| تفتح فمك | صنج (crash) | نجوم تنفجر من الفم | أصفر |
| تبتسم | نغمة بيل/بيانو | نجمة تطلع من الخد | وردي |
| تلف راسك يسار | snare | دائرة ونقاط جنب الخد | أخضر |
| تلف راسك يمين | clap (تصفيق) | دائرة ونقاط جنب الخد الثاني | برتقالي |
| تبوّس (تدوير الشفايف 😗) | hi-hat | نقاط صغيرة عند الشفايف | بنفسجي |

- **الابتسامة:** كل مرة نغمة جديدة من سلّم **pentatonic** (دو ري مي صول لا، على أوكتافين). أي ترتيب يطلع حلو.
- **عمود الأيقونات يسار الشاشة:** ٥ وجوه صغيرة تشرح كل حركة بالرسم. الأيقونة تنط وتنوّر لما تسوي حركتها.
- **عداد الكومبو** فوق بالنص: `×2`، `×3`... يكبر لما تسوي حركات ورا بعض (بينهم أقل من ١.٣ ثانية)، ويختفي لما توقف.
- **زر اللوب ⏺** يمين الشاشة بالنص:
  1. تضغطه ← يسجل **٤ ثواني** (حلقة النقاط حوله تتعبى بالأحمر، و٤ نقاط تحته = ٤ ضربات، مع تكّة خفيفة على كل ضربة).
  2. بعد ٤ ثواني ← يعيد إيقاعك **تلقائياً** على طول (الزر يتحول لأيقونة 🔁 والحلقة سماوية).
  3. كل شي تسويه وهو شغال **ينضاف للوب** (طبقة فوق طبقة)، ومرتّب على الإيقاع تلقائياً.
  4. ضغطة ثانية ← **يمسح** اللوب ويبدأ تسجيل جديد على طول.
- **الكاميرا الخلفية:** الشاشة تغمق وتطلع أيقونة 🔄 (كاميرا وأسهم) تطلب تقلب للأمامية. الصوت والزر يوقفون.
- **ما فيه وجه:** يطلع إطار وجه منقّط ينبض بالنص (يعني: حط وجهك).

### 🛟 المنطقة الآمنة
كل شي تضغطه أو مهم بعيد عن **أعلى ١٢٪** (أيقونات سناب) و**أسفل ٢٥٪** (زر التصوير وقائمة الفلاتر).
مُختبر بالكود على أشكال جوالات مختلفة (9:16، 9:19.5، 9:21، والآيباد 3:4). الخطوط الحمراء بالصورة هي المناطق الممنوعة،
والدائرة المنقطة هي مساحة الضغط على الزر:

![المنطقة الآمنة](preview/safe-zones.png)

---

## الملفات

```
Assets/
  Scripts/        ← 3 ملفات .ts (كلها لازم تدخل المشروع)
    FaceBand.ts     السكربت الرئيسي (يسوي كل الأشكال والأصوات بنفسه بالكود)
    Music.ts        النغمات، الكومبو، اللوب، كشف لف الراس
    Layout.ts       أماكن كل شي على الشاشة + المنطقة الآمنة
  Textures/       ← 25 صورة PNG (مولّدة بسكربت)
  Audio/          ← 13 صوت WAV (مولّدة بسكربت، ما فيه ولا صوت من النت)
tools/            ← أدوات للمطوّر بس. لا تدخلها Lens Studio.
preview/          ← صور المحاكاة
```

حجم الفلتر تقريباً **1.8 ميقا** (هدفنا أقل من 4، والحد 8).

> ⚠️ **مهم:** السكربت يجيب الصور والأصوات بنفسه بأسمائها (`requireAsset("../Textures/ring.png")` مثلاً).
> عشان كذا **لا تغيّر أسماء المجلدات** `Scripts` و `Textures` و `Audio`، وخلها **جنب بعض بنفس المستوى**،
> ولا تغيّر أسماء الملفات. بالمقابل: **ما تحتاج تسحب ولا صورة ولا صوت للخانات.**

---

## الخطوات داخل Lens Studio 5.26 (خطوة بخطوة)

### 1) نزّل الملفات
افتح الرابط هذا في المتصفح، ويتنزل ZIP. فكه.
`https://github.com/aalam400004-tech/Game/archive/refs/heads/claude/lucid-gates-8yfs1w.zip`
الملفات داخل: `snap-lens/face-band/Assets`

### 2) مشروع جديد
1. افتح Lens Studio ← اختر **Default** (المشروع الفاضي). **لا تختار** أي قالب فيه Bitmoji أو أفاتار.
2. **File ← Save As** ← سمّه `FaceBand`.

### 3) أدخل الملفات
من مجلد `Assets` اللي فكيته، اسحب **المجلدات الثلاثة كاملة** لـ **Asset Browser** (تحت):
- `Scripts`
- `Textures`
- `Audio`

لازم تطلع بالـ Asset Browser كذا، ثلاث مجلدات جنب بعض:
```
Scripts/   Textures/   Audio/
```
(لو حطيتها كلها داخل مجلد واحد، عادي، بس خلّها جنب بعض داخله.)

### 4) وش تضيف في Scene Hierarchy (يسار)
1. **الواجهة:** اضغط **+** ← اكتب `Screen Image` ← اختاره.
   Lens Studio يسوي **Orthographic Camera** وتحتها الصورة. طبيعي.
   سمّ الصورة `UI`. **لا تحط لها صورة** (السكربت يخفيها ويستخدمها قالب بس).
2. **ربط الوجه:** اضغط **+** ← اكتب `Head Binding` ← اختاره.
   لو سألك عن مكان الربط خلّه على **Head Center** (الافتراضي).
   (لازم يكون تحت **Camera** الأساسية، وهذا اللي يصير تلقائياً.)
3. **السكربت:** اضغط **+** ← **Scene Object** ← سمّه `FaceBand`.

### 5) Add Component
1. اختر `FaceBand` في Scene Hierarchy.
2. في **Inspector** (يمين) ← **Add Component** ← اكتب `FaceBand` ← اختاره.
   (لو ما طلع بالاسم: **Add Component ← Script** وبعدين اختر `FaceBand` من القائمة.)

### 6) عبّ الخانات (اثنين بس، والباقي اختياري)

| الخانة | وش تحط فيها | لازم؟ |
|---|---|---|
| **Ui** | اسحب `UI` (الـ Screen Image) من Scene Hierarchy | ✅ لازم |
| **Head** | اسحب `Head Binding` من Scene Hierarchy | 👍 مفضّل جداً. بدونه الانفجارات تطلع بمكان ثابت ولف الراس (snare/clap) ما يشتغل |
| Volume | مستوى الصوت. خله `1` | اختياري |
| Fx Spread | بُعد الانفجارات عن الوجه. خله `1` | اختياري |
| Demo | لو فعّلته ✅ يعزف إيقاع تلقائي (للتجربة بس). **طفّه قبل النشر** | اختياري |

### 7) جرّب في Preview
1. في **Preview** (يمين) اختر وحدة من فيديوهات الوجوه الجاهزة، أو شغّل كاميرا اللابتوب (Webcam).
2. **الصوت:** تأكد إن أيقونة السماعة في Preview مو مكتومة 🔈.
3. ارفع حواجبك / افتح فمك / ابتسم / لف راسك / بوّس ← لازم تسمع وتشوف ألوان.
4. **اضغط بالماوس على الزر ⏺** يمين الشاشة ← سوّ إيقاع ٤ ثواني ← لازم يعيده.
5. تبي تتأكد من الأصوات بدون وجه؟ فعّل **Demo** ✅ (وطفّه بعدين).

### 8) جرّب على جوالك
فوق: **Send to Snapchat** (يطلب تسجيل دخول أول مرة) ← امسح الكود من سناب.
جرّب: الكاميرا الأمامية، وبعدين اقلب للخلفية وتأكد إن أيقونة 🔄 تطلع.

### 9) قبل النشر
- **Demo** مطفي.
- **Project Info**: الحجم أقل من 8 ميقا (المفروض حوالي 2).

---

## لو صار خطأ

افتح **Window ← Logger**. أي خطأ يطلع بالأحمر. صوّره وأرسله لي.

| المشكلة | الحل |
|---|---|
| `❌ FaceBand: حط Screen Image في خانة Ui` | خانة **Ui** فاضية أو فيها شي غير Screen Image. ارجع للخطوة 4 و 6 |
| `⚠️ FaceBand: ما لقيت ring.png...` (أو أي ملف) | المجلدات مو جنب بعض أو تغيّر اسمها. لازم `Scripts` و `Textures` و `Audio` بنفس المستوى وبنفس الأسماء بالضبط |
| خطأ أحمر عن `requireAsset` | نفس اللي فوق: تأكد من أسماء المجلدات والملفات، وإن الصور والأصوات انسحبت للمشروع |
| ما فيه صوت أبداً | السماعة في Preview مكتومة؟ جوالك على الصامت؟ جرّب **Demo** ✅ عشان تتأكد |
| الانفجارات طالعة بعيد عن الوجه أو داخله | غيّر **Fx Spread** (مثلاً `1.3` أو `0.8`) |
| الانفجارات ثابتة بالنص وما تتبع الوجه | خانة **Head** فاضية. حط فيها الـ Head Binding |
| لف الراس ما يطلع صوت | لازم **Head** يكون معبّى. ولف راسك لفة واضحة (حوالي ٢٠ درجة) وارجع للنص |
| الصوت يتأخر شوي على الجوال | طبيعي شوي. السكربت يشغّل الأصوات بوضع **Low Latency** لو الجهاز يدعمه |

---

## اللي ما سويته / أشياء لازم تنتبه لها

- **الرمشة (Blink) ← hi-hat: ما سويتها.** ما لقيت حدث رمشة رسمي في Lens Studio (أحداث الوجه الرسمية:
  فتح/سكر الفم، رفع/تنزيل/رجوع الحواجب، بداية/نهاية الابتسامة، بداية/نهاية البوسة، ظهور/اختفاء الوجه).
  **بدلها:** الـ hi-hat صار على **البوسة** (`KissStartedEvent`)، وهو حدث رسمي.
- **Head Binding:** الأرقام اللي تحدد مكان الحواجب والفم والخدود (بالسنتيمتر حول مركز الراس) **تقديرية**.
  لو شفت الانفجارات مزاحة، عدّل **Fx Spread**، ولو تبي دقة أكثر قل لي وأعدّلها في `FaceBand.ts` (دالة `updateFace`).
- **حساسية لف الراس** في `Music.ts`: `TurnDetector.ON = 0.3` (تقريباً ١٧ درجة). كبّرها لو يطلع صوت من غير قصد.
- **يسار/يمين:** snare على الجهة اللي يروح لها الأنف **على الشاشة**. الكاميرا الأمامية معكوسة، فيمكن تحس إنها بالعكس. عادي.
- **شريط أدوات سناب** يمين فوق (قلب الكاميرا، الفلاش...) ينزل لين حوالي ثلث الشاشة. الزر حطيته بالنص (50٪) تحته بمسافة.
- **ما جربته على Lens Studio نفسه** (ما عندي Lens Studio هنا). فحصت الكود بـ `tsc` مع تعريفات بديلة،
  وكل اسم API تأكدت منه من كود Snap الرسمي (تحت). أول تجربة عندك في Preview هي الاختبار الحقيقي.

---

## مصادر الـ API (كل شي استخدمته ومن وين تأكدت منه)

موقع توثيق Snap (`developers.snap.com`) كان **محجوب** من البيئة اللي اشتغلت فيها، فما قدرت أفتحه.
بداله رجعت لـ **كود Snap الرسمي** في مستودع **[Snapchat/Spectacles-Sample](https://github.com/Snapchat/Spectacles-Sample)**
(commit `6afd40c`، أبريل 2026)، وكل سطر تحت موجود فيه حرفياً.
تقدر تتأكد بنفسك من الصفحات الرسمية: `https://developers.snap.com/lens-studio/api/lens-scripting/` (دوّر على اسم الكلاس).

| اللي استخدمته | وين تأكدت منه (في Snapchat/Spectacles-Sample) |
|---|---|
| أحداث الوجه: `MouthOpenedEvent`, `BrowsRaisedEvent`, `SmileStartedEvent`, `KissStartedEvent`, `FaceFoundEvent`, `FaceLostEvent` (والقائمة الكاملة، وما فيها رمشة) | `DJ Specs/Assets/DJRemote/Scripts/Behavior.js` سطر 31 |
| `this.createEvent(name)` + `event.faceIndex = 0` + `bind` | نفس الملف، دالة `setupFaceEvent` سطر 1025–1029 |
| `CameraFrontEvent`, `CameraBackEvent` | `Behavior.js` سطر 27 و 836–837 |
| `TapEvent` + `getTapPosition()` | `Behavior.js` سطر 28 و 1488 |
| `createComponent("Component.AudioComponent")` | `Agentic Playground/Assets/SpectaclesUIKitBeta.lspkg/Scripts/Components/Element.ts` سطر 709 |
| `AudioComponent.audioTrack`, `.volume`, `.play(1)`, `.stop(fade)` | `Behavior.js` سطر 1641–1675 |
| `AudioComponent.isPlaying()` | `AI Music Gen/Assets/Scripts/MusicPlayer.ts` سطر 47 |
| `playbackMode = Audio.PlaybackMode.LowLatency` | `Throw Lab/Assets/Scripts/DartStick.ts` سطر 43 |
| `requireAsset("../../Audio/x.wav") as AudioTrackAsset` | `Element.ts` (نفسه فوق) سطر 15 و 21 |
| `requireAsset("../../../Textures/x.png") as Texture` | `.../Components/TextInputField/TextInputField.ts` سطر 28 |
| `camera.worldSpaceToScreenSpace(worldPos)` | `Navigation Kit/Assets/MapComponent/Scripts/QuestMarkerPlace.ts` سطر 63 |
| `transform.getWorldTransform()` (mat4) و `mat4.multiplyPoint` | `Navigation Kit/Assets/MapComponent/ContainerMover.ts` سطر 218، `MapManipulation.ts` سطر 625 |
| `createComponent("Component.ScreenTransform")` | `Navigation Kit/Assets/MapComponent/Scripts/MapController.ts` سطر 794 |
| `screenTransform.rotation = quat.fromEulerAngles(0, 0, a)` | `MapController.ts` سطر 280 |
| `image.mainMaterial = image.mainMaterial.clone()` | `Spectacles Mobile Kit/Assets/Scripts/SpectaclesMobileKitTest_TS.ts` سطر 40 |
| `mainPass.baseColor` (تلوين الصور البيضاء) | `Navigation Kit/Assets/NavigationKitAssets/Scripts/MinimapHighlightManager.ts` سطر 50 |
| `getComponent("Component.Image")` | `MapController.ts` سطر 501 |
| `ScreenTransform.anchors` / `Rect.create`، `Camera.aspect`، `createComponent("Component.Image")`، `setRenderOrder` | نفس الطريقة اللي اشتغل فيها فلترك السابق (`ismak-fil-qamoos/Assets/Scripts/DictionaryLens.ts`) |
| **Head Binding** (كائن في Scene Hierarchy) | ⚠️ هذا من واجهة Lens Studio، مو من الكود. ما قدرت أتأكد منه من مصدر رسمي. السكربت ما يستدعي أي دالة خاصة فيه، يقرأ مكانه بس (Transform عادي) |

---

## للمطوّر

```bash
OUT=/tmp/fbuild
tsc -p tools/tsconfig.json --outDir $OUT     # فحص الأنواع (tools/lens-stubs.d.ts بدل Lens API)
node tools/test.cjs $OUT                     # اختبارات: النغمات، الكومبو، اللوب، لف الراس، المنطقة الآمنة، الملفات والحجم
python3 tools/make_audio.py                  # يولّد Assets/Audio/*.wav ويفحصها (بدون قطع، نفس المستوى)
python3 tools/make_audio.py --check          # فحص بس
node tools/make_textures.cjs                 # يرسم Assets/Textures/*.png (Chromium + SVG)
node tools/preview.cjs $OUT                  # preview/screens.png و preview/safe-zones.png
```
(سكربتات Node تحتاج `playwright`. Python يحتاج `numpy`.)

**الأصوات** كلها مصنوعة بالرياضيات (synthesis): الطبل = موجة sine تنزل من 220 إلى 55 Hz، الـ snare و clap و hi-hat و crash = ضوضاء
مفلترة + موجات مربعة معدنية، والبيل = توافقيات (partials) تخفت بالتدريج. 44.1kHz mono، fade-in 3ms و fade-out 30ms لين الصفر بالضبط،
ومستوى الصوت متساوي (فرق أقل من 1.5 dB، والطبل +2 dB متعمد لأن سماعات الجوال ضعيفة بالباص).
