# 🍿 Pop 1000 (pop-1000)

ضغطة تطلق فلفلة، والحبة تفقع وتسخّن اللي حولها: تفاعل متسلسل. 10 فلفلات، والهدف 1000. الفشار يتجمع حول وجهك. بدون كلام.

![الشاشات](preview/screens.png)

> الصورة محاكاة من نفس كود الفلتر (الشخص مرسوم، والخطوط الحمراء = حدود المنطقة الآمنة). اشتغل في Preview داخل Lens Studio 5.26 (28-12) بسرعة 30 إطار، ما عدا لوحة المتصدرين. **الجوال باقي.**

## الخطوات داخل Lens Studio

1. افتح **Lens Studio 5.26** ← اختر **Default**. بعدها **File ← Save As** وسمّه `Pop1000`.
2. من مجلد `Assets` اسحب المجلدات الثلاثة كاملة لـ **Asset Browser**: `Scripts` و `Textures` و `Audio`. خلها جنب بعض ولا تغيّر أسماءها.
3. في **Scene Hierarchy** اضغط **+** ← `Screen Image`. سمّها `UI`. لا تحط لها صورة.
4. اضغط **+** ← `Head Binding`. يطلع تحت **Camera Object ← Effects**، خله مكانه. واحذف **Face Occluder** اللي تحته.
5. اضغط **+** ← **Scene Object**، وسمّه `PopThousand`. من **Inspector** ← **Add Component** ← `PopThousand`.
6. عبّ الخانات:

| الخانة | وش تحط فيها |
|---|---|
| **Ui** | اسحب `UI` |
| **Head** | اسحب `Head Binding` |
| **Numbers** | خلها مقفلة. تنفتح للتجربة بس، تكتب FPS وحالة اللعبة على الشاشة |

7. **الجوال:** **File ← Send to Snapchat ← Send to All Snapchat**.

### لوحة المتصدرين
ما تحتاج تركيب ولا خانة: `Board.ts` يستخدم `LeaderboardModule` الموجود داخل Lens Studio، وسناب يفتح لوحته بنفسه. الزر يطلع بعد ما يستقبل سناب نتيجة الجولة. إذا ما استقبلها أو فشل الفتح، الزر يختفي واللعبة تكمل.

### وش نجرب
- **FPS** مع Numbers: أول فلفلة تفقع كل الحقل، وآخر الجولة لما يكون الراس مليان. `LOW` أقل رقم وصله.
- الفشار ثابت على الراس لما يتحرك ويميل ويتكلم.
- الوجه القريب: القدر يصغر وما يغطي الفم.
- ضغط سريع ورا بعض: ما تنقلب الكاميرا، والسحب يغيّر الفلتر عادي.
- الرقم القياسي يبقى بعد ما تقفل الفلتر.
- اللوحة على الجوال: هل يطلع الزر البنفسجي بعد النتيجة، وهل تفتح اللوحة وتتقفل وترجع اللعبة، وهل الأعلى أول. لو الزر ما طلع، صوّر رسالة `Board:` من Logger.

## أرقام الضبط
- الصعوبة: `HEAT.near` (أكبر = أسهل) و `BIG` في `Rules.ts`.
- تصغير القدر مع الوجه: `FIT` في `PopThousand.ts`. البعد عن الشفايف `gap`، وأصغر حجم `smallest`.
- الأداء: `FLASHES` و `BANGS` و `FLYING` و `RAIN`. وإذا نزل FPS عن `LOW_FPS` تختفي الومضات لحالها.
- لحاق الفشار بالراس: `follow` في `Face.ts`.

## لو صار خطأ

افتح **Window ← Logger** وصوّر الأحمر.

| المشكلة | الحل |
|---|---|
| `حط Screen Image في خانة Ui...` | خانة فاضية، أو Head Binding مو تحت Camera Object |
| `Board: ...` | رسالة من لوحة المتصدرين. الزر يختفي واللعبة تكمل |
| `ما لقيت ...` | المجلدات مو جنب بعض أو تغيّر اسمها |

## مصادر الـ API

| الاستخدام | المصدر |
|---|---|
| `LeaderboardModule`: `submitScore` و `show` | `StudioLib.d.ts` (Lens Scripting 387). و `require("LensStudio:LeaderboardModule")` من [Leaderboard](https://developers.snap.com/spectacles/about-spectacles-features/apis/leaderboard) |
| الرقم القياسي: `persistentStorageSystem.store` و `getInt` و `putInt` | `StudioLib.d.ts`، ومجرّب في Cup Toss Duel |
| `Head.onLandmarksUpdate`: 93 نقطة على الوجه | [Face Landmark](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark)، ومجرّبة في الفلاتر السابقة |
| `TouchStartEvent` و `touchBlocking` | [Touch Input](https://docs.lensstudio.com/develop/foundation/scripting/touch-input)، ومجرّبة في الفلاتر السابقة |
| `requireAsset` و `AudioComponent` و `ScreenTransform` | مجرّبة في الفلاتر السابقة |

⚠️ ما تأكد: السرعة على الجوال، ولوحة المتصدرين كلها، والأصوات.

## للمطوّر
```bash
tsc -p tools/tsconfig.json --outDir /tmp/p1
node tools/test.cjs /tmp/p1       # الفلتر نفسه على Lens Studio وهمي
node tools/test_rules.cjs /tmp/p1/Assets/Scripts/Rules.js
node tools/preview.cjs /tmp/p1    # preview/screens.png
```
يحتاج `playwright`. خطة التصميم وترتيب توليد الصور والأصوات في `DESIGN.md`.
