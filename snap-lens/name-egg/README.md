# 🥚 Name Egg (بيضة اسمك)

تكتب اسمك، والبيضة تهتز وتنكسر ويطلع مخلوق خاص باسمك، ينط على كتفك ويرقص. نفس الاسم يطلع له نفس المخلوق دايم، وواحد من كل 10 أسماء نادر. يفتح بالإنجليزي، وزر اللغة يحوّل للعربي.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الشخص مرسوم، والخطوط الحمراء = حدود المنطقة الآمنة). اشتغل في Preview داخل Lens Studio 5.26 (27-12). **الجوال باقي.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `NameEgg`.
2. من مجلد `Assets` اسحب المجلدات الأربعة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio` و `Fonts`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. **+** ← **Tracking** ← **Shoulder**، و **Attachment Point** = **Right Shoulder** (هو اللي يطلع يمين الشاشة). أخفِ الصورة اللي داخله.
6. اضغط **+** ← **Scene Object**، وسمّه `NameEgg`. من **Inspector** ← **Add Component** ← `NameEgg`.
7. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Font** | اسحب `QamoosTajawal-ExtraBold` |
| **Head** | اسحب `Head Binding` |
| **Shoulder** | كائن Shoulder، أو خلها فاضية: المخلوق يوقف جنب الوجه |
| Arabic Fallback | مطفي. فعّله بس لو الاسم العربي طلع مقطع أو بالمقلوب |
| Numbers | مطفي. للتجربة بس، يكتب معلومات الوجه والكتف على الشاشة |

8. **Preview:** اختر فيديو وجه، واكتب بالماوس.
9. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب
- يفتح بالإنجليزي، وزر اللغة يحوّل للعربي ويرجع، والاسم يبقى.
- العربي متصل وصحيح على اللوحة، والاسم في نص اللوحة.
- **قرّب الوجه:** الكيبورد يصغر وما يغطي الفم، والأزرار تنضغط مكان ما تشوفها.
- اكتب بسرعة: كل الحروف تنكتب، والكاميرا ما تنقلب.
- 3 لمسات تكسر البيضة. وبدون لمس تنكسر لحالها.
- «محمد» كوالا عادي، و «سارة» نادر بوهج ذهبي ونجوم.
- المخلوق على الكتف أو جنب الوجه، يلحق الوجه بنعومة، وما ينقص من طرف الشاشة.
- الرقصة على الإيقاع، والصوت يتكرر بدون قطع. مع Numbers: رقم BEAT قريب من WAV.
- الزر الأخضر يرجع للكتابة باسم فاضي وبنفس اللغة.
- الأصوات، وحجم الفلتر، و FPS.

## أرقام الضبط
- مكان المخلوق جنب الوجه: `besideFace` في `Rules.ts`. حجمه: `SHOULDER_UNIT`. ارتفاعه فوق الكتف: `JOINT` في `NameEgg.ts`.
- سرعة لحاقه: `FOLLOW` في `NameEgg.ts`. أصغر حجم له عند طرف الشاشة: `SMALLEST`.
- حجم الاسم على اللوحة: `PX_TO_SIZE`، وارتفاعه: `TEXT_DOWN`.
- لغة البداية: `lang` في `Rules.ts`.
- **بعد النشر لا تغيّر `hash` ولا `same` ولا ترتيب `CREATURES`**، لأن مخلوقات الناس كلها تتغير.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui...` | خانة فاضية، أو Head Binding مو تحت Camera Object |
| `خانة Shoulder ما فيها تتبع` | حط كائن Shoulder الأب. الفلتر يكمل جنب الوجه |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |
| الاسم مقطع أو مقلوب | فعّل **Arabic Fallback** |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| تتبع الكتف: `ObjectTracking.isTracking` ومكانه من `ScreenTransform.localPointToScreenPoint` | [Object Tracking](https://docs.lensstudio.com/develop/capabilities/ar/world/object-tracking) و `StudioLib.d.ts` |
| الرقص على الصوت: `AudioComponent.position` | `StudioLib.d.ts`، وطلع مطابق للرقصة في Preview |
| `Head.onLandmarksUpdate`: 93 نقطة على الوجه | [Face Landmark](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark)، ومجرّبة في الفلاتر السابقة |
| `Text` بخط عربي والمحاذاة | مجرّبة في «باقة اسمك» و «توقيع باسمك» |
| `TouchStartEvent` و `touchBlocking` و `requireAsset` و `ScreenTransform` | مجرّبة في الفلاتر السابقة |

تتبع الكتف اشتغل في Preview (27-12) بوجه قريب وأبعد: 100% من الوقت بدون ضياع.

⚠️ ما تأكد: تتبع الكتف على الجوال بالكاميرا الأمامية، والأصوات.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/ne
node tools/test.cjs /tmp/ne       # الفلتر نفسه على Lens Studio وهمي
node tools/test_rules.cjs /tmp/ne/Assets/Scripts/Rules.js
node tools/preview.cjs /tmp/ne    # preview/screens.png
```
يحتاج `playwright`. خطة التصميم وطريقة توليد الصور في `DESIGN.md`. تجربة الكتف الصغيرة في `tools/shoulder-test`.
