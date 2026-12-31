# 🎈 Pop Into 2027 (بالون 2026)

ليل ورا الشخص، وبالون 2026 فوق راسه، وعداد لين 12 الليل بوقت الجوال. البالون يكبر لحاله، وعند الصفر ينفجر وتطلع 2027 ذهبية وألعاب نارية. اللي يفتحه بعد 12 يشوف 3-2-1 ثم نفس المفاجأة.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر. الصورتين الأولى بالصف الثاني بدون قص الشخص. **ما تجرب في Lens Studio ولا على الجوال إلى الحين.**

## الخطوات داخل Lens Studio

نفس خانات My Name 2027، فأسرع طريقة: افتح مشروعه و **File ← Save As** باسم `PopInto2027`، واحذف منه الكائن `MyName2027` ومجلداته الأربعة، ثم كمل من 2 وتخطى 3 و4 و5. أو من الصفر:

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `PopInto2027`.
2. من مجلد `Assets` اسحب المجلدات الأربعة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio` و `Fonts`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. في **Asset Browser** اضغط **+** ← `Segmentation Texture`. من **Inspector**: **Type** = `Portrait Segmentation`، وخل **Invert** بدون صح.
6. في **Scene Hierarchy** اضغط **+** ← **Scene Object**، وسمّه `PopInto2027`. من **Inspector** ← **Add Component** ← `PopInto2027`.
7. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Font** | اسحب `QamoosTajawal-ExtraBold` |
| **Head** | اسحب `Head Binding` |
| **Background** | اسحب `Segmentation Texture` |
| Numbers | مطفي. للتجربة بس |
| Test Left | **0**. للتجربة بس: كم ثانية باقي للصفر، و `-1` = بعد 12 |

8. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### ⛔ قبل النشر
**Test Left = 0** و **Numbers** مطفي. لو Test Left مو 0 تنكتب كلمة `TEST` فوق على الشاشة، فلا ترفعه وهي ظاهرة.

### وش نجرب
1. **ساعة الجوال (أهم شي):** مع Test Left = 0 و Numbers شغال، العداد يساوي الباقي فعلاً لـ12 الليل بتوقيت جهازك. سطر `PHONE` يكتب الساعة، و `UTC 3` بالسعودية. لو طلع `UTC 0` أو العداد زايد 3 ساعات: **لا ترفع** وعلّمني.
2. Test Left = `15`: العداد يوصل 11، ثم أرقام كبيرة من 10 على البالون مع tick، ثم انفجار و 2027 مكان العداد.
3. Test Left = `-1`: ثلاثة، اثنين، واحد، ثم نفس المفاجأة. ما يطلع عداد أصفار.
4. بعد 3 ثواني من الانفجار: لمسة أو فتحة فم نص ثانية تعيد من 3. الضحك العادي ما يعيد.
5. الأرقام وسط اللوحة ووسط البالون، والرقم الكبير له إطار غامق.
6. الأصوات: موسيقى هادية قبل، وتوقف مع آخر 10. الإيقاع ما يغطي الانفجار.
7. `FPS` وقت الانفجار، وما فيه أحمر في Logger.

## أرقام الضبط
- الأوقات: `TIME`، والبالون: `AIR` في `Rules.ts`. الأماكن والأحجام والألوان: `Layout.ts`.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui...` | خانة فاضية، أو Head Binding مو تحت Camera Object |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |
| الليل فوق الشخص | اعكس صح **Invert** |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| وقت الجوال: `new Date()` | [LocalizationSystem](https://developers.snap.com/lens-studio/api/lens-scripting/classes/Built-In.LocalizationSystem) يستخدم `Date`. واحد في [منتدى Lens Studio](https://support.lensstudio.snapchat.com/hc/en-us/community/posts/360073175311/comments/360012813291) قال إن الوقت المكتوب طلع له UTC، فلازم نتأكد على الجوال |
| قص الشخص والكاميرات و `MeshBuilder` و `Text` و `requireAsset` | مجرّبة في My Name 2027 |
| إطار الرقم: `Text.outlineSettings` | `StudioLib.d.ts` |

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/pop
node tools/test.cjs /tmp/pop       # الفلتر نفسه على Lens Studio وهمي وساعة وهمية: قبل الصفر وعنده وبعده
node tools/preview.cjs /tmp/pop    # preview/screens.png
```
خطة التصميم في `DESIGN.md`، وبعدها انتقل العداد للصدر بطلب المدير.
