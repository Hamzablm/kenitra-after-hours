// Each scene has a place, a suggestion, a clue, optional controls and
// one caption per still. Brackets are physical keys, including on AZERTY.
export const words={
 en:{
  menu:['Dar Lina','Café Atlas','Hiba','Petit taxi','Diouri','Bus 07','The car','The wedding','Coast road','The beach'],
  skip:'Skip to the outing',play:'Start at Dar Lina ↗',label:'Free roam   /   16:05',title:'An afternoon off',
  intro:'You’ve got a room by the station and 240 DH. Try the city on your own first. If you want an idea, pick a stop below.',
  back:'Previous',choose:'Pick a stop',next:'Next',again:'Start over',tip:'Show controls',direct:'Jump to Hiba’s car',views:'Views at this stop',
  wallet:'Wallet',friend:'Hiba',album:'Photos',link:'Link to this frame',
  fresh:'The button opens a new outing on desktop. To resume a trip use [Tab] → Saves. The numbers here follow one player’s day in the game. This page cannot read your save.',
  compare:'Compare three ways to end the day',data:'Run data',error:'The pictures didn’t load. Try refreshing. You can still start at Dar Lina.',
  method:'Three automated playthroughs. The pictures follow the taxi route, with two extra views from a repeat drive. All three finishes kept the furniture, one postcard, friendship at 3/10 and zero campaign missions. Times run from the start of each convoy to the beach on the game clock. Fares and timetables are fictional.',
  results:[
   ['Via Diouri','We spent 70 DH on the room, 9 on coffee, 9 on a taxi and 4 on the bus. The sky had gone dark by the time we reached the water.'],
   ['Straight to the car','We skipped the taxi and bus. We left the group before moving off, then loaded the save made at the station and took the coast road.'],
   ['A change of mind','We left on Diouri and saved. That save brought us back alone. The earlier one put us back in the moving convoy, all the way to Mehdia.']
  ],
  stops:[
   ['Dar Lina','Make the room yours','The train passes just outside the glass doors. Start with a bare tiled floor or spend 70 DH on a rug, a sofa and cushions.',
    'Press [Tab] → Apartment → Furnish the salon. Close the phone with [Tab]. Walk straight through the doorway. The café tables are outside.',['The key','A new rug']],
   ['Café Atlas','Coffee in the square','Look for the red table facing the station. Pick an empty chair and stay long enough for a cup.',
    'Stand beside the chair. Press [E] to sit and [E] again for coffee. A cup costs 9 DH. Move to stand up.',['At the table','Coffee']],
   ['Place de la Gare','Meet Hiba','Head for the juice cart. Hiba knows who owns the red hatchback. Have a chat, then decide how to get around.',
    'Use [Tab] → Contacts to locate Hiba. Press [G] to walk there, then [E] to talk. If she has moved, check her position again.',['By the cart']],
   ['Gare → Diouri','Hail a petit taxi','Walk past the cart to the blue 07 sign. Here you can hail a red taxi. A short ride to Diouri costs 9 DH.',
    'Pick [Tab] → Transit → Find a stop, then [G]. At the sign open Transit again and choose Diouri. Hold [Shift] to pass the time. Press [C] to look through the windscreen.',['Blue sign','Petit taxi']],
   ['Rue Mohamed Diouri','Find the other stop','Look along the opposite pavement after you get out. The stop for the station is about 33 metres away.',
    'At the drop-off point open [Tab] → Transit → Walk to the opposite stop. Press [G] to cross. If you’ve walked away, return to the sign first.',['Drop-off','Opposite side']],
   ['Diouri → Gare','Catch the 07 back','The blue bus with the yellow roof takes you back to the square. Keep 4 DH for the fare.',
    'Press [E] at the stop and hold [Shift] while you wait. Once you are on board and moving, tap [E] to request the next stop. Wait for the doors.',['On board','Back at Gare']],
   ['Avenue Al Qadissia','Borrow the teal car','Follow the row of parked cars. Look for Hiba’s hatchback by the street sign. The front doors work on both sides.',
    'Choose [Tab] → Contacts → Hiba’s teal hatchback. Press [G] to reach the door and [F] to get in.',['Front door','At the wheel']],
   ['Place de la Gare','Two short honks','Listen for the wedding cars. A dry afternoon helps. The people nearby, weather and time can change the invitation. You can always keep going on your own.',
    'If the wedding invitation appears, press [Y] then tap [J] twice. You can also look for The wedding cars in Contacts. [Backspace] declines or leaves. Leave Story closed.',['Invitation','Ribbons']],
   ['Diouri → Mehdia','Keep them in sight','A car and a van follow you out of town. Take the turn slowly. Watch the light change as you head for the ocean.',
    'Use [G] for the guided drive. Drag to look behind. Steer or brake to take the wheel. To head for the beach on your own, use [N] then [G].',['Diouri','Behind you','Sunset','Night']],
   ['Mehdia Plage','One last photograph','Look for the 07 stop again. Step out by the water. If the wedding cars made it with you, there’s a postcard to keep.',
    'Stop, press [F] and check [Tab] → Photos. Download the picture separately. In Saves, choose a slot or Export JSON. Use Open backup to come back and save to a slot.',['Arrival','On foot','After reload']]
  ]
 },
 fr:{
  menu:['Dar Lina','Café Atlas','Hiba','Petit taxi','Diouri','Bus 07','La voiture','Le cortège','La route','La plage'],
  skip:'Aller à la balade',play:'Partir de Dar Lina ↗',label:'Balade libre   /   16 h 05',title:'Un après-midi de libre',
  intro:'Une chambre près de la gare et 240 DH en poche. Partez au hasard. Envie d’une idée pour la suite ? Choisissez une étape.',
  back:'Retour',choose:'Étape',next:'Suite',again:'Début',tip:'Voir les commandes',direct:'Passer à la voiture de Hiba',views:'Vues de cette étape',
  wallet:'En poche',friend:'Hiba',album:'Photos',link:'Lien vers cette image',
  fresh:'Le bouton lance une nouvelle partie sur ordinateur. Pour reprendre une balade, ouvrez [Tab] → Sauvegardes. Les compteurs suivent la partie illustrée. Cette page ne lit aucune sauvegarde.',
  compare:'Comparer trois fins de journée',data:'Données des trajets',error:'Les images sont indisponibles. Rechargez la page ou partez directement de Dar Lina.',
  method:'Trois parties automatisées. Les images viennent du trajet en taxi. Deux vues supplémentaires ont été prises en refaisant le parcours. Dans les trois cas, le salon est meublé, une carte postale est conservée et l’amitié atteint 3/10 sans terminer de mission. Les heures indiquent le départ du cortège et l’arrivée à la plage dans le jeu. Les tarifs et les horaires sont fictifs.',
  results:[
   ['Par Diouri','70 DH pour le salon, 9 pour le café, 9 pour le taxi et 4 pour le bus. La nuit était tombée à l’arrivée au bord de l’eau.'],
   ['Directement en voiture','On a laissé tomber le taxi et le bus. Après avoir quitté le cortège avant le départ, on a chargé la sauvegarde de la gare et pris la route de la côte.'],
   ['Changement de programme','On a quitté le cortège rue Diouri. La sauvegarde faite à cet endroit nous a laissés seuls. La précédente nous a permis de reprendre la route avec les autres jusqu’à Mehdia.']
  ],
  stops:[
   ['Dar Lina','Un salon à votre goût','Le train passe juste derrière la baie vitrée. Gardez le carrelage apparent ou offrez-vous un tapis, un canapé et des coussins pour 70 DH.',
    'Ouvrez [Tab] → Appartement → Meubler le salon. Fermez le téléphone avec [Tab]. Sortez tout droit. Les tables du café sont dehors.',['Les clés','Le tapis']],
   ['Café Atlas','Un café sur la place','Cherchez la table rouge face à la gare. Installez-vous le temps d’un café.',
    'Près de la chaise, appuyez sur [E] pour vous asseoir, puis à nouveau sur [E] pour commander. Le café coûte 9 DH. Avancez pour vous lever.',['En terrasse','Le café']],
   ['Place de la Gare','Faire la connaissance de Hiba','Repérez le chariot à jus. Hiba sait à qui appartient la voiture rouge. Prenez le temps de discuter avant de choisir votre moyen de transport.',
    'Dans [Tab] → Contacts, localisez Hiba. Appuyez sur [G] pour la rejoindre et sur [E] pour discuter. Si elle s’est déplacée, localisez-la à nouveau.',['Au chariot']],
   ['Gare → Diouri','Héler un petit taxi','Dépassez le chariot pour trouver le panneau bleu du 07. Un petit taxi rouge vous emmène jusqu’à Diouri pour 9 DH.',
    'Choisissez [Tab] → Transports → Trouver un arrêt, puis [G]. Une fois à l’arrêt, retournez dans Transports et choisissez Diouri. Maintenez [Maj] pour accélérer le temps. Appuyez sur [C] pour voir à travers le pare-brise.',['Le panneau','Le taxi']],
   ['Rue Mohamed Diouri','Repérer le bon trottoir','En descendant, regardez de l’autre côté de la rue. L’arrêt en direction de la gare se trouve à environ 33 mètres.',
    'Au point de dépose, ouvrez [Tab] → Transports → Rejoindre l’arrêt d’en face à pied. Appuyez sur [G] pour traverser. Si le choix a disparu, revenez près du panneau.',['La dépose','En face']],
   ['Diouri → Gare','Rentrer par le 07','Le bus bleu au toit jaune vous ramène sur la place. Prévoyez 4 DH pour le retour.',
    'Appuyez sur [E] à l’arrêt et maintenez [Maj] pour raccourcir l’attente. Une fois le bus en marche, appuyez sur [E] pour demander le prochain arrêt. Attendez l’ouverture des portes.',['À bord','À la gare']],
   ['Avenue Al Qadissia','Emprunter la citadine','Longez les voitures garées jusqu’à la citadine turquoise de Hiba, près de la plaque de rue. Les deux portes avant s’ouvrent.',
    'Choisissez [Tab] → Contacts → La citadine turquoise de Hiba. Appuyez sur [G] pour rejoindre la portière, puis sur [F] pour monter.',['À la portière','Au volant']],
   ['Place de la Gare','Deux coups de klaxon','Tendez l’oreille. Le cortège préfère les après-midi secs. L’invitation dépend aussi de l’heure et des personnes présentes. Libre à vous de continuer votre chemin.',
    'Si l’invitation au mariage apparaît, appuyez sur [Y] puis deux fois sur [J]. Vous pouvez aussi chercher Le cortège dans Contacts. [Retour arrière] permet de refuser ou de partir. Laissez l’histoire de côté.',['Invitation','Rubans']],
   ['Diouri → Mehdia','Garder le groupe en vue','Une voiture et une camionnette vous suivent. Ralentissez avant le virage. Le soleil descend en chemin vers l’océan.',
    'Appuyez sur [G] pour la conduite guidée. Faites glisser la souris pour regarder derrière. Tournez ou freinez pour reprendre le volant. Pour aller à la plage en solo, utilisez [N] puis [G].',['Diouri','Derrière','Crépuscule','Nuit']],
   ['Mehdia Plage','Une dernière photo','Retrouvez le panneau du 07 et descendez près de l’eau. Si le cortège est arrivé au complet, une carte postale vous attend.',
    'À l’arrêt, appuyez sur [F], puis ouvrez [Tab] → Photos. Téléchargez la photo séparément. Dans Sauvegardes, choisissez un emplacement ou Exporter en JSON. Après Ouvrir une copie, enregistrez la partie.',['Arrivée','À pied','Reprise']]
  ]
 },
 ar:{
  menu:['دار لينا','مقهى الأطلس','هبة','الطاكسي','الديوري','الحافلة 07','السيارة','الموكب','طريق الساحل','الشاطئ'],
  skip:'انتقل إلى الجولة',play:'ابدأ من دار لينا ↗',label:'تجوال حر   /   16:05',title:'عشية في القنيطرة',
  intro:'عندك غرفة قرب المحطة وفي جيبك 240 درهماً. اكتشف المدينة على راحتك. وإذا احتجت إلى فكرة، اختر محطة من الجولة.',
  back:'السابق',choose:'اختر محطة',next:'التالي',again:'البداية',tip:'أظهر الأزرار',direct:'انتقل إلى سيارة هبة',views:'صور هذه المحطة',
  wallet:'في الجيب',friend:'هبة',album:'الصور',link:'رابط هذه الصورة',
  fresh:'يفتح الزر جولة جديدة على الحاسوب. لمتابعة جولة سابقة افتح [Tab] ثم الحفظ. الأرقام تخص الجولة المصوّرة هنا. هذه الصفحة لا تقرأ بيانات لعبتك.',
  compare:'ثلاث طرق لإنهاء اليوم',data:'بيانات الجولات',error:'تعذّر تحميل الصور. أعد تحميل الصفحة أو ابدأ من دار لينا مباشرة.',
  method:'ثلاث جولات آلية. الصور من جولة سيارة الأجرة مع صورتين إضافيتين عند إعادة الطريق. انتهت كل جولة بصالون مفروش وبطاقة بريدية واحدة وصداقة مع هبة بدرجة 3 من 10، من دون إتمام أي مهمة من القصة. الساعات تشير إلى انطلاق الموكب والوصول إلى الشاطئ بحسب توقيت اللعبة والأسعار والمواعيد خيالية.',
  results:[
   ['عبر الديوري','صرفنا 70 درهماً على الصالون و9 على القهوة و9 على سيارة الأجرة و4 على الحافلة. حلّ الليل قبل أن نصل إلى البحر.'],
   ['مباشرة إلى السيارة','استغنينا عن سيارة الأجرة والحافلة. غادرنا الموكب قبل الانطلاق، ثم فتحنا النسخة المحفوظة عند المحطة وأخذنا طريق الساحل.'],
   ['غيّرنا رأينا','غادرنا الموكب في شارع الديوري وحفظنا اللعبة. عدنا وحدنا عند فتح هذه النسخة. أما النسخة السابقة فأعادتنا إلى الموكب وأكملنا الطريق إلى المهدية.']
  ],
  stops:[
   ['دار لينا','صالون على ذوقك','يمر القطار أمام الباب الزجاجي. يمكنك أن تترك الزليج ظاهراً أو تشتري زربية وأريكة ووسائد مقابل 70 درهماً.',
    'افتح الهاتف بزر [Tab] واختر الشقة ثم «أثّث الصالون». أغلق الهاتف بزر [Tab]. اخرج من الباب أمامك وستجد طاولات المقهى في الخارج.',['المفتاح','الزربية']],
   ['مقهى الأطلس','قهوة في الساحة','ابحث عن الطاولة الحمراء المقابلة للمحطة. اختر كرسياً فارغاً وخذ وقتك مع فنجان قهوة.',
    'قف قرب الكرسي واضغط [E] للجلوس، ثم [E] مرة أخرى لطلب القهوة. ثمنها 9 دراهم. تحرّك لتقف.',['على الرصيف','القهوة']],
   ['ساحة المحطة','تعرّف على هبة','اتجه إلى عربة العصير. هبة تعرف صاحب السيارة الحمراء. تحدّث معها قبل أن تختار كيف تتابع جولتك.',
    'افتح [Tab] ثم جهات الاتصال وابحث عن هبة. اضغط [G] لتصل إليها و[E] لتتحدث معها. إذا غيّرت مكانها ابحث عنها مرة أخرى.',['عند العربة']],
   ['من المحطة إلى الديوري','خذ طاكسي صغيراً','تجاوز عربة العصير وابحث عن اللوحة الزرقاء رقم 07. من هنا تأخذك سيارة أجرة حمراء إلى الديوري مقابل 9 دراهم.',
    'افتح [Tab] ثم النقل واختر «ابحث عن موقف». اضغط [G]. عند اللوحة افتح النقل مرة أخرى واختر الديوري. استمر بالضغط على [Shift] لتسريع الوقت. اضغط [C] لتنظر من الزجاج الأمامي.',['اللوحة','الطاكسي']],
   ['شارع محمد الديوري','ابحث عن الموقف المقابل','بعد النزول انظر إلى الرصيف المقابل. يبعد موقف الحافلة المتجهة إلى المحطة نحو 33 متراً.',
    'في نقطة النزول افتح [Tab] ثم النقل واختر «سير على رجليك للموقف المقابل». اضغط [G] للعبور. إذا اختفى الخيار، عُد إلى اللوحة أولاً.',['عند النزول','في الجهة المقابلة']],
   ['من الديوري إلى المحطة','ارجع بالحافلة 07','الحافلة الزرقاء ذات السقف الأصفر تعيدك إلى الساحة. احتفظ بأربعة دراهم للتذكرة.',
    'اضغط [E] عند الموقف واستمر بالضغط على [Shift] لتقليل وقت الانتظار. بعد الصعود وانطلاق الحافلة، اضغط [E] لطلب النزول في الموقف التالي. انتظر حتى تفتح الأبواب.',['في الحافلة','عند المحطة']],
   ['شارع القادسية','استعر سيارة هبة','امشِ بمحاذاة السيارات المتوقفة حتى تصل إلى السيارة الفيروزية قرب لوحة اسم الشارع. يمكنك الركوب من أيّ من البابين الأماميين.',
    'افتح [Tab] ثم جهات الاتصال واختر «سيارة هبة الفيروزية». اضغط [G] لتصل إلى الباب ثم [F] للركوب.',['عند الباب','خلف المقود']],
   ['ساحة المحطة','منبّهان قصيران','أنصت لموكب العرس. تزداد فرص لقائه في يوم صحو بعد الظهر. تختلف الدعوات حسب الساعة ومن حولك. يمكنك دائماً أن تواصل جولتك وحدك.',
    'عندما تظهر دعوة العرس اضغط [Y] ثم [J] مرتين. يمكنك أيضاً البحث عن «موكب العرس» في جهات الاتصال. للرفض أو المغادرة اضغط [Backspace]. لا حاجة لفتح القصة.',['الدعوة','الشرائط']],
   ['من الديوري إلى المهدية','ابقَ قريباً من الموكب','تتبعك سيارة وشاحنة صغيرة. خفّف السرعة قبل المنعطف وراقب تغيّر الضوء وأنت في طريقك إلى المحيط.',
    'اضغط [G] لتفعيل القيادة الموجّهة. اسحب بالفأرة لترى خلفك. حرّك المقود أو اضغط على الفرامل لاستعادة القيادة. للتوجه إلى الشاطئ وحدك اضغط [N] ثم [G].',['الديوري','خلفك','الغروب','الليل']],
   ['شاطئ المهدية','صورة أخيرة','ابحث عن لوحة 07 مرة أخرى وانزل قرب البحر. إذا وصل الموكب معك ستجد بطاقة بريدية للذكرى.',
    'توقّف واضغط [F] ثم افتح [Tab] واختر الصور. نزّل الصورة على حدة. في قائمة الحفظ اختر خانة أو «تصدير JSON». بعد «فتح نسخة احتياطية» احفظ اللعبة في خانة.',['الوصول','على الأقدام','بعد العودة']]
  ]
 }
}
