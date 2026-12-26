# لا تنام!

النعاس يزيد، وترفع حواجبك عشان تصحى. إذا نمت تنحفظ صورتك ويرسمون عليها نظارة وشنب. جولة 13 ثانية، بدون كلام (رمز Zzz معتمد). الجهاز: **ويندوز**.
المطلوب يطلع مثل `preview/film.mp4` و `preview/all.png`: مركبة من نفس ملفات `Assets/` ونفس حسابات `Rules.ts`.

## أول شي قبل باقي الفلتر (شرط المدير)
قراءة غمض العين على الجوال **مع النظارات، ومع عيون ضيقة**، وبدون نظارات، ومع النظر لتحت. اطبع القراءة الخام و `face.shut` و `face.closed`.
- إذا الرمشة العادية تخسّر: ارفع `EYES.asleep`، وهذا قرار المدير.
- إذا ما يحس بالغمض: نزّل `EYES.shut`.
- جرب بعدها رفع الحواجب بنفس الطريقة. إذا ما ضبط شي بلّغ المدير.

## من مستندات سناب
- **التعابير:** `faceMesh.control.onExpressionWeightsUpdate`، ومنها `EyeBlinkLeft` و `EyeBlinkRight` و `BrowsUpLeft` و `BrowsUpRight`. القيم بين 0 و1 وما توصل الطرفين. الكائن لازم يبقى شغال، وتخفيه من Color Mask. [Face Expressions](https://docs.lensstudio.com/develop/capabilities/ar/face/face-expressions)، [Expressions](https://docs.lensstudio.com/api/lens-scripting/Expressions)
- **حفظ اللقطة:** `deviceCameraTexture.copyFrame()` يرجع `Texture` ثابت. [Texture](https://docs.lensstudio.com/api/lens-scripting/Texture)
- **الجفون:** `FaceStretchVisual.setFeatureWeight`، من -0.5 إلى 2. ميزة وحدة تنزل الجفن العلوي. [Face Stretch](https://docs.lensstudio.com/develop/capabilities/ar/face/face-stretch)
- **أماكن الوجه:** `Head.onLandmarksUpdate`، وخريطة الأرقام في [Face Landmarks](https://docs.lensstudio.com/develop/capabilities/ar/face/face-landmark).

## كل لقطة
`face.step(blinkLeft, blinkRight, brows, dt)` وبعدها `round.step(face, dt)` يرجع الأحداث:

| الحدث | وش يصير |
|---|---|
| `start` | أول رفعة حواجب. الوجه الأصفر يختفي، وتبدأ `lullaby` تدور، وصوت `wake`. |
| `wake` | صوت `wake`، و `SPARKS` حول الوجه تختفي في 0.4 ثانية. |
| `keep` | رمشة: احفظ `copyFrame()` مع أماكن الوجه في نفس اللقطة. مرة بالثانية كحد أعلى. |
| `asleep` | غمض أكثر من نص ثانية: احفظ اللقطة الحين، وابدأ الخسارة. |
| `full` | امتلى العداد: استخدم لقطة آخر `keep`، وإذا ما فيه استخدم الحين. |
| `win` | صوت `win`، و `sun_glow` و `sun_big` و `WIN_SPARKS`، وبعد ثانية `again`. |

- الشاشة وقت اللعب: `night(sleep, faceTop, chin)`، القمر على `arcAt(time / ROUND.length)`، العداد، و `ZEDS` لما النعاس فوق .5. نعّم `sleep` المعروض شوي.
- قوة الجفون = `sleep * .5` تقريباً. القراءة تجي من الكاميرا، بس تأكد إن تنزيل الجفون ما يأثر عليها.
- بدون وجه: لا تنادي `round.step`، والجولة تنتظر. إذا رجع وجه سو `Face` جديد.
- `lullaby` توقف عند الخسارة والفوز.

## الخسارة (الأوقات في `LOST`، من لحظة الخسارة)
1. اللقطة تملي الشاشة بإطار أبيض ووميض، مع `shutter`، وبعد 0.3 صوت `snore`.
2. `glasses_1` إلى `8` ثم `moustache_1` إلى `8` بحساب `drawn`، والقلم عند `PEN`، و `scribble` مع كل وحدة.
3. `shrink`: الصورة تصغر لين تدخل `photo_frame`. الجزء اللي يظهر منها `photoCrop`.
4. `star` و `heart` بحجم `pop` مع صوت `pop`، وبعدها زر `again`.

الرسم على الصورة المجمدة، فما يحتاج تتبع: مكانه من أماكن الوجه المحفوظة معها.
- النظارة تنحط على نص المسافة بين العيون، وتلف معها، ومقياسها المسافة بين العيون / `GAP`.
- **الشنب فوق الشفايف دايماً:** إذا `MOUSTACHE_LOW` نزل تحت أعلى الشفة، ارفعه.
- شروط المدير: الرسم مضحك مو مهين، وما يغطي العيون ولا الفم. القلم يمر فوق الوجه لحظة بس.

`again` هو الشي الوحيد اللي ينضغط، وينادي `round.again()` وتبدأ الجولة على طول.

## الصعوبة
لازم رفعة كل ثانية ونص تقريباً. اللي ما يرفع يخسر بعد 5 ثواني. التثبيت على الرفع ما ينفع، والغمزة ما تخسّر. الأرقام من لاعبين مصنوعين بالحساب، وتتضبط من `ROUND` بعد التجربة.

## الملفات
- `python3 tools/make_audio.py` ثم `node tools/make_assets.cjs`. كلها مولدة عندنا، واللحن من تأليفنا. ما أحد سمع الأصوات للحين.
- `tools/test_rules.cjs`: 72 نوع لاعب (عيون ضيقة، حواجب عالية، قراءة مهزوزة، 15 إلى 60 لقطة) مع رمشات لين 0.3 ثانية. مو وجوه حقيقية.
- الأيقونة: `preview/icon.png` مقاس 320x320. مجموع `Assets` حوالي 2 ميقا.
