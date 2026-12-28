# 🎆 My Name 2027 (اسمك بسماء 2027)

تكتب اسمك، ينطلق صاروخ، وينفجر اسمك بالسماء من لمبات ومعه 2027. كل ما تفتح فمك تطلع ألعاب نارية. يفتح بالإنجليزي دايم، والعربي من زر اللغة.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الشخص مرسوم، والخطوط الحمراء = حدود المنطقة الآمنة). آخر صورتين في الصف الثاني قبل LUNA بدون قص الشخص. اشتغل في Preview على ويندوز (28-12) بسرعة 31، وأقل رقم 28. **الجوال باقي.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `MyName2027`.
2. من مجلد `Assets` اسحب المجلدات الأربعة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio` و `Fonts`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. في **Asset Browser** اضغط **+** ← `Segmentation Texture`. من **Inspector**: **Type** = `Portrait Segmentation`، وخل **Invert** بدون صح (كذا طلع الليل ورا الشخص في Preview).
6. في **Scene Hierarchy** اضغط **+** ← **Scene Object**، وسمّه `MyName2027`. من **Inspector** ← **Add Component** ← `MyName2027`.
7. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Font** | اسحب `QamoosTajawal-ExtraBold` |
| **Head** | اسحب `Head Binding` |
| **Background** | اسحب `Segmentation Texture`. لو فاضية: ليل خفيف فوق الصورة والوجه واضح |
| Arabic Fallback | مطفي. فعّله بس لو الاسم العربي على اللوحة طلع مقطع أو بالمقلوب |
| Numbers | مطفي. للتجربة بس. **شيله قبل النشر** |

8. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### وش نجرب
1. الليل ورا الشخص مو فوقه. لو طلع على الشخص بدل الخلفية: اعكس صح **Invert**.
2. اكتب `SARA` واضغط الصاروخ: يطلع تحت الذقن، ومع فتح الفم أو لمسة أو لحاله ينطلق، ويطلع الاسم و 2027.
3. اكتب `محمد`: الحروف متصلة وصحيحة على اللوحة وبالسماء.
4. افتح فمك: كرة من الفم وتنفجر ورا الشخص. والمس الشاشة: ألعاب نارية مكان الإصبع.
5. الزر الأخضر يرجع للكيبورد فاضي وبالإنجليزي.
6. مع **Numbers**: `FPS` الحين / أقل رقم، مع اسم طويل وألعاب نارية. لو أقل من 30 والخانة Background معبّاة: فضّها وقس مرة ثانية.
7. الأصوات، وما فيه أحمر في Logger.

## أرقام الضبط
- الأماكن والألوان وتغميق الشخص (`DIM`) وضوء الانفجار (`SHINE`): `Layout.ts`.
- فتحة الفم: `MOUTH` في `Rules.ts`. وقت الانتظار قبل الانطلاق: `TIME.hold`.
- قوة الليل الخفيف بدون قص: `tools/make_lights.py`.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui...` | خانة فاضية، أو Head Binding مو تحت Camera Object |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |
| الشاشة سودا أو الليل ما يطلع | فضّ خانة **Background** وجرب، وعلّمنا |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| قص الشخص: `Segmentation Texture` و `Invert` | [Segmentation](https://docs.lensstudio.com/develop/capabilities/ar/face/segmentation) |
| كاميرا ترسم على الخلفية بس: `Camera.maskTexture` و `renderLayer` و `LayerSet.makeUnique` | `StudioLib.d.ts`. مجرّبة في Preview |
| اللمبات: `MeshBuilder` و `RenderMeshVisual` | [Procedural Mesh](https://docs.lensstudio.com/develop/foundation/lens-studio-workflow/scene-set-up/procedural-mesh)، ومجرّبة في Draw Your Friend |
| `Head.onLandmarksUpdate`: 93 نقطة على الوجه | [Face Landmark](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark)، ومجرّبة في الفلاتر السابقة |
| `Text` والكيبورد و `touchBlocking` و `requireAsset` | مجرّبة في Name Egg |

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/n27
python3 tools/make_lights.py       # lights.png و night_soft.png من tools/lights و night.png
node tools/test.cjs /tmp/n27       # الفلتر نفسه على Lens Studio وهمي
node tools/test_rules.cjs /tmp/n27/Assets/Scripts
node tools/preview.cjs /tmp/n27    # preview/screens.png
```
`make_assets.cjs` يطلّع `lamp_*` و `streak_*` في `Assets/Textures`: انقلها لـ `tools/lights` وشغّل `make_lights.py`.
خطة التصميم في `DESIGN.md`.
