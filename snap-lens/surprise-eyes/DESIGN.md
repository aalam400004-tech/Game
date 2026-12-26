# عيون الدهشة

ترفع حواجبك فتكبر عيونك ويصغر فمك، وتنزلها فيرجع وجهك بنطة. بدون أي كلام ولا ضغط. الجهاز: **ويندوز**.
المطلوب يطلع مثل `preview/film.mp4` و `preview/all.png`: مركبة من نفس ملفات `Assets/` ونفس حسابات `Rules.ts`.

## أول شي قبل باقي الفلتر (شرط المدير)
قراءة الحواجب على الجوال **مع النظارات** وبدونها، ومع غرة تغطي الحواجب، ومع حواجب مرفوعة طبيعي، وبإضاءة ضعيفة. اطبع القراءة الخام وناتج `Brow.read`. إذا ما وصلت 1 بسهولة نزّل `BROW.span`، وإذا اشتغلت لحالها كبّر `BROW.dead`. إذا ما ضبطت مع النظارات بلّغ المدير.

## من مستندات سناب
- **الحواجب:** `faceMesh.control.onExpressionWeightsUpdate` يعطي `names` و `values`، ومنها `BrowsUpLeft` و `BrowsUpRight` و `BrowsUpCenter`. القراءة = متوسط اليسار واليمين. المستند ما يذكر مدى القيم، و `Rules.ts` يفترض 0 إلى 1، فتأكد. [FaceRenderObjectProvider](https://docs.lensstudio.com/api/lens-scripting/FaceRenderObjectProvider)، [Expressions](https://docs.lensstudio.com/api/lens-scripting/Expressions)
- **التكبير:** `LiquifyVisual` فيه `intensity` و `radius`، ويأثر على كل شي مرسوم وراه. المستند يقول إنه يكبر ويصغر أي جزء من الوجه، لكن ما يذكر المدى ولا إشارة التصغير. [Distort](https://docs.lensstudio.com/develop/capabilities/ar/face/distort)، [LiquifyVisual](https://docs.lensstudio.com/api/lens-scripting/LiquifyVisual)
- **البديل:** `FaceStretchVisual.setFeatureWeight`، من -0.5 إلى 2. [Face Stretch](https://docs.lensstudio.com/develop/capabilities/ar/face/face-stretch)
- **أماكن الوجه:** `Head.onLandmarksUpdate`، وخريطة الأرقام في [Face Landmarks](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark).
- `BrowsRaisedEvent` ما يكفي لحاله، لأنه يعطي لحظة الرفع بس، وإحنا نحتاج التغيير يمشي مع الحواجب.

## كل لقطة
1. `level = springy.step(brow.read(raw, dt), dt)`
2. `sounds = moments.step(level, dt)`
3. `k = look(level, moments.held)`
4. أربع دوائر بالترتيب: العين اليسار `k.left`، اليمين `k.right`، الفم `k.mouth`، وبعدها أعلى الراس `k.top` فوقهم.

## الدوائر
- الأرقام في `REACH` أجزاء من المسافة بين العيون. مركز العين يرتفع `eyeUp`، ومركز أعلى الراس من بين العيون ويرتفع `topUp`.
- **بعد القياس في Lens Studio:** أرقام `LOOK` صارت قيمة `intensity` نفسها، و 1 يعني بدون تغيير. النقطة على بعد r (من 0 في النص إلى 1 عند الحد) تعرض الصورة من بعد `r ^ intensity`، فاللي في النص بالضبط يكبر أكثر شي. عشان كذا مركز العين صار على البؤبؤ.
- دائرة الفم كبرت إلى 0.7 لأن الفم الحقيقي أعرض من المرسوم، وما توصل حد الذقن بتأثير واضح. جربناها على صورة وجه حقيقي.

## المراحل
| المرحلة | وش يصير |
|---|---|
| أول 0.7 ثانية | يتعلم وضع الحواجب الطبيعي، والوجه ما يتغير. |
| التعليم | الوجه الأصفر `hintFrame(t)` في مكان `hintPlace(chin)`: تحت الذقن دايماً، ويصغر إذا الوجه قريب (شرط المدير). يختفي في 0.25 لما `moments.learned`، وما يرجع. |
| الرفع | الوجه يتغير مع الحواجب لحظة بلحظة. |
| التثبيت أكثر من 0.6 | العيون ترجف، و `RAYS` تطلع بشفافية `k.rays`. |
| النزول | يرجع بنطة، وهي من `Springy`. |
| ضاع الوجه | `brow.reset()` و `moments.reset()` و `springy` على صفر، والوجه الأصفر يختفي لين يرجع وجه. |

الوجه الأصفر والخطوط ترسم بعد الدوائر عشان ما تتشوه. وجه واحد بس.
إذا الذقن تحت y=1340 تقريباً ما يبقى مكان تحته، فالوجه الأصفر يغطي جزء منه.

## الأصوات
- `rise`: اختر `rise_1` ثم `2` ثم `3` بالدور. ناعم ومنخفض (300 إلى 780 هرتز)، وما ينعاد قبل `QUIET` عشان ما يزعج (شرط المدير).
- `wobble` مرة وحدة مع بداية الرجفة، ويوقف إذا نزلت الحواجب. `back` مع الرجعة.
- كلها مسموعة في `preview/film.mp4` بأوقاتها.

## الملفات
- `python3 tools/make_audio.py` ثم `node tools/make_assets.cjs`. كلها مولدة عندنا.
- `tools/test_rules.cjs`: حواجب من منخفضة لمرتفعة طبيعي مع قراءة مهزوزة، وسرعات لقطات مختلفة، ومكان الوجه الأصفر. كلها على أرقام مصنوعة، مو وجوه حقيقية.
- الأيقونة: `preview/icon.png` مقاس 320x320. مجموع `Assets` أقل من نص ميقا.
