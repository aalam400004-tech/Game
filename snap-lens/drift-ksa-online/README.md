# Drift KSA أونلاين — درفت السعودية مع الناس 🚗💨

نسخة ثانية من `riyadh-drift` (الأصلي يبقى مثل ما هو). لعب حر مع ناس عشوائيين من سناب: ما فيها وقت ولا نقاط ولا فوز. كل واحد يفحط بكيفه، واسمه في سناب فوق سيارته.

![الشاشات](preview/screens.png)

## طريقة اللعب
- يفتح الفلتر على الشارع على طول، وتقدر تفحط من أول ثانية حتى لو ما فيه أحد. سناب يسأل اللاعب إذا يبي يلعب مع ناس، وإذا وافق يدور له وهو يلعب.
- إذا لقى ناس ترجع السيارات كلها لنفس المكان على طريق الملك فهد: 3 جنب بعض والباقي وراهم 14 متر، فما تتداخل. أول 3 ثواني ما فيه صدمات بينهم، وبعدها السيارات تصدم بعض.
- 🔥 😂 👏 تطلع فوق الاسم، والبوري يسمعه القريب. تظهر إذا فيه ناس بس.
- **غيّر السيارة** يفتح الكراج: السيارة واللون والوقت واللغة. وأنت في الكراج ما يشوفك أحد في الشارع.
- النقط الزرقاء في الخريطة هي الناس، والبعيد يوقف على طرفها.
- إذا ما لقى أحد أو انقطع الاتصال يدور من جديد لحاله (6 محاولات)، وإذا بقيت لحالك 12 ثانية يدور مجموعة ثانية. بعدها، أو إذا اللاعب رفض، يطلع مكان العدد زر **دوّر ناس**.

## الخطوات داخل Lens Studio
1. مشروع جديد من القالب Default (5.26)، واسحب مجلد `Assets` كله لـ Asset Browser.
2. في Scene Hierarchy: زر + ثم **Screen Image**.
3. في Asset Browser: زر + ثم **Connected Lens Module**.
4. كائن فاضي وعليه `Scripts/DriftKSA`. الخانات: **Ui** = الـ Screen Image، **Font** = `Fonts/QamoosTajawal-ExtraBold`، **Online** = الـ Connected Lens Module.
5. **Test Numbers** للتجربة بس (سطور الفحص، وفيها سطر NET). إذا كانت شغالة وما فيه بحث عن ناس في المعاينة، تدخل المعاينات مع بعض مباشرة. تنطفي قبل النشر.

التجربة بلاعبين: لوحتين Preview في Lens Studio. المتوقع في سطر NET: `on` و`PEOPLE 2`، و`SENT` و`GOT` يزيدون.

## اللي ينرسل للناس
مكان السيارة واتجاهها وسرعتها، ورقم السيارة واللون والتفاعل. ما نرسل اسم ولا صورة ولا كلام: الاسم يجي من سناب نفسه (`displayName`، اسم العرض مو اليوزر).
ممنوع نستخدم `getPixels` أو أي شي عليه `@exposesUserData` في هذا الفلتر، لأنه ما يجتمع مع Connected Lenses. عشان كذا الكراج يعرض السيارة المجسمة بدل الصورة.

## الملفات
`Online.ts` الاتصال والرسائل وحركة سيارات الناس · `Far.ts` مثلثات أقل للسيارات البعيدة (من `tools/make_far.cjs`) · `DriftKSA.ts` الشاشة والرسم · `Layout.ts` الأماكن (`SPOTS` أماكن البداية، `REACT` التفاعلات) · والباقي مثل `riyadh-drift`، وأدوات السيارات والشوارع هناك.

الأعداد في `Online.ts`: `PEOPLE` أقل عدد 2، ويدور لين 6، والحد 8. الرسائل 10 في الثانية للواحد، وتقل إذا زادوا الناس.

فحص: `tsc -p tools/tsconfig.json --outDir /tmp/on && node tools/test.cjs /tmp/on && node tools/preview.cjs /tmp/on`

## مصادر الـ API
- اللعب مع ناس عشوائيين على سناب: https://developers.snap.com/games/features/multiplayer
- `ConnectedLensModule` و`getMultiplayerSupportInfo`: https://docs.lensstudio.com/api/lens-scripting/ConnectedLensModule
- `MatchmakingConfig` و`lobbyMode`: https://docs.lensstudio.com/api/lens-scripting/ConnectedLensModule.MatchmakingConfig (وضع Open عليه علامة Camera Kit، فدخول ناس بعد ما تبدأ المجموعة غير مؤكد على سناب)
- حد الرسائل 350 في 5 ثواني: https://developers.snap.com/spectacles/spectacles-frameworks/spectacles-sync-kit/features/payload-and-rate-limits
- الباقي من `StudioLib.d.ts` (5.26) مثل `riyadh-drift`.
