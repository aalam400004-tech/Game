# Drift KSA — درفت السعودية 🚗💨

لعبة تفحيط في شوارع الرياض: تختار سيارتك ولونها والوقت (نهار، غروب، ليل)، وعندك 90 ثانية تجمع نقاط التفحيط.
تبدأ على طريق الملك فهد مستقيم وواسع (4 مسارات كل جهة) وبرج المملكة قدامك. الشوارع بأسمائها وترتيبها في الرياض، لكنها مستقيمة وأقرب لبعض عشان التفحيط. تفتح بالعربي، وزر English يقلبها إنجليزي.

![الشاشات](preview/screens.png)

## طريقة اللعب
- **دعسة** تمشي، **يمين ويسار** تلف، **فرامل** توقف وترجع ورا، **جلنط** مع لفة يبدأ التفحيط. اثبت على الدعسة واللفة عشان يكمل.
- النقاط في الثانية = الزاوية × السرعة ÷ 40، ومن 40° ضعف. الكومبو يزيد كل ثانيتين لين x5، والصدمة تضيّع الكومبو بس. كل لفة كاملة +100.
- الرقم القياسي والسيارة ولونها محفوظة في الجوال.

## الخطوات داخل Lens Studio
1. مشروع جديد من القالب Default (5.26)، واسحب مجلد `Assets` كله لـ Asset Browser. لا تغيّر أسماء المجلدات.
2. في Scene Hierarchy: زر + ثم **Screen Image**.
3. أضف كائن فاضي، وحط عليه السكربت `Scripts/DriftKSA`.
4. في خاناته: **Ui** = الـ Screen Image، و**Font** = `Fonts/QamoosTajawal-ExtraBold`. خانة **Numbers** للتجربة بس، وتنشال قبل النشر.
5. ما يحتاج Head Binding ولا أي مجسم: السكربت يسوي الكاميرا والمدينة والسيارات بنفسه.

أماكن الأزرار واللوحات إذا ما اشتغل ملء الشاشة رقمين في `Layout.ts`: `LIFT` و`DROP`.

الأزرار تكون تحت خالص إذا دخل سناب وضع ملء الشاشة (يدخله لحاله مع أول لمسة في فلاتر الألعاب)، وترتفع فوق أزرار سناب إذا ما دخله.

## تبديل سيارة
حط ملفاتها الجديدة في `assets/cars2/الاسم` بنفس الأسماء (`car.glb` و`car.json` و`body` و`mask` و`gloss` و`wheel`)، ثم شغّل `take_assets.py` و`pack_models.cjs assets`. ما يتغير شي في الكود.
إذا المجسم من برا (GLB أو FBX): `python3 tools/bring_car.py elantra car.glb` (وللشاص زيد `--edgy --steel 0.15`) يضبط المقاس والاتجاه، ويفصل الكفرات، ويطلع كل الملفات هذي وصورة شاشة البداية. يعرف القطع من أسماء المواد: paint وglass وlights وwheel.
كل سيارة طبقتين: `_body` تنصبغ باللون المختار، و`_coat` فوقها فيها الزجاج واللمبات واللمعة. وطبقة ثالثة للانعكاس: `tools/mirror.py` يحدد الأجزاء اللماعة ويرسم `mirror.png` (السماء والمباني حول السيارة)، واللعبة تحسب كل لحظة وش ينعكس. شغّله بعد تبديل أي سيارة وقبل `take_assets.py`. `_cut` صورة شاشة البداية.

## الملفات
`DriftKSA.ts` الشاشة والكاميرا · `Drive.ts` القيادة والنقاط · `World.ts` المدينة · `Models.ts` المجسمات (من `tools/pack_models.cjs assets`) · `Assets/Textures` و`Assets/Audio` من `tools/make_ui.cjs` ثم `tools/pack_art.py` (الشارع) ثم `tools/take_assets.py` (السيارات والأصوات) ثم `tools/list_assets.py` · `Paint.ts` الألوان · `Words.ts` الكلام باللغتين · `Layout.ts` الأماكن.

فحص: `tsc -p tools/tsconfig.json --outDir /tmp/rd && node tools/test.cjs /tmp/rd && node tools/preview.cjs /tmp/rd`

## مصادر الـ API
كلها من `StudioLib.d.ts` (5.26): `MeshBuilder`، `RenderMeshVisual`، `Camera` (Perspective و`fov` و`renderLayer` و`renderOrder`)، `LayerSet.makeUnique`، `ProceduralTextureProvider` (`createFromTexture` و`getPixels` و`setPixels`)، `ScriptScene.isFullScreen` و`OnFullScreenEnterEvent`، `persistentStorageSystem`، `touchSystem`.
وضع ملء الشاشة: https://developers.snap.com/lens-studio/features/games/best-practices
