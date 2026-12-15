(() => {
  'use strict';
  const STORAGE_KEY='task-matter:state:v5';
  const LEGACY_KEYS=['task-matter:state:v3','task-matter:state:v1'];
  const IS_QA=new URLSearchParams(location.search).has('qa');
  const REDUCED_MOTION=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Felt qualities: guiding question + five anchors ---------- */
  const MOOD=[
    {key:'weight',name:'부담감',question:'떠올리면 얼마나 부담스럽나요?',low:'가벼운',high:'무거운',anchors:['깃털','종이컵','책가방','이삿짐','바위'],from:'#e6def3',to:'#5a3f7d',description:'주관적인 경중이에요. 무거울수록 덩어리가 바닥에 내려앉아 퍼지고, 색이 짙어지며 그림자가 진해져요. 가벼운 일은 살짝 떠올라 흔들려요.'},
    {key:'pull',name:'기대',question:'좋아하는 종류의 일인가요, 싫어하는 일인가요?',low:'싫어하는',high:'기대되는',anchors:['싫어함','내키지 않음','그럭저럭','괜찮음','기대됨'],from:'#a9b3c4',to:'#ff9a62',description:'손이 가는 정도예요. 피하고 싶을수록 색이 식어 회색빛이 되고, 끌릴수록 따뜻하고 선명해져요.'},
    {key:'tension',name:'긴장',question:'생각하면 몸이 얼마나 굳나요?',low:'느긋한',high:'조마조마한',anchors:['평온','살짝 신경','두근','조마조마','숨 막힘'],from:'#bfe3d3',to:'#d4537a',description:'생각할 때 몸이 굳는 정도예요. 표면에 잔물결이 일고 형태가 미세하게 떨려요. 털과 가시는 곤두서요.'},
    {key:'urgency',name:'듀 임박',question:'듀가 얼마나 가까운가요?',low:'언젠가',high:'지금 당장',anchors:['언젠가','이번 달','이번 주','내일','오늘'],from:'#d8d4ec',to:'#ff6a2b',description:'마감의 압박이에요. 숨 쉬는 박동이 빨라지고, 뒤쪽 윤곽빛이 주황으로 달아올라요.'},
    {key:'cohesion',name:'하나됨',question:'이 행동이 하나로 또렷하게 정리돼 있나요?',low:'날것 그대로',high:'하나로 모인',anchors:['날것','조금 다듬음','윤곽 잡힘','거의 하나','완결된 하나'],from:'#ddd6e8',to:'#7661bb',description:'하나의 행동으로 또렷한 정도예요. 높을수록 구멍과 얽힘 사이가 안쪽 심부터 메워지고 잔결이 정돈돼, 한 덩어리의 사물처럼 보여요.'}
  ];
  /* ---------- Shape axes (the user's five) ---------- */
  const DEFINITIONS=[
    {key:'angularity',name:'각짐',low:'둥글고 완만한',high:'각지고 날카로운',icon:'M3 15Q3 3 12 3h7v16H3Z',description:'모서리의 둥글기와 면의 전환을 바꿔요. 같은 둥근 형태도 유리·유광·무광으로 표현할 수 있어요.'},
    {key:'regularity',name:'형태의 규칙성',low:'불규칙하고 비대칭인',high:'균일하고 대칭적인',icon:'M12 2v20M2 12h20M5 5l14 14M5 19 19 5',description:'큰 돌출부의 위치와 크기를 조절해요. 잔주름이나 색 얼룩은 그대로 두고 전체 형태의 균일함을 바꿔요.'},
    {key:'entanglement',name:'얽힘 정도',low:'단순한 경로',high:'교차하고 얽힌 경로',icon:'M12 8C2-2-1 16 9 17S24 4 15 5 1 20 10 21 24 10 15 7',description:'경로가 앞뒤로 교차하고 맞물리는 정도를 바꿔요. 단순히 물체를 돌리거나 색을 겹치는 효과는 아니에요.'},
    {key:'porosity',name:'빈 공간의 비율',low:'막힌 덩어리',high:'구멍과 통로가 많은',icon:'M3 3h18v18H3ZM7 7h3v3H7Zm7 0h3v3h-3ZM7 14h3v3H7Zm7 0h3v3h-3Z',description:'형상을 관통하는 실제 구멍과 통로를 늘려요. 구멍 사이로 속이 보일 수 있어요.'},
    {key:'texture',name:'표면 결의 두드러짐',low:'매끈한',high:'요철과 주름이 있는',icon:'M2 14l2-7 2 10 2-13 2 14 2-12 2 10 2-12 2 14 2-10 2 6',description:'큰 형태 위에 미세 요철과 방향성 있는 주름을 더해요. 큰 색 얼룩은 아래 색 분포에서 따로 골라요.'}
  ];
  /* ---------- Geometric elements ---------- */
  const PRIMS=[
    {id:'blob',label:'덩어리',icon:'<path d="M12 3c5 0 8 3 8 8s-3 10-8 10-8-4-8-9 3-9 8-9Z"/>',hint:'정해진 이름이 없는 말랑한 덩어리예요.'},
    {id:'pebble',label:'조약돌',icon:'<ellipse cx="12" cy="13" rx="9" ry="5.5"/>',hint:'납작하게 가라앉은 돌이에요. 무게를 올리면 더 낮게 앉아요.'},
    {id:'box',label:'상자',icon:'<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',hint:'반듯한 면과 모서리. 각짐을 낮추면 모서리가 둥글어져요.'},
    {id:'pillar',label:'기둥',icon:'<ellipse cx="12" cy="5.5" rx="7" ry="2.5"/><path d="M5 5.5v13c0 1.4 3 2.5 7 2.5s7-1.1 7-2.5v-13"/>',hint:'곧게 선 원기둥이에요.'},
    {id:'cone',label:'뿔',icon:'<path d="M12 3 20 18"/><path d="M12 3 4 18"/><ellipse cx="12" cy="18" rx="8" ry="2.6"/>',hint:'한 점으로 모이는 형태. ‘위아래 뒤집기’로 아래를 향하게 할 수 있어요.'},
    {id:'ring',label:'고리',icon:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',hint:'가운데가 뚫린 고리예요. 반복되는 일에 어울려요.'},
    {id:'crystal',label:'결정',icon:'<path d="M12 2 19 9 12 22 5 9Z"/><path d="M5 9h14M12 2v20"/>',hint:'육각 단면의 결정이에요. 대칭과 함께 쓰면 단단해 보여요.'},
    {id:'star',label:'별',icon:'<path d="m12 2 2.3 6.2L21 9l-5 4.3L17.5 21 12 17l-5.5 4L8 13.3 3 9l6.7-.8Z"/>',hint:'여러 방향으로 뻗은 별이에요. 각짐을 올리면 끝이 날카로워져요.'},
    {id:'capsule',family:'tube',label:'알약',icon:'<rect x="8" y="3" width="8" height="18" rx="4"/>',hint:'곧은 관 하나. 가장 단순한 한 동작이에요.',params:['길이','굵기']},
    {id:'arch',family:'tube',label:'아치',icon:'<path d="M6 20V11a6 6 0 0 1 12 0v9"/><circle cx="6" cy="20" r="2"/><circle cx="18" cy="20" r="2"/>',hint:'구부러진 관. 끝에 공을 달 수 있어요.',params:['다리 길이','끝 공']},
    {id:'coil',family:'tube',label:'스프링',icon:'<path d="M5 5c14 0 14 4 0 4s14 4 0 4 14 4 0 4"/>',hint:'감긴 나선. 되풀이되며 쌓이는 일이에요.',params:['감김 수','굵기']},
    {id:'knot',family:'tube',label:'매듭',icon:'<path d="M12 4c6 0 7 9 1 12s-9-4-4-8 11 2 7 8-11 1-10-4"/>',hint:'스스로 꼬인 닫힌 관이에요.',params:['굵기','-']},
    {id:'link',family:'tube',label:'사슬',icon:'<ellipse cx="8.5" cy="12" rx="5" ry="6.5"/><ellipse cx="15.5" cy="12" rx="5" ry="3"/>',hint:'서로 걸린 두 고리예요.',params:['겹침','굵기']},
    {id:'peanut',family:'mass',label:'땅콩',icon:'<circle cx="12" cy="7.5" r="5"/><circle cx="12" cy="16.5" r="4.2"/>',hint:'두 덩이가 녹아 붙은 형태예요.',params:['간격','아래 크기']},
    {id:'cluster',family:'mass',label:'뭉치',icon:'<circle cx="12" cy="12" r="4"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="12" r="3"/><circle cx="12" cy="6" r="3"/><circle cx="12" cy="18" r="3"/>',hint:'여러 알이 뭉친 덩어리예요.',params:['퍼짐','녹아 붙음']},
    {id:'ribbed',family:'mass',label:'주름구',icon:'<circle cx="12" cy="12" r="8"/><path d="M12 4v16M8 5c-2 4-2 10 0 14M16 5c2 4 2 10 0 14"/>',hint:'세로 홈이 난 둥근 공이에요.',params:['홈 수','홈 깊이']},
    {id:'gem',family:'solid',label:'다면체',icon:'<path d="M12 3 20 8v8l-8 5-8-5V8Z"/><path d="M4 8l8 5 8-5M12 13v8"/>',hint:'평면으로 깎은 다면체(4·6·8·12·20면).',params:['면 수','모서리 둥글기']},
    {id:'stack',family:'solid',label:'원판 쌓기',icon:'<ellipse cx="12" cy="6" rx="8" ry="2.5"/><ellipse cx="12" cy="12" rx="8" ry="2.5"/><ellipse cx="12" cy="18" rx="8" ry="2.5"/>',hint:'납작한 판이 차곡차곡 쌓였어요.',params:['장수','두께']},
    {id:'twistbar',family:'solid',label:'비튼 기둥',icon:'<path d="M8 3h8l-3 6 3 6-3 6H8l3-6-3-6Z"/>',hint:'각진 기둥을 비틀었어요.',params:['각 수','비틂']},
    {id:'sparkle',family:'radial',label:'반짝 별',icon:'<path d="M12 2c1 7 3 9 10 10-7 1-9 3-10 10-1-7-3-9-10-10 7-1 9-3 10-10Z"/>',hint:'안으로 휜 네 갈래(또는 여섯 갈래) 별.',params:['평면→입체','뾰족함']},
    {id:'burst',family:'radial',label:'성게',icon:'<circle cx="12" cy="12" r="4"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19"/>',hint:'가시가 사방으로 뻗은 공이에요.',params:['가시 수','가시 길이']},
    {id:'flower',family:'radial',label:'꽃',icon:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="5" r="3"/><circle cx="12" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><circle cx="19" cy="12" r="3"/>',hint:'꽃잎이 둘러선 납작한 꽃.',params:['꽃잎 수','두께']},
    {id:'frame',family:'frame',label:'큐브 틀',icon:'<path d="M4 8 12 4l8 4v9l-8 4-8-4Z"/><path d="M8 10l4-2 4 2v5l-4 2-4-2Z"/>',hint:'속이 빈 상자의 뼈대예요.',params:['-','살 두께']},
    {id:'honeycomb',family:'frame',label:'벌집',icon:'<path d="M7 4h4l2 3.5-2 3.5H7L5 7.5ZM13 7.5h4l2 3.5-2 3.5h-4l-2-3.5ZM7 11h4l2 3.5-2 3.5H7l-2-3.5Z"/>',hint:'육각 칸이 이어진 틀.',params:['칸 수','벽 두께']},
    {id:'disc',family:'solid',label:'원판',icon:'<ellipse cx="12" cy="12" rx="9" ry="4"/><path d="M3 12v2c0 2 4 4 9 4s9-2 9-4v-2"/>',hint:'둥근 판 하나. 쌓임의 단위예요.',params:['모서리 둥글기','두께']}
  ];
  const FOLDS=[0,2,3,4,5,6,8];
  const GEO_SLIDERS=[
    {key:'twist',name:'비틀림',low:'곧은',high:'크게 비틀린',from:'#e4def0',to:'#8a6cc0',description:'위아래로 갈수록 형태가 돌아가요. 힘이 들어간 듯한 느낌을 줘요.'},
    {key:'taper',name:'뾰족한 방향',low:'아래로 뾰족',high:'위로 솟는',bipolar:true,from:'#d4537a',to:'#5fb3a3',labels:['아래로 뾰족','아래로 좁아짐','고른','위로 좁아짐','위로 솟는'],description:'형태가 어느 쪽으로 좁아지는지 정해요. 아래로 뾰족한 역삼각형은 연구에서 위협감과 연결되곤 했어요.'},
    {key:'stretch',name:'비율',low:'납작한',high:'길쭉한',bipolar:true,from:'#cbbbe3',to:'#7a8fd0',labels:['아주 납작','납작','기본','길쭉','아주 길쭉'],description:'키와 폭의 비율을 바꿔요. 부피는 비슷하게 유지돼요.'},
    {key:'icon',name:'아이콘화',low:'날것 그대로',high:'뭉글뭉글 깔끔',from:'#e6e1f0',to:'#7b6fd0',labels:['날것 그대로','살짝 다듬은','고른','둥글게 다듬은','뭉글뭉글 깔끔'],description:'형태를 어림해서 다듬어요. 자잘한 결·구멍·날린 조각을 녹이고, 덩어리를 부드럽게 이어 아이콘처럼 깔끔하게 만들어요. 면 깎기는 그대로 남아요.'},
    {key:'facet',name:'면 깎기',low:'자르지 않은 곡면',high:'여러 번 잘라낸',from:'#e0dbe9',to:'#4f5f86',description:'칼로 잘라낸 듯 평평한 면을 만들어요. 잘린 자리는 완전한 평면, 나머지는 매끈한 곡면 그대로라 경계가 분명해요. 올릴수록 더 깊게, 더 여러 번 잘라요.'}
  ];
  const BASE={angularity:.18,regularity:.35,entanglement:0,porosity:0,texture:.08};
  const BASE_MOOD={weight:.3,pull:.5,tension:.1,urgency:.3,cohesion:.3,time:.3};
  /* The person's read of the task (Hesse 2026-12-09): type, felt burden (mood.weight), how long it feels it will take (mood.time,
     kept beside the five mood values but not one of the renderer's), how near the due is (mood.urgency), looking forward to it or
     not (mood.pull). A guess fills them when the task is typed; the person leaves or corrects them. Tension and oneness are no
     longer asked: the guess still sets them and they sit under '더 다듬기'. */
  const TIME={key:'time',name:'걸릴 것 같음',question:'얼마나 걸릴 것 같나요?',low:'금방',high:'오래',anchors:['10분','25분','45분','90분','반나절'],from:'#dfe6f2',to:'#4a6aa5',description:'실제 소요가 아니라 떠올렸을 때 걸릴 것 같은 시간이에요. 앱에서는 이 값이 할 일의 예상 시간이 돼요.'};
  const ASKED=['weight','time','urgency','pull'],TOUCH_KEYS=['kind',...ASKED];
  /* which of the asked values the person set by hand since the last guess; saved with the record, because a value left as guessed
     is weaker evidence of what they think than one they corrected */
  let TOUCH={},GUESSED=false,KIND_SET=false;
  /* OWN: the shape factors the person set by hand on this task (the shape layer's own values); the others follow the table */
  let OWN={};
  /* App look by default: every new suggestion starts at 아이콘화 .85 (base shape + material + colour, no holes, grain or melt).
     The raw look stays one slide away (아이콘화 → 0). */
  const APP_ICON=.85;
  const BASE_GEO={prim:'blob',fold:0,flip:false,twist:0,taper:.5,stretch:.5,facet:0,pa:.5,pb:.5,icon:APP_ICON,bulge:.5,lean:0,dent:0,bump:0,count:1,arrange:0,fuse:.4};
  const DEFAULT_APPEARANCE={material:'pearl',pattern:'gradient',background:'dark',palette:'material',core:'none',cut:false,furLength:.55,furDensity:.65,contrast:.8,blur:0};
  const FUR_CONTROLS=[{key:'furLength',name:'털 길이'},{key:'furDensity',name:'털 밀도'}];
  const FEEL_NOTES={glossy:'광택 있는 표면은 대체로 끌리게 느껴져요(Meert 외 2014).',soft:'부드러운 촉감은 쾌하고 다가가고 싶게 느껴져요(Löken 외 2009).',rough:'거친 촉감은 상황을 더 어렵게 느끼게 했어요(Ackerman 외 2010).',hard:'단단한 촉감은 판단을 더 경직되게 만들었어요(Ackerman 외 2010).'};
  const SEE_THROUGH=['glass','frost','jelly'],SEE_DEFAULT={glass:.97,frost:.96,jelly:.9};
  const seeValue=()=>typeof state.appearance.see==='number'?state.appearance.see:(SEE_DEFAULT[state.appearance.material]||0);
  /* Surface roughness: unset = the material's own (glossy pearl ≈ .2, matte ≈ .9); set = one value for the whole shell. */
  const ROUGH_DEFAULT={pearl:.23,cobalt:.14,chrome:.07,obsidian:.05,ceramic:.83,glass:.08,frost:.39,jelly:.2,velvet:.9,fur:1,moss:1,thorn:.55,plastic:.48,flock:1};
  const roughValue=()=>typeof state.appearance.rough==='number'?state.appearance.rough:(ROUGH_DEFAULT[state.appearance.material]??.5);
  const LEGACY_MATERIAL={plush:'fur',shaggy:'fur'};
  const APPEARANCE_OPTIONS={
    material:[
      {id:'plastic',label:'반무광 플라스틱',hint:'군더더기 없는 반무광. 형태와 색이 가장 잘 읽혀요.'},
      {id:'flock',label:'플로킹',hint:'짧은 털을 입힌 듯 보드라운 무광.',feel:'soft'},
      {id:'pearl',label:'진주광',hint:'곡면을 따라 은은하게 달라지는 진주빛이에요.',feel:'glossy'},
      {id:'cobalt',label:'코발트 유광',hint:'짙은 파랑 위로 생기는 반사와 겹친 면의 깊이를 살펴보세요.',feel:'glossy'},
      {id:'chrome',label:'거울 금속',hint:'주변을 그대로 비추는 단단한 표면이에요. 속마음이 잘 드러나지 않아요.',feel:'hard'},
      {id:'obsidian',label:'흑요석',hint:'빛을 거의 삼키는 검은 유광이에요. 면 깎기와 함께 쓰면 날이 선 느낌이 나요.',feel:'hard'},
      {id:'ceramic',label:'무광 안료',hint:'부드러운 반사 위에서 표면의 결, 색 얼룩을 비교해 보세요.'},
      {id:'glass',label:'컬러 유리',hint:'빛이 통과하며 색이 겹쳐요. 안에 담긴 ‘속’이 그대로 보여요.'},
      {id:'frost',label:'서리 유리',hint:'윤곽은 남고 안쪽은 부드럽게 흐려져요. 속이 어렴풋이 비쳐요.'},
      {id:'jelly',label:'말랑 젤리',hint:'두툼하게 비치는 말랑한 덩어리예요. 속을 넣으면 안이 들여다보여요.',feel:'glossy'},
      {id:'velvet',label:'벨벳',hint:'빛을 받으면 가장자리로 은은하게 번지는 보드라운 광택이에요.',feel:'soft'},
      {id:'fur',label:'보송보송',hint:'표면 위로 자란 털의 길이와 밀도를 조절해 보세요. 단색을 고르면 청록색 털로 볼 수 있어요.',feel:'soft'},
      {id:'moss',label:'이끼',hint:'오래 놓여 있던 일처럼 낮게 자란 이끼예요.',feel:'rough'},
      {id:'thorn',label:'가시',hint:'손대기 어려운 일처럼 가시가 돋쳐 있어요. 긴장할수록 길어져요.',feel:'rough'}
    ],
    core:[
      {id:'none',label:'비어 있음',hint:''},
      {id:'glow',label:'작은 불씨',hint:'안에 남아 있는 작은 동기예요. 끌릴수록 따뜻하게, 급할수록 빠르게 깜빡여요.'},
      {id:'beads',label:'여러 알갱이',hint:'안에 담긴 작은 마음들이에요.'},
      {old:true,id:'knot',label:'엉킨 실타래',hint:'겉은 단순해 보여도 속이 얽혀 있는 일이에요.'},
      {old:true,id:'frost',label:'서리',hint:'가장 가벼운 부담이에요. 서리 낀 유리 너머로 빛이 비쳐요.'},
      {old:true,id:'smoke',label:'연기',hint:'흐릿하게 맴도는 부담이에요.'},
      {old:true,id:'marble',label:'마블',hint:'섞여서 쉽게 풀리지 않는 무거운 부담이에요.'},
      {old:true,id:'crystal',label:'수정',hint:'가장 무겁고 단단하게 굳은 부담이에요.'}
    ],
    palette:[{id:'jev',label:'판별 색'},{id:'own',label:'직접 고른 색'},{id:'material',label:'재질 기본'},{id:'mood',label:'마음 색'},{id:'dawn',label:'새벽'},{id:'sunset',label:'노을'},{id:'forest',label:'숲'},{id:'ocean',label:'바다'},{id:'candy',label:'사탕'},{id:'ink',label:'먹'},{id:'fg_venus',label:'Sunset on Venus'},{id:'fg_nebulae',label:'Distance Nebulae'},{id:'fg_alfheim',label:'Alfheim Forest'},{id:'fg_saturn',label:'Fragment of Saturn'},{id:'fg_poseidon',label:'Poseidon\'s Realm'},{id:'fg_butterfly',label:'Cosmic Butterfly'},{id:'fg_light01',label:'Light 01'},{id:'fg_light09',label:'Light 09'},{id:'fg_light12',label:'Light 12'},{id:'fg_boreal',label:'Boreal'},{id:'fg_harmony',label:'Harmony'},{id:'fg_pastel',label:'Pastel'},{id:'ug_hazel',label:'Hazel'},{id:'ug_montecarlo',label:'Monte Carlo'},{id:'ug_atlas',label:'Atlas'},{id:'ug_radar',label:'Radar'},{id:'ug_relay',label:'Relay'},{id:'ug_lunada',label:'Lunada'},{id:'ug_azurlane',label:'Azur Lane'},{id:'ug_jshine',label:'JShine'},{id:'ug_megatron',label:'MegaTron'},{id:'ug_unicornrainbow',label:'Unicorn Rainbow'},{id:'ug_weddingdayblues',label:'Wedding Day Blues'},{id:'ug_redsunset',label:'Red Sunset'}],
    /* Hesse 2026-12-09: no patterns; colour goes on as one colour or as a gradient, so the blobs stay one family */pattern:[{id:'solid',label:'단색'},{id:'gradient',label:'그라데이션'}],
    background:[{id:'dark',label:'어두운 배경'},{id:'light',label:'밝은 배경'},{id:'white',label:'흰 배경'}]
  };
  const RESEARCH=[
    {group:'형태와 감정'},
    {title:'곡선은 끌리고, 날카로운 윤곽은 경계심을',body:'같은 물건이라도 윤곽이 뾰족하고 각지면 덜 좋아한다는 결과예요. 저자들은 날카로운 전환이 위협감을 준다고 봤고, 후속 연구에서 편도체 반응도 보고했어요.',use:'각짐 · 끌림/긴장 제안',cite:'Bar & Neta (2006), Psychological Science',url:'https://pubmed.ncbi.nlm.nih.gov/16913943/'},
    {title:'곡선 자체가 기분 좋은 것',body:'곡선 도형에는 다가가는 반응이 더 빨랐지만, 각진 도형을 피하는 반응은 뚜렷하지 않았어요. 각이 싫어서라기보다 곡선이 그 자체로 쾌하다는 해석이에요.',use:'각짐',cite:'Palumbo, Ruta & Bertamini (2015), PLOS ONE · Bertamini 외 (2016)',url:'https://doi.org/10.1371/journal.pone.0140043'},
    {title:'아래로 향한 V는 위협으로',body:'아래로 뾰족한 삼각형은 같은 모양을 뒤집은 것보다 부정적·위협적으로 읽히고, 위협 지각과 관련된 뇌 영역도 더 반응했어요. 화난 얼굴의 V자 눈썹과 닮았다는 설명이에요.',use:'뾰족한 방향 · 뿔 + 뒤집기',cite:'Larson, Aronoff 외 (2009·2012)',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6097630'},
    {title:'손으로 만지는 3D 형태도',body:'30명이 3D 프린트 물체를 만지며 색과 감정을 골랐어요. 각지고 복잡한 물체는 붉은색·어두움·높은 각성과, 덜 복잡하고 둥근 물체는 파란색·밝음·긍정과 연결됐어요. 2D 도형의 결과를 3D에 그대로 옮기면 안 된다는 경고도 했어요.',use:'표면 결 · 면 깎기 · 가시',cite:'Lin 외 (2021), CHI',url:'https://doi.org/10.1145/3411764.3445373'},
    {title:'곡선과 각의 감각 대응',body:'곡선은 단맛, 조용한 소리, 부드러운 촉감, 안도감과, 각진 형태는 신맛, 시끄러운 소리, 거친 촉감, 흥분·놀람과 짝지어지는 경향이 있었어요.',use:'겉 재질(보송보송·벨벳 ↔ 가시)',cite:'Blazhenkova & Kumar (2018), Perception',url:'https://research.sabanciuniv.edu/34220'},
    {title:'움직임의 속도',body:'각, 곡률, 대칭, 움직임을 조절한 추상 도형 실험에서, 천천히 움직이는 도형은 덜 각성되고 더 긍정적으로, 빠른 도형은 더 각성되게 느껴졌어요.',use:'급함(박동 속도) · 긴장(떨림)',cite:'Pacheco, Le Groux & Verschure (2015), ACHI',url:'https://www.recercat.cat/handle/10230/72348'},
    {title:'대칭과 긍정 정서',body:'처음 보는 대칭 패턴도 긍정 정서를 불러일으킬 수 있지만, 사람이 규칙성에 주의를 기울일 때 더 분명했어요.',use:'회전 대칭',cite:'Bertamini 외 (2013), PLOS ONE',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3698216'},
    {title:'위는 좋음, 아래는 나쁨',body:'긍정적인 단어는 화면 위쪽에 있을 때 더 빨리 좋다고 판단됐어요. 반대로 매핑되는 표현도 있다는 반론 연구도 있어요.',use:'가벼운 일은 떠오르고 무거운 일은 가라앉음',cite:'Meier & Robinson (2004), Psychological Science',url:'https://doi.org/10.1111/j.0956-7976.2004.00659.x'},
    {group:'색·재질'},
    {title:'밝기는 쾌, 채도는 각성',body:'색상보다 밝기와 채도의 효과가 강하고 일관됐어요. 밝을수록 쾌하고 덜 각성되며, 채도가 높을수록 각성이 커졌어요. 무채색에서도 밝기의 효과는 거의 같았어요.',use:'‘마음 색’ 팔레트: 끌림→밝기, 긴장·급함→채도',cite:'Valdez & Mehrabian (1994), J. Exp. Psychol. Gen.',url:'https://pubmed.ncbi.nlm.nih.gov/7996122/'},
    {title:'파랑에서 빨강으로 갈수록 각성',body:'색상·채도·밝기를 따로 조절한 실험에서 채도가 높고 밝은 색이 더 각성적이었고, 색상은 파랑·초록에서 빨강으로 갈수록 각성을 높였어요.',use:'‘마음 색’의 색상: 긴장·급함이 클수록 파랑→주황빛',cite:'Wilms & Oberfeld (2018), Psychological Research',url:'https://pubmed.ncbi.nlm.nih.gov/28612080/'},
    {title:'색과 감정의 연결은 대체로 보편적',body:'30개 나라 4,598명이 12개 색 이름과 20개 감정을 짝지었는데, 나라 간 패턴이 크게 닮았어요. 다만 언어·지리적으로 가까울수록 더 비슷해, 지역 차이도 있었어요.',use:'색 제안은 경향일 뿐 — 직접 고를 수 있게 둠',cite:'Jonauskaite 외 (2020), Psychological Science',url:'https://doi.org/10.1177/0956797620948810'},
    {title:'또렷할수록 처리하기 쉽고, 더 좋게',body:'같은 그림도 배경과의 대비를 높이거나 조금 더 오래 보여 줘 처리하기 쉬워지면 더 좋게 평가됐어요. 흐릿함은 그 반대로, 아직 잡히지 않은 느낌에 가까워요.',use:'경계 번짐 — 아직 흐릿한 일은 윤곽을 풀고, 또렷해지면 선명하게',cite:'Reber, Winkielman & Schwarz (1998), Psychological Science',url:'https://doi.org/10.1111/1467-9280.00008'},
    {title:'중간 복잡도의 프랙탈은 편안함을',body:'중간 정도의 프랙탈 차원(D≈1.3–1.5)을 가진 무늬를 사람들이 가장 선호했고, 이런 무늬를 볼 때 스트레스 회복이 더 좋았다는 보고가 있어요. 선호에는 개인차도 있어요.',use:'‘프랙탈 결’ 무늬',cite:'Taylor (2006), Leonardo · Street 외 (2016)',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4877522'},
    {title:'대비가 강한 반복 무늬와 점 군집',body:'중간 공간주파수에 대비 에너지가 몰린 이미지는 시각적 불편을 주기 쉬워요. 작은 구멍·점이 모인 무늬는 성인 약 10–15%에게 강한 거부감(환공포)을 일으킬 수 있어요.',use:'‘무늬 대비’ 슬라이더 · 점박이/구멍 경고',cite:'Cole & Wilkins (2013), Psychological Science',url:'https://doi.org/10.1177/0956797613484937'},
    {title:'무겁고, 거칠고, 단단한 촉감',body:'무거운 클립보드를 든 사람은 지원자를 더 중요하게, 거친 퍼즐을 만진 사람은 상황을 더 어렵게, 딱딱한 의자에 앉은 사람은 협상에서 덜 유연하게 판단했어요.',use:'무게=중요함, 이끼·가시=거침, 금속·흑요석=단단함',cite:'Ackerman, Nocera & Bargh (2010), Science',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3005631/'},
    {title:'부드럽게 쓸리는 촉감은 쾌',body:'부드러운 붓으로 적당한 속도로 쓸어 줄 때 C-촉각 신경이 가장 활발했고, 사람들도 그 속도를 가장 기분 좋게 느꼈어요.',use:'보송보송·벨벳 = 편안하고 다가가고 싶은 일',cite:'Löken 외 (2009), Nature Neuroscience',url:'https://pubmed.ncbi.nlm.nih.gov/19363489/'},
    {title:'광택에 끌리는 이유',body:'어른과 아이 모두 광택 있는 표면을 더 좋아했고, 저자들은 이를 깨끗한 물을 찾는 본능과 연결했어요. 이후 재현 연구에서는 효과가 약하게 나타나기도 했어요.',use:'진주광·코발트·젤리 = 끌리는 일',cite:'Meert, Pandelaere & Patrick (2014), J. Consumer Psychol.',url:'https://core.ac.uk/works/100906670'},
    {group:'형태 일반'},
    {title:'선의 감정, 백 년 전부터',body:'참가자에게 형용사를 듣고 선으로 그리게 한 고전 실험이에요. 선의 모양이 감정의 성격을 담을 수 있다는 연구 흐름의 출발점이에요.',use:'전체 발상',cite:'Lundholm (1921)',url:'https://zenodo.org/record/1781047/files/article.pdf'}
  ];
  const PRESETS=[
    {id:'gentle',title:'둥근 덩어리',desc:'매끈하고 균일한',art:'blob',task:'문장 하나 소리 내어 읽기',axes:{angularity:.08,regularity:.92,entanglement:0,porosity:0,texture:.02},mood:{weight:.15,pull:.65,tension:.05,urgency:.2,cohesion:.8}},
    {id:'faceted',title:'각진 덩어리',desc:'면이 뚜렷한',art:'facet',task:'문장의 마지막 단어 정하기',axes:{angularity:.92,regularity:1,entanglement:0,porosity:0,texture:.04},mood:{weight:.45,pull:.45,tension:.5,urgency:.4,cohesion:.6}},
    {id:'tangle',title:'얽힌 고리',desc:'경로가 교차하는',art:'knot',task:'두 대안 중 하나 선택하기',axes:{angularity:.15,regularity:.8,entanglement:.93,porosity:0,texture:.04},mood:{weight:.6,pull:.35,tension:.55,urgency:.45,cohesion:.2}},
    {id:'folded',title:'결이 있는 덩어리',desc:'주름이 두드러진',art:'fold',task:'스케치에 선 하나 긋기',axes:{angularity:.08,regularity:.2,entanglement:0,porosity:.12,texture:.85},mood:{weight:.3,pull:.6,tension:.25,urgency:.2,cohesion:.3}},
    {id:'neglected',title:'오래 미룬 일',desc:'이끼가 낀',art:'moss',task:'미뤄 둔 서류 한 장 스캔하기',axes:{angularity:.12,regularity:.55,entanglement:0,porosity:.08,texture:.1},mood:{weight:.85,pull:.08,tension:.3,urgency:.45,cohesion:.5},geo:{prim:'pebble'},appearance:{material:'moss',core:'none'}},
    {id:'prickly',title:'답장 못 한 연락',desc:'가시 돋친',art:'thorn',task:'답장 첫 문장 쓰기',axes:{angularity:.25,regularity:.75,entanglement:0,porosity:0,texture:.02},mood:{weight:.45,pull:.15,tension:.85,urgency:.75,cohesion:.75},appearance:{material:'thorn',core:'none'}},
    {id:'excited',title:'설레는 일',desc:'보송하고 따뜻한',art:'furry',task:'여행지 후보 하나 찾아보기',axes:{angularity:.04,regularity:.85,entanglement:0,porosity:0,texture:.02},mood:{weight:.15,pull:.95,tension:.08,urgency:.3,cohesion:.8},appearance:{material:'fur',core:'none'}},
    {id:'deadline',title:'마감 직전',desc:'속이 두근대는',art:'pulse',task:'보고서 마지막 문단 고치기',axes:{angularity:.2,regularity:.6,entanglement:0,porosity:0,texture:.05},mood:{weight:.75,pull:.35,tension:.65,urgency:.95,cohesion:.6},appearance:{material:'jelly',core:'glow'}},
    {id:'routine',title:'반복되는 루틴',desc:'매일 도는 고리',art:'ring',task:'물 한 잔 마시기',axes:{angularity:.1,regularity:.95,entanglement:0,porosity:0,texture:.03},mood:{weight:.12,pull:.55,tension:.05,urgency:.35,cohesion:.85},geo:{prim:'ring'},appearance:{material:'ceramic',core:'none'}},
    {id:'decisive',title:'단단한 결심',desc:'대칭인 결정',art:'crystal',task:'제출 버튼 누르기',axes:{angularity:.85,regularity:1,entanglement:0,porosity:0,texture:0},mood:{weight:.4,pull:.6,tension:.35,urgency:.6,cohesion:.95},geo:{prim:'crystal',fold:6,facet:.25},appearance:{material:'glass',core:'none'}},
    {id:'daunting',title:'버거운 첫 걸음',desc:'아래로 뾰족한',art:'conedown',task:'어려운 메일 열어 보기',axes:{angularity:.6,regularity:.8,entanglement:0,porosity:0,texture:.15},mood:{weight:.7,pull:.15,tension:.75,urgency:.5,cohesion:.55},geo:{prim:'cone',flip:true,twist:.25},appearance:{material:'obsidian',core:'none'}},
    {id:'stacked',title:'차곡차곡',desc:'반듯한 상자',art:'box',task:'책상 한 칸 비우기',axes:{angularity:.45,regularity:1,entanglement:0,porosity:0,texture:0},mood:{weight:.45,pull:.5,tension:.15,urgency:.3,cohesion:.9},geo:{prim:'box',stretch:.38,fold:4},appearance:{material:'velvet',core:'none'}}
  ];
  const $=id=>document.getElementById(id);
  const state={task:'Draw one line in the sketch',axes:{...BASE},mood:{...BASE_MOOD},geo:{...BASE_GEO},appearance:{...DEFAULT_APPEARANCE},yaw:.28,pitch:-.12,roll:0,preset:null,motion:!IS_QA&&!REDUCED_MOTION};
  let renderer=null,frame=null,loopFrame=null,saveTimer=null,toastTimer=null,renderFailed=false;
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const anchorIndex=v=>Math.min(4,Math.floor(v*5));

  /* ---------- Validation / persistence ---------- */
  function cleanNumbers(input,defs,fallback,what){
    if(!input||typeof input!=='object'||Array.isArray(input)){if(fallback)return {...fallback};throw new Error(what+' 정보가 없는 설정입니다.');}
    const result={};
    for(const {key} of defs){
      if(typeof input[key]!=='number'||!Number.isFinite(input[key])){if(fallback){result[key]=fallback[key];continue;}throw new Error(what+'의 숫자가 모두 필요합니다.');}
      result[key]=clamp(input[key],0,1);
    }
    return result;
  }
  const cleanAxes=input=>cleanNumbers(input,DEFINITIONS,null,'5개 축');
  const cleanMood=input=>{const m=cleanNumbers(input,MOOD,BASE_MOOD,'마음'),t=input&&input.time;m.time=typeof t==='number'&&Number.isFinite(t)?clamp(t,0,1):(typeof state.mood.time==='number'?state.mood.time:BASE_MOOD.time);return m;};
  function cleanGeo(input){
    const g={...BASE_GEO};if(!input||typeof input!=='object')return g;
    if(PRIMS.some(p=>p.id===input.prim))g.prim=input.prim;
    if(FOLDS.includes(input.fold))g.fold=input.fold;
    g.flip=!!input.flip;
    for(const key of [...GEO_SLIDERS.map(d=>d.key),'pa','pb','bulge','lean','dent','bump','fuse'])if(typeof input[key]==='number'&&Number.isFinite(input[key]))g[key]=clamp(input[key],0,1);
    if(Number.isFinite(input.count))g.count=Math.round(clamp(input.count,1,6));if(Number.isFinite(input.arrange))g.arrange=Math.round(clamp(input.arrange,0,6));
    return g;
  }
  function cleanAppearance(input){
    if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('재질과 색 분포 정보가 없는 설정입니다.');
    const src={...input};if(LEGACY_MATERIAL[src.material])src.material=LEGACY_MATERIAL[src.material];/* the old patterns (patches, stripes, dots, grid, fractal) are gone: they read as a gradient */if(typeof src.pattern==='string'&&src.pattern!=='solid')src.pattern='gradient';if(src.core==='seed')src.core='none';
    const result={};
    for(const [key,options]of Object.entries(APPEARANCE_OPTIONS)){
      if(src[key]===undefined&&(key==='core'||key==='palette')){result[key]=DEFAULT_APPEARANCE[key];continue;}
      if(!options.some(option=>option.id===src[key]))throw new Error('알 수 없는 '+({material:'겉 재질',core:'속',palette:'색 팔레트',pattern:'색 분포',background:'배경'}[key])+' 설정입니다.');
      result[key]=src[key];
    }
    for(const {key,name}of FUR_CONTROLS){
      if(src[key]===undefined)result[key]=DEFAULT_APPEARANCE[key];
      else{if(typeof src[key]!=='number'||!Number.isFinite(src[key]))throw new Error(name+' 값은 숫자여야 합니다.');result[key]=clamp(src[key],0,1);}
    }
    result.contrast=typeof src.contrast==='number'&&Number.isFinite(src.contrast)?clamp(src.contrast,0,1):DEFAULT_APPEARANCE.contrast;
    result.blur=typeof src.blur==='number'&&Number.isFinite(src.blur)?clamp(src.blur,0,1):DEFAULT_APPEARANCE.blur;
    result.cut=!!src.cut;
    result.color=typeof src.color==='string'&&/^#[0-9a-f]{6}$/i.test(src.color)?src.color.toLowerCase():'';
    result.shadow=src.shadow!==false;
    result.see=typeof src.see==='number'&&Number.isFinite(src.see)?clamp(src.see,0,1):null;
    result.rough=typeof src.rough==='number'&&Number.isFinite(src.rough)?clamp(src.rough,0,1):null;
    result.color2=typeof src.color2==='string'&&/^#[0-9a-f]{6}$/i.test(src.color2)?src.color2.toLowerCase():'';
    /* what Jev read from the task for the flat looks (kept with the shape so the app and the device draw the same picture) */
    /* gradient look: dots the person placed by hand on the stage (position, size, blur, colour for each), kept with the shape */
    if(Array.isArray(src.gradDots)){const n3=(v,a,b,d)=>typeof v==='number'&&Number.isFinite(v)?Math.round(clamp(v,a,b)*1e3)/1e3:d,hx=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():'';
      const D=src.gradDots.filter(d=>d&&typeof d==='object'&&hx(d.c)).slice(0,6).map(d=>({x:n3(d.x,-2.5,2.5,0),y:n3(d.y,-2.5,2.5,0),r:n3(d.r,.05,1.8,.4),s:n3(d.s,.004,1.4,.1),c:hx(d.c),...(hx(d.c2)?{c2:hx(d.c2)}:{}),dx:n3(d.dx,-3,3,0),dy:n3(d.dy,-3,3,0),a:n3(d.a,.3,3,1),f:n3(d.f,0,1,0)}));
      if(D.length)result.gradDots=D;}
    /* the whole object's size (걸릴 것 같음), always present so an earlier blob's size cannot stay on the renderer */
    result.size=typeof src.size==='number'&&Number.isFinite(src.size)?clamp(src.size,.6,1.4):null;
    const lj=src.lookJ&&typeof src.lookJ==='object'?src.lookJ.gradient:null;
    if(lj&&typeof lj==='object')result.lookJ={gradient:{comp:String(lj.comp||'').slice(0,12),dot:String(lj.dot||'').slice(0,12),apart:typeof lj.apart==='number'?clamp(lj.apart,0,1):null,colours:typeof lj.colours==='number'?clamp(lj.colours,0,1):null,...Object.fromEntries(['flow','link','haze'].filter(k=>typeof lj[k]==='number').map(k=>[k,clamp(lj[k],0,1)])),key:String(lj.key||'').slice(0,160)}};
    return result;
  }
  function applyConfiguration(data){
    if(!data||![1,2,3,4,5].includes(data.version))throw new Error('지원하는 Task Matter 설정 파일이 아닙니다.');
    const axes=cleanAxes(data.axes),mood=cleanMood(data.mood),geo=cleanGeo(data.geo),appearance=data.version===1?{...DEFAULT_APPEARANCE}:cleanAppearance(data.appearance);
    state.axes=axes;state.mood=mood;state.geo=geo;state.appearance=appearance;
    if(typeof data.task==='string')state.task=(window.TMi18n?TMi18n.t(data.task):data.task).slice(0,80);   /* a kept example name comes back in English */
    if(typeof data.kind==='string'&&KINDS[data.kind]){SAVE_KIND=data.kind;SAVE_SUB=typeof data.sub==='string'?data.sub:null;KIND_SET=true;}
    if(typeof data.motion==='boolean'&&!IS_QA)state.motion=data.motion&&!REDUCED_MOTION;
    state.yaw=Number.isFinite(data.yaw)?data.yaw%(Math.PI*2):.28;
    state.pitch=Number.isFinite(data.pitch)?clamp(data.pitch,-1.35,1.35):-.12;
    state.roll=Number.isFinite(data.roll)?clamp(data.roll,-.8,.8):0;
    OWN=Object.fromEntries((Array.isArray(data.own)?data.own:[]).filter(k=>typeof k==='string').map(k=>[k,true]));
    state.preset=null;
  }
  function restore(){if(IS_QA)return;for(const key of [STORAGE_KEY,...LEGACY_KEYS]){try{const saved=JSON.parse(localStorage.getItem(key));if(saved){applyConfiguration(saved);return;}}catch{/* An unreadable save must never block the controls; try the next one. */}}}
  function serialise(){return {version:5,task:state.task,kind:SAVE_KIND,...(SAVE_SUB?{sub:SAVE_SUB}:{}),mood:{...state.mood},geo:{...state.geo},axes:{...state.axes},appearance:{...state.appearance},own:Object.keys(OWN).filter(k=>OWN[k]),motion:state.motion,yaw:state.yaw,pitch:state.pitch,roll:state.roll||0};}
  function persist(){if(IS_QA)return;clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(serialise()));}catch{$('save-status').textContent='설정 내보내기로 보관하세요';}},200);}
  function toast(message,ms=3300){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;toastTimer=setTimeout(()=>{$('toast').hidden=true;},ms);}
  const changed=()=>{if(STEP===2||STEP===4||STEP===5)setStep(3);state.preset=null;syncPresets();invalidate();persist();scheduleLibrary();};
  let libTimer=null;const scheduleLibrary=()=>{clearTimeout(libTimer);libTimer=setTimeout(()=>renderLibrary(),120);};

  /* ---------- Mood sliders ---------- */
  function anchorSlider(container,def,idPrefix,onChange){
    const row=document.createElement('div');row.className='mood-axis'+(def.bipolar?' bipolar':'');row.style.setProperty('--from',def.from);row.style.setProperty('--to',def.to);
    const anchors=def.anchors||def.labels;
    row.innerHTML=`<div class="mood-top"><div class="mood-title"><label for="${idPrefix}-${def.key}">${def.name}</label>${def.question?`<span class="mood-q" id="q-${def.key}">${def.question}</span>`:''}</div><output class="mood-anchor" id="anchor-${def.key}" for="${idPrefix}-${def.key}"></output></div><input class="mood-range" id="${idPrefix}-${def.key}" type="range" min="0" max="100" step="1"${def.question?` aria-describedby="q-${def.key}"`:''}>`+
      (anchors?`<div class="mood-ticks" role="group" aria-label="${def.name} 기준말">${anchors.map((a,i)=>`<button type="button" data-i="${i}" aria-label="${def.name}: ${a}">${a}</button>`).join('')}</div>`:`<div class="axis-ends"><span>${def.low}</span><span>${def.high}</span></div>`);
    container.appendChild(row);
    $(`${idPrefix}-${def.key}`).addEventListener('input',event=>onChange(Number(event.target.value)/100));
    row.querySelectorAll('.mood-ticks button').forEach(button=>button.addEventListener('click',()=>onChange((Number(button.dataset.i)+.5)/5)));
  }
  function syncAnchorSlider(def,idPrefix,v){
    const value=Math.round(v*100),range=$(`${idPrefix}-${def.key}`),anchors=def.anchors||def.labels,i=anchorIndex(v);
    range.value=value;
    const label=anchors?anchors[i]:(value===0?def.low:value+' / 100');
    range.setAttribute('aria-valuetext',label+' ('+value+'/100)');
    $(`anchor-${def.key}`).textContent=label;
    range.closest('.mood-axis').querySelectorAll('.mood-ticks button').forEach((b,j)=>b.setAttribute('aria-current',String(j===i)));
  }
  const moodDef=k=>k==='time'?TIME:MOOD.find(d=>d.key===k);
  function paintGuess(){for(const k of ASKED){const el=$('mood-'+k);if(el)el.closest('.mood-axis').dataset.guess=GUESSED&&!TOUCH[k]?'1':'0';}const g=$('assess-kinds');if(g){g.dataset.guess=GUESSED&&!TOUCH.kind?'1':'0';g.querySelectorAll('button[data-kind]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.kind===SAVE_KIND)));}paintKinds();paintAxisShapes();}
  function createMoodControls(){
    paintKindChips();
    createAxisShapes();
    const add=(box,def)=>anchorSlider(box,def,'mood',v=>{state.mood[def.key]=clamp(v,0,1);if(ASKED.includes(def.key)){TOUCH[def.key]=true;applyAxisShape(def.key);syncGeo();paintGuess();}else{applyAxisShape(def.key);syncGeo();}syncAnchorSlider(def,'mood',state.mood[def.key]);syncMoodCaption();changed();});
    for(const k of ASKED)add($('mood'),moodDef(k));for(const k of['tension','cohesion'])add($('mood-more'),moodDef(k));
  }
  function moodWords(){
    const m=state.mood,words=[];
    if(m.weight<.2)words.push('가벼운');else if(m.weight>=.8)words.push('무거운');else if(m.weight>=.55)words.push('묵직한');
    if(m.pull<.2)words.push('피하고 싶은');else if(m.pull<.4)words.push('손이 잘 안 가는');else if(m.pull>=.8)words.push('설레는');else if(m.pull>=.6)words.push('마음이 가는');
    if(m.tension>=.75)words.push('조마조마한');else if(m.tension>=.5)words.push('신경 쓰이는');
    if(m.urgency>=.8)words.push('오늘 해야 하는');else if(m.urgency>=.6)words.push('급한');else if(m.urgency<.2)words.push('언젠가의');
    if(m.cohesion>=.8)words.push('또렷한');else if(m.cohesion<.2)words.push('아직 날것인');
    return words;
  }
  function syncMoodCaption(){const words=moodWords();$('mood-caption').textContent=words.length?words.join(' · ')+' 일':'담담한 일';}

  /* ---------- Geometric elements ---------- */
  function createGeoControls(){
    for(const prim of PRIMS){
      const b=document.createElement('button');b.type='button';b.className='prim-option';b.dataset.prim=prim.id;b.setAttribute('aria-pressed','false');
      b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${prim.icon}</svg><span>${prim.label}</span>`;
      b.addEventListener('click',()=>{state.geo.prim=prim.id;syncGeo();changed();});$('geo-prim').appendChild(b);
    }
    if(!IS_QA){document.body.classList.add('axis-lock');$('geo-prim').style.display='none';const n=document.createElement('p');n.id='prim-locked';n.className='prim-locked';$('geo-prim').after(n);}
    const own=document.createElement('div');own.id='geo-own';own.className='geo-own';
    own.innerHTML=['pa','pb'].map(k=>`<div class="contrast-row own-row" data-k="${k}"><label for="geo-${k}" id="geo-${k}-label"><span class="own-name"></span></label><input id="geo-${k}" class="axis-range" type="range" min="0" max="100" step="1"><output id="geo-${k}-value" for="geo-${k}"></output></div>`).join('');
    ($('prim-locked')||$('geo-prim')).after(own);
    for(const k of ['pa','pb'])$('geo-'+k).addEventListener('input',e=>{state.geo[k]=Number(e.target.value)/100;syncOwn();changed();});
    for(const n of FOLDS){
      const b=document.createElement('button');b.type='button';b.className='fold-option';b.dataset.fold=n;b.setAttribute('aria-pressed','false');
      b.innerHTML=n?`<svg viewBox="-12 -12 24 24" aria-hidden="true">${Array.from({length:n},(_,i)=>`<line x1="0" y1="0" x2="${(9*Math.cos(i*2*Math.PI/n-Math.PI/2)).toFixed(2)}" y2="${(9*Math.sin(i*2*Math.PI/n-Math.PI/2)).toFixed(2)}"/>`).join('')}</svg><span>${n}겹</span>`:'<span>없음</span>';
      b.setAttribute('aria-label',n?n+'겹 회전 대칭':'대칭 없음');
      b.addEventListener('click',()=>{state.geo.fold=n;syncGeo();changed();});$('geo-fold').appendChild(b);
    }
    $('geo-flip').addEventListener('click',()=>{state.geo.flip=!state.geo.flip;syncGeo();changed();});
    for(const def of GEO_SLIDERS)anchorSlider($('geo-sliders'),def,'geo',v=>{state.geo[def.key]=clamp(v,0,1);syncAnchorSlider(def,'geo',state.geo[def.key]);changed();});
  }
  function syncOwn(){const prim=PRIMS.find(p=>p.id===state.geo.prim),names=prim.params||[];$('geo-own').hidden=!names.length;
    ['pa','pb'].forEach((k,i)=>{const row=$('geo-own').querySelector(`[data-k="${k}"]`),n=names[i];row.hidden=!n||n==='-';if(row.hidden)return;$('geo-'+k+'-label').querySelector('.own-name').textContent=prim.label+' · '+n;const v=Math.round((state.geo[k]??.5)*100);$('geo-'+k).value=v;$('geo-'+k).style.setProperty('--value',v+'%');$('geo-'+k+'-value').textContent=v;});}
  function syncGeo(){lockPrim();{const n=$('prim-locked');if(n){const s=AX_SHAPES.find(x=>x[0]===state.geo.prim);n.textContent=T(kname(SAVE_KIND)+'의 기본 도형 · '+(s?s[1]:state.geo.prim)+' (위 유형에서 바꿔요)',kname(SAVE_KIND)+' base shape: '+(s?s[2]:state.geo.prim)+' (change it under Type above)');}}syncOwn();if(typeof syncFoldRelevance==='function')syncFoldRelevance();
    document.querySelectorAll('.prim-option').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.prim===state.geo.prim)));
    document.querySelectorAll('.fold-option').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.fold)===state.geo.fold)));
    $('geo-flip').setAttribute('aria-pressed',String(state.geo.flip));
    for(const def of GEO_SLIDERS)syncAnchorSlider(def,'geo',state.geo[def.key]);paintRecEdit();paintShapeLayer();
    syncAppearance();
  }
  /* Research-informed starting point (see RESEARCH). Only moves geometry + shape axes; the person keeps the final say. */
  function suggestFromMood(quiet){
    const m=state.mood,a=state.axes,g=state.geo;
    a.angularity=clamp(.06+.55*m.tension+.35*(.5-m.pull),0,1);
    a.regularity=clamp(.35+.4*(m.pull-.5)+.35*m.cohesion-.25*m.tension,0,1);
    a.texture=clamp(.03+.45*m.tension*m.tension,0,1);
    g.twist=clamp(.6*m.tension*(1-.6*m.cohesion),0,1);
    g.taper=m.pull<.35&&m.tension>.45?.22:clamp(.5+.3*(m.pull-.5),0,1);
    g.stretch=clamp(.55-.45*(m.weight-.35),.2,.8);
    g.fold=m.pull>=.6&&m.tension<.45?6:(m.cohesion>=.7?4:0);
    g.facet=m.tension>=.7?.3:0;
    g.flip=false;
    state.preset=null;if(quiet)return;syncUI();invalidate();persist();
    const why=[];
    why.push(a.angularity>.45?'긴장·회피가 커서 각을 세웠어요':'편안한 쪽이라 곡선을 살렸어요');
    if(g.taper<.4)why.push('피하고 싶고 긴장된 일이라 아래로 뾰족하게');else if(g.taper>.55)why.push('끌리는 일이라 위로 솟게');
    if(g.fold)why.push(g.fold+'겹 대칭으로 정돈');
    toast('연구 경향으로 제안했어요: '+why.join(', ')+'. 마음에 안 들면 바로 고쳐 보세요.',5200);
  }

  /* ---------- Shape axes ---------- */
  function createControls(){
    const container=$('axes');
    for(const def of DEFINITIONS){
      const row=document.createElement('div');row.className='axis';
      row.innerHTML=`<div class="axis-top"><div class="axis-title"><svg class="axis-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${def.icon}"/></svg><label for="axis-${def.key}">${def.name}</label></div><div class="axis-values"><button class="axis-reset" type="button" aria-label="${def.name} 초기화" title="이 축만 초기화">↺</button><input class="axis-number" id="number-${def.key}" aria-label="${def.name} 수치" type="number" min="0" max="100" step="1" inputmode="numeric"><span class="percent" aria-hidden="true">/100</span></div></div><input class="axis-range" id="axis-${def.key}" type="range" min="0" max="100" step="1" aria-describedby="description-${def.key}" title="${def.description}"><div class="axis-ends" id="description-${def.key}"><span>${def.low}</span><span>${def.high}</span></div>`;
      container.appendChild(row);
      $(`axis-${def.key}`).addEventListener('input',event=>changeAxis(def.key,Number(event.target.value)/100));
      const numeric=$(`number-${def.key}`);
      numeric.addEventListener('input',()=>{if(numeric.value!==''&&Number.isFinite(numeric.valueAsNumber))changeAxis(def.key,numeric.valueAsNumber/100,true);});
      const commitNumeric=()=>changeAxis(def.key,Math.round(state.axes[def.key]*100)/100);
      numeric.addEventListener('change',commitNumeric);numeric.addEventListener('blur',commitNumeric);
      numeric.addEventListener('keydown',event=>{if(event.key==='Enter')numeric.blur();});
      row.querySelector('.axis-reset').addEventListener('click',()=>changeAxis(def.key,BASE[def.key]));
    }
  }
  function changeAxis(key,value,preserveNumeric=false){state.axes[key]=clamp(value,0,1);syncAxis(key,preserveNumeric);if(key==='porosity')syncAppearance();changed();}
  function syncAxis(key,preserveNumeric=false){const value=Math.round(state.axes[key]*100),range=$(`axis-${key}`);range.value=value;range.style.setProperty('--value',value+'%');range.setAttribute('aria-valuetext',value+' / 100');if(!preserveNumeric)$(`number-${key}`).value=value;}

  /* ---------- Surface, core, palette, fur ---------- */
  /* 보는 방식: the look is one setting in matter-core (window.TMLook, shared by lab, app and device); the lab only shows and edits it */
  const T=(ko,en)=>window.TMLang?TMLang.t(ko,en):ko;
  const LOOKS=[
    {id:'lab',name:['지금 랩','Lab'],sub:['원래 랩 그대로','the lab as it was'],desc:['지금까지의 랩 화면 그대로예요. 겉 재질과 속을 직접 골라 다듬어요.','The lab as it has always looked. Pick the shell material and the inside yourself.'],sliders:[]},
    {id:'sphere',name:['구 속 덩어리','Sphere'],sub:['유리 구 안의 덩어리','blob inside glass'],desc:['얇은 유리 구 안에 덩어리가 떠 있어요. 무거운 일은 바닥에 가라앉고, 다섯 값은 속(부담의 종류)에서 움직여요.','The blob floats in a thin glass sphere. Heavy tasks sink to the bottom; the five values move the inside (the kind of burden).'],
      panel:[['구와 속','Sphere and inside'],['유리 구와 그 안의 덩어리를 조절해요. 속의 종류는 아래 ‘속’에서 골라요. 겉 재질·무늬·번짐·배경은 이 방식에서 쓰이지 않아 숨겼어요.','Tune the glass sphere and the blob inside it. Pick the kind of inside under ‘속 (Inside)’ below. Shell material, pattern, edge blur and background do not act in this look, so they are hidden.']],
      sliders:[
        ['sink',['가라앉음','Sinking'],['떠 있게','floats'],['바닥까지','to the bottom'],{by:['무게','weight']}],
        ['heat',['테 달아오름','Rim heat'],['없음','none'],['뜨겁게','hot'],{by:['급함','urgency']}],
        ['size',['덩어리 크기','Blob size'],['작게','small'],['크게','large']],
        {free:1},
        ['frost',['서리','Frost'],['맑게','clear'],['뿌옇게','misty']],['film',['무지개빛','Iridescence'],['없음','none'],['강하게','strong']],['rim',['유리 가장자리','Glass edge'],['희미하게','faint'],['또렷하게','crisp']]]},
    {id:'gradient',name:['그라데이션','Gradient'],sub:['겹친 잉크 점','stacked ink dots'],desc:['덩어리를 그리지 않고, 부드러운 잉크 점 몇 개를 겹쳐 과업을 그려요. 점을 어떻게 짜고 점 하나가 어떤 모양일지는 제브가 할 일을 읽고 골라요. 부담이 클수록 앞 점이 짙고 커지고, 무거우면 아래로 치우쳐요. 끌리면 뒤로 길게 끌리고, 긴장하면 가장자리가 또렷해지고, 급하면 앞 점이 뛰어요. 하나됨이 낮으면 점들이 따로 떨어져요.','No blob is drawn: the task becomes a few soft ink dots stacked on each other. Jev reads the task and picks how the dots are arranged and what one dot looks like. More burden makes the front dot deeper and larger; weight shifts it down; pull drags the body out behind; tension makes edges crisp; urgency makes the front dot beat; low oneness lets the dots sit apart.'],
      panel:[['겹친 잉크 점','Stacked ink dots'],['점을 어떻게 짜고, 점 하나가 어떤 모양이고, 서로 얼마나 떨어져 있는지 조절해요. 이 방식에서 쓰이지 않는 조절(기하 요소, 형태의 성격, 겉 재질, 속, 무늬, 배경)은 모두 숨겼어요. 색은 아래 ‘색 팔레트’에서 와요.','How the dots are arranged, what one dot looks like and how far apart they sit. Every control this look does not use (geometry, shape character, shell material, inside, pattern, background) is hidden. Colours come from the palette below.']],
      sliders:[
        ['comp',['짜임','Arrangement'],null,null,{by:['제브','Jev'],auto:'comp',choices:[['과업 따라','by task'],['치우친 핵','off-centre'],['겹겹','nested'],['꼬리','tail'],['알약','capsule'],['납작','flat'],['두 점','two dots']]}],
        ['shape',['점 모양','Dot shape'],null,null,{by:['제브','Jev'],auto:'dot',choices:[['과업 따라','by task'],['원','round'],['타원','oval'],['물방울','drop'],['둥근 네모','soft square'],['둥근 세모','soft triangle']]}],
        ['apart',['서로 떨어짐','Apart'],['겹쳐서','nested'],['따로따로','separate'],{by:['하나됨','oneness']}],
        ['hue',['색 벌어짐','Hue spread'],['한 색 계열','one family'],['먼 색끼리','contrasting'],{by:['제브','Jev']}],
        ['depth',['앞 점 짙기','Front dot depth'],['옅고 작게','pale, small'],['짙고 크게','deep, large'],{by:['부담','burden']}],
        ['offset',['치우침','Offset'],['한가운데','centred'],['가장자리까지','to the edge'],{by:['무게','weight']}],
        ['angle',['치우친 방향','Direction'],['왼쪽','left'],['오른쪽','right'],{by:['무게','weight']}],
        ['drag',['끌린 길이','Drag'],['없음','none'],['길게','long'],{by:['끌림','pull']}],
        ['edge',['가장자리','Edges'],['흐리게','blurred'],['또렷하게','crisp'],{by:['긴장','tension']}],
        ['pulse',['박동','Beat'],['약하게','faint'],['크게','strong'],{by:['급함','urgency']}],
        {free:1},
        ['count',['점 개수','Dots'],null,null,{choices:[['짜임대로','as arranged'],['둘','2'],['셋','3'],['넷','4']]}],
        ['wob',['윤곽 흔들림','Outline wobble'],['매끈하게','smooth'],['울퉁불퉁','blotchy']],
        ['flow',['흐름','Flow'],['곧게','still'],['휘어 흐름','bends and streams'],{by:['제브','Jev']}],['flowd',['흐름 결','Flow grain'],['크게 한두 번','a few wide bends'],['잘게 여러 번','many small bends']],
        ['merge',['녹아 붙음','Melting together'],['따로','apart'],['이어 붙음','joined by a neck'],{by:['제브','Jev']}],
        ['spray',['뿌린 결','Sprayed edge'],['매끈하게','clean'],['흩뿌린 듯','sprayed'],{by:['제브','Jev']}],
        ['thru',['비침','See-through'],['덮음','covers'],['비쳐 섞임','shows through']],
        ['inner',['점 안 번짐','Bleed inside a dot'],['한 색 그대로','flat colour'],['번지며 옅어짐','runs and thins']],['gdir',['번지는 방향','Bleed direction'],null,null,{choices:[['아래로','down'],['오른쪽으로','right'],['위로','up'],['왼쪽으로','left']]}],
        ['order',['색 순서','Colour order'],null,null,{choices:[['옅은 색이 바깥','pale outside'],['짙은 색이 바깥','deep outside']]}],
        ['sat',['채도','Saturation'],['차분하게','muted'],['선명하게','vivid']],['contrast',['명암 차','Depth contrast'],['비슷하게','close'],['크게','wide']],
        ['size',['크기','Size'],['작게','small'],['크게','large']],['soft',['흐림','Blur'],['또렷','sharp'],['흐릿','soft']],['grain',['입자','Grain'],['없음','none'],['거칠게','coarse']]]},
    {id:'chroma',name:['크로마토그래피','Chromatography'],sub:['잉크가 띠로 번짐','ink bleeding into bands'],desc:['덩어리 자리에 잉크가 앉고, 색이 번지면서 띠로 갈라져요. 무거우면 아래로 흘러내리고, 끌릴수록 멀리 번지고, 뭉칠수록 띠가 또렷해요.','Ink sits where the blob is and its colours separate into bands as they bleed. Weight makes it run down, pull bleeds it further, cohesion keeps the bands crisp.'],
      panel:[['잉크와 띠','Ink and bands'],['번짐 거리, 띠, 잉크, 종이 결, 흘러내림을 조절해요. 겉 재질·속·무늬·배경은 이 방식에서 쓰이지 않아 숨겼어요. 띠 색은 아래 ‘색 팔레트’에서 와요.','Tune the bleed, the bands, the ink, the paper fibre and the drip. Shell material, inside, pattern and background do not act in this look, so they are hidden. Band colours come from the palette below.']],
      sliders:[
        ['dir',['번짐 방향','Direction'],['아래로 흘러내림','runs down'],['위로 피어오름','rises'],{by:['무게·끌림','weight · pull']}],
        ['drip',['흘러내림 길이','Drip'],['조금','little'],['많이','long'],{by:['무게','weight']}],
        ['spread',['번짐 거리','Bleed'],['가깝게','near'],['멀리','far'],{by:['끌림','pull']}],
        ['texture',['번짐 결','Bleed grain'],null,null,{by:['긴장','tension'],choices:[['매끈','smooth'],['섬유','fibre'],['점','dots'],['주름','frill']]}],
        ['fiber',['결 세기','Grain strength'],['약하게','soft'],['강하게','strong'],{by:['긴장','tension']}],
        ['crisp',['띠 또렷함','Band edges'],['흐리게','soft'],['또렷하게','crisp'],{by:['하나됨','oneness']}],
        ['layers',['겹쳐 찍기','Layered prints'],['한 장','one'],['네 장','four'],{by:['얽힘','tangle']}],
        ['cut',['윤곽 자르기','Cut outline'],['번진 윤곽','bled'],['칼 윤곽','knife-cut'],{by:['하나됨','oneness']}],
        {free:1},
        ['bands',['띠 수','Bands'],['두 줄','two'],['다섯 줄','five']],['ink',['잉크 진하기','Ink'],['옅게','pale'],['진하게','dense']]]}];
  const tx=a=>Array.isArray(a)?T(a[0],a[1]):a;
  function createLookControls(){
    const L=window.TMLook;if(!L){$('look-card').hidden=true;return}
    const box=$('look-options');
    for(const o of LOOKS){if(!L.looks.includes(o.id))continue;/* a look that is switched off (TM_LOOKS in look.js) is not offered */const b=document.createElement('button');b.type='button';b.className='look-option';b.dataset.look=o.id;b.setAttribute('aria-pressed','false');
      b.innerHTML='<i aria-hidden="true"></i><b></b><span></span>';
      b.addEventListener('click',()=>L.set({look:o.id}));box.append(b)}
    for(const b of $('look-paper').querySelectorAll('button'))b.addEventListener('click',()=>{const c=L.get();if(c.look!=='lab')L.set({p:{[c.look]:{bg:+b.dataset.bg}}})});
    L.on(()=>{syncLook();renderNow()});
    /* language: one site-wide setting (TMLang); the lab's own copy is Korean for now, the parts below follow it */
    const lb=$('tm-lang');if(window.TMLang){lb&&lb.addEventListener('click',()=>TMLang.set(TMLang.get()==='en'?'ko':'en'));TMLang.on(()=>{lookShown='';syncLook();syncLangBits()});document.documentElement.lang=TMLang.get()||'ko';syncLangBits()}else if(lb)lb.hidden=true;
    syncLook()}
  function syncLangBits(){const en=window.TMLang&&TMLang.get()==='en';for(const el of document.querySelectorAll('[data-ko][data-en]'))el.textContent=en?el.dataset.en:el.dataset.ko}
  let lookShown='';
  function lookTexts(){const flat=window.TMLook&&TMLook.get().look==='gradient',sw=(el,a,b)=>{if(el)el.textContent=flat?b:a};
      sw(document.querySelector('#colour-label small'),'직접 고르거나, 판별한 색 쓰기','직접 고르거나, 판별한 색 쓰기');
      sw(document.querySelector('.llm-head span'),'현재 마음·기하·형태·재질 값을 그대로 보내 새 행동을 만들어요.','현재 마음 값을 그대로 보내 새 행동을 만들어요.');
      sw(document.querySelector('[data-appearance="palette"][data-value="material"] span:last-child'),'재질 기본','기본 색');}
  function syncLook(){
    const L=window.TMLook,c=L.get(),o=LOOKS.find(x=>x.id===c.look)||LOOKS[0],P=c.p[c.look]||{};
    for(const b of $('look-options').children)b.setAttribute('aria-pressed',String(b.dataset.look===c.look));
    for(const b of $('look-options').children){const x=LOOKS.find(y=>y.id===b.dataset.look);b.querySelector('b').textContent=tx(x.name);b.querySelector('span').textContent=tx(x.sub)}
    $('look-desc').textContent=tx(o.desc);const pp=$('look-paper');pp.hidden=c.look==='lab';
    for(const b of pp.querySelectorAll('button'))b.setAttribute('aria-pressed',String((P.bg>=.5?1:0)===+b.dataset.bg));
    $('stage').classList.toggle('paper-light',c.look!=='lab'&&!(P.bg>=.5));
    {const st=$('auto-shape-status'),D=['할일을 적으면 마음·형태·재질·색을 한 번에 제안해요. 저장한 기록이 쌓일수록 제안이 내 취향을 따라가요.','할 일을 적으면 마음 값과 색을 제안하고, 제브가 그 할 일을 읽어 짜임과 점 모양을 골라요.'];if(st&&D.includes(st.textContent))st.textContent=D[c.look==='gradient'?1:0];}
    lookTexts();
    document.body.dataset.look=c.look;const lp=$('look-panel');lp.hidden=c.look==='lab';if(o.panel){$('look-panel-h').textContent=tx(o.panel[0]);$('look-panel-p').textContent=tx(o.panel[1])}
    const wrap=$('look-sliders');
    if(lookShown!==c.look){lookShown=c.look;wrap.textContent='';
      for(const it of o.sliders){
        if(!Array.isArray(it)){const h=document.createElement('div');h.className='look-group';h.textContent=T('보는 방식만 바꾸는 조절','Look only');wrap.append(h);continue}
        const [k,name,lo,hi,op={}]=it,d=document.createElement('div');d.className='look-slider';
        if(op.choices){d.innerHTML=`<label><span></span><i class="look-by"></i></label><div class="look-chips" role="group"></div>`;const box=d.querySelector('.look-chips');
          op.choices.forEach((ch,i)=>{const b=document.createElement('button');b.type='button';b.textContent=tx(ch);b.dataset.v=String(i/(op.choices.length-1));if(!i&&op.auto){b.dataset.auto=op.auto;b.dataset.base=tx(ch)}b.addEventListener('click',()=>L.set({p:{[c.look]:{[k]:+b.dataset.v}}}));box.append(b)});d.id='look-'+k}
        else{d.innerHTML=`<label for="look-${k}"><span></span><i class="look-by"></i><output></output></label><input id="look-${k}" type="range" min="0" max="100" step="1"><div class="axis-ends"><span></span><span></span></div>`;
          const ends=d.querySelectorAll('.axis-ends span');ends[0].textContent=tx(lo);ends[1].textContent=tx(hi);
          const r=d.querySelector('input');r.addEventListener('input',()=>L.set({p:{[c.look]:{[k]:r.value/100}}}))}
        d.querySelector('label span').textContent=tx(name);const by=d.querySelector('.look-by');if(op.by){by.textContent='← '+tx(op.by);by.title=T('이 과업 값이 함께 움직여요','This task value moves it too')}else by.remove();
        wrap.append(d)}
      if(o.sliders.length){const rb=document.createElement('button');rb.type='button';rb.className='text-button look-reset';rb.textContent=T('이 방식 기본값으로','Reset this look');rb.addEventListener('click',()=>L.reset(L.get().look));wrap.append(rb)}}
    for(const it of o.sliders){if(!Array.isArray(it))continue;const k=it[0],el=$('look-'+k);if(!el)continue;const pv=P[k]??TMLook.defaults[c.look]?.[k]??0;
      if(el.classList.contains('look-slider')){for(const b of el.querySelectorAll('.look-chips button'))b.setAttribute('aria-pressed',String(Math.abs(+b.dataset.v-pv)<.01));continue}
      const v=Math.round(pv*100);if(document.activeElement!==el)el.value=v;el.parentElement.querySelector('output').textContent=v}
    if(typeof syncLookAuto==='function')requestAnimationFrame(()=>syncLookAuto(true))}
  function createAppearanceControls(){
    for(const [key,options]of Object.entries(APPEARANCE_OPTIONS)){
      const container=$('appearance-'+key);
      for(const option of options){if(option.old)continue;/* kept for old records, no longer offered (Hesse 2026-12-10: only empty, ember, grains) */
        const button=document.createElement('button');button.type='button';button.className='appearance-option';button.dataset.appearance=key;button.dataset.value=option.id;button.setAttribute('aria-pressed','false');
        const swatch=document.createElement('span');swatch.className='appearance-swatch '+key+'-'+option.id;swatch.setAttribute('aria-hidden','true');button.appendChild(swatch);
        const label=document.createElement('span');label.textContent=option.label;button.appendChild(label);
        button.addEventListener('click',()=>{state.appearance[key]=option.id;if(key==='material'){state.appearance.see=null;state.appearance.rough=null;}syncAppearance();changed();});container.appendChild(button);
      }
    }
    for(const {key}of FUR_CONTROLS){
      const range=$('fur-'+key),number=$('fur-number-'+key);
      const update=(value,preserveNumeric=false)=>{state.appearance[key]=clamp(value,0,1);syncFurControl(key,preserveNumeric);invalidate();persist();};
      range.addEventListener('input',()=>update(Number(range.value)/100));
      number.addEventListener('input',()=>{if(number.value!==''&&Number.isFinite(number.valueAsNumber))update(number.valueAsNumber/100,true);});
      const commit=()=>update(Math.round(state.appearance[key]*100)/100);
      number.addEventListener('change',commit);number.addEventListener('blur',commit);
      number.addEventListener('keydown',event=>{if(event.key==='Enter')number.blur();});
    }
    $('reset-fur').addEventListener('click',()=>{for(const {key}of FUR_CONTROLS)state.appearance[key]=DEFAULT_APPEARANCE[key];syncAppearance();invalidate();persist();});
    const rules=$('axis-rules');
    const group=title=>{const h=document.createElement('dt');h.className='rules-group';h.textContent=title;rules.append(h);};
    const item=(t,d)=>{const term=document.createElement('dt');term.textContent=t;const description=document.createElement('dd');description.textContent=d;rules.append(term,description);};
    group('마음의 무게');for(const def of MOOD)item(def.name+'  ('+def.anchors[0]+' → '+def.anchors[4]+')',def.description);
    group('기하 요소');item('바탕 형태','덩어리·조약돌·상자·기둥·뿔·고리·결정·별 중에서 출발점을 골라요. 형태의 다섯 축은 이 바탕 위에 더해져요.');item('회전 대칭','위에서 내려다봤을 때 같은 모양이 2–8번 반복되게 접어요. 불규칙한 결도 꽃잎처럼 정돈돼요.');for(const def of GEO_SLIDERS)item(def.name,def.description);
    group('형태의 성격');for(const def of DEFINITIONS)item(def.name,def.description);
    const list=$('research-list');
    for(const r of RESEARCH){if(r.group){const g=document.createElement('li');g.className='research-group';g.textContent=r.group;list.appendChild(g);continue;}const li=document.createElement('li');li.innerHTML=`<strong></strong><p></p><span class="research-use"></span><a target="_blank" rel="noopener noreferrer"></a>`;li.querySelector('strong').textContent=r.title;li.querySelector('p').textContent=r.body;li.querySelector('.research-use').textContent='→ 반영: '+r.use;const a=li.querySelector('a');a.href=r.url;a.textContent=r.cite;list.appendChild(li);}
    const caveat=document.createElement('li');caveat.className='research-caveat';caveat.innerHTML='<strong>주의할 점</strong><p>곡선 선호가 일본에서는 재현되지 않았다는 연구가 있고, 곡선과 각에 대한 선호는 사람마다 차이가 커요. 이 경향은 정답이 아니라 출발점이에요.</p>';list.appendChild(caveat);
  }
  function syncFurControl(key,preserveNumeric=false){const value=Math.round(state.appearance[key]*100),range=$('fur-'+key);range.value=value;range.style.setProperty('--value',value+'%');range.setAttribute('aria-valuetext',value+' / 100');if(!preserveNumeric)$('fur-number-'+key).value=value;}
  function appearanceLabel(key){return APPEARANCE_OPTIONS[key].find(option=>option.id===state.appearance[key]).label;}
  function coreVisible(){return state.appearance.core==='none'||seeValue()>.3||state.appearance.cut||state.axes.porosity>.25||state.geo.prim==='ring';}
  function syncAppearance(){
    for(const button of document.querySelectorAll('[data-appearance]'))button.setAttribute('aria-pressed',String(state.appearance[button.dataset.appearance]===button.dataset.value));lookTexts();
    if(EXPO)state.appearance.background='dark';/* exhibition: the background options are hidden, the stage stays dark */
    $('stage').dataset.background=state.appearance.background;
    $('appearance-summary').textContent=PRIMS.find(p=>p.id===state.geo.prim).label+' · '+appearanceLabel('material')+' · '+(state.appearance.core==='none'?'속 비어 있음':'속에 '+appearanceLabel('core'));
    const mat=APPEARANCE_OPTIONS.material.find(o=>o.id===state.appearance.material);let hint=mat.hint+(mat.feel?' '+FEEL_NOTES[mat.feel]:'');
    const core=APPEARANCE_OPTIONS.core.find(o=>o.id===state.appearance.core);
    if(core.hint)hint+=' 속: '+core.hint;
    if(!coreVisible())hint+=' 지금 겉면은 속을 가려요. ‘비침 정도’를 올리거나, 비치는 겉(유리·서리·젤리)을 고르거나, ‘속 들여다보기’를 켜 보세요.';
    $('material-hint').textContent=hint;
    $('material-hint').classList.toggle('is-warning',!coreVisible());
    $('toggle-cut').setAttribute('aria-pressed',String(state.appearance.cut));
    $('fur-settings').hidden=state.appearance.material!=='fur';
    const pat=state.appearance.pattern,c=state.appearance.contrast,warn=[];
    if(state.axes.porosity>.35)warn.push('작은 점·구멍이 모인 무늬는 일부 사람(약 10–15%)에게 강한 거부감을 줄 수 있어요(Cole & Wilkins 2013). 불편하면 대비를 낮추세요.');
    if(state.appearance.palette==='mood')warn.push('마음 색: 끌림은 밝기로, 긴장·급함은 채도와 파랑→주황 색상으로 바뀌어요(Valdez & Mehrabian 1994).');
    $('pattern-note').textContent=warn.join(' ');$('pattern-note').hidden=!warn.length;
    $('contrast-block').hidden=pat==='solid';syncWells();
    $('pattern-contrast').value=Math.round(c*100);$('pattern-contrast').style.setProperty('--value',Math.round(c*100)+'%');$('contrast-value').textContent=Math.round(c*100);
    const sv=Math.round(seeValue()*100);$('see-through').value=sv;$('see-through').style.setProperty('--value',sv+'%');$('see-value').textContent=sv;
    {const rv=Math.round(roughValue()*100);$('rough').value=rv;$('rough').style.setProperty('--value',rv+'%');$('rough-value').textContent=rv;}
    const bl=Math.round((state.appearance.blur||0)*100);$('edge-blur').value=bl;$('edge-blur').style.setProperty('--value',bl+'%');$('blur-value').textContent=bl;
    for(const {key}of FUR_CONTROLS)syncFurControl(key);
    syncColour();
  }

  /* ---------- Presets ---------- */
  function createPresets(){
    for(const preset of PRESETS){
      const button=document.createElement('button');button.type='button';button.className='preset';button.dataset.preset=preset.id;button.setAttribute('aria-pressed','false');
      const svg={knot:'<svg viewBox="0 0 42 42"><path d="M21 8C2-2 0 28 17 28S43 3 26 6 0 40 17 37 43 15 27 12"/></svg>',thorn:'<svg viewBox="0 0 42 42" class="fill-svg thorn-svg"><path d="M21 3l3 9 8-5-3 9 9 1-8 5 6 7-9-2 0 9-6-7-6 7 0-9-9 2 6-7-8-5 9-1-3-9 8 5z"/></svg>',ring:'<svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="12"/></svg>',crystal:'<svg viewBox="0 0 42 42" class="fill-svg crystal-svg"><path d="M21 4 33 15 21 38 9 15Z"/></svg>',conedown:'<svg viewBox="0 0 42 42" class="fill-svg cone-svg"><path d="M7 9h28L21 37Z"/></svg>',box:'<svg viewBox="0 0 42 42" class="fill-svg box-svg"><path d="M21 6 35 13v16l-14 7-14-7V13Z"/></svg>'}[preset.art]||'';
      button.innerHTML=`<span class="preset-art ${preset.art}" aria-hidden="true">${svg}</span><span><span class="preset-title">${preset.title}</span><span class="preset-desc">${preset.desc}</span></span>`;
      button.addEventListener('click',()=>{state.axes={...preset.axes};state.mood={...preset.mood};state.geo={...BASE_GEO,...(preset.geo||{})};if(preset.appearance)Object.assign(state.appearance,preset.appearance);state.task=window.TMi18n?TMi18n.t(preset.task):preset.task;state.preset=preset.id;syncUI();invalidate();persist();});
      $('presets').appendChild(button);
    }
  }
  function syncPresets(){for(const button of document.querySelectorAll('.preset'))button.setAttribute('aria-pressed',String(button.dataset.preset===state.preset));}
  function syncMotion(){$('toggle-motion').setAttribute('aria-pressed',String(state.motion));if(state.motion)startLoop();else{stopLoop();invalidate();}}
  function syncUI(){for(const {key}of DEFINITIONS)syncAxis(key);for(const def of [...MOOD,TIME])syncAnchorSlider(def,'mood',state.mood[def.key]);paintGuess();syncMoodCaption();syncGeo();$('task-name').value=state.task;$('object-name').textContent=state.task.trim()||'이름 없는 과업';syncPresets();syncAppearance();syncMotion();scheduleLibrary();}

  /* ---------- Task library: single, indivisible actions for each dimension at each of its five levels ---------- */
  const TASK_LIBRARY={
    weight:[['창문 열기','물 한 잔 따르기','알림 하나 끄기'],['책상 위 컵 치우기','내일 알람 맞추기','답장에 이모지 하나 보내기'],['장보기 목록 세 줄 적기','밀린 메일 하나 답하기','세탁기 시작 버튼 누르기'],['병원 예약 전화 걸기','과제 개요 첫 문단 쓰기','공과금 납부 화면 열기'],['미뤄 둔 사과 메시지 보내기','지도교수님께 진행 상황 메일 쓰기','세금 서류 봉투 열기']],
    pull:[['쌓인 고지서 봉투 하나 열기','미룬 연락에 ‘확인했어요’ 보내기','연체된 반납 책 가방에 넣기'],['그릇 하나 씻기','영수증 한 장 정리하기','비밀번호 하나 바꾸기'],['세탁물 개기','캘린더 일정 하나 옮기기','파일 이름 하나 바꾸기'],['궁금했던 개념 하나 검색하기','새 펜으로 한 줄 써 보기','관심 전시 일정 확인하기'],['여행지 후보 하나 저장하기','좋아하는 노래로 플레이리스트 시작하기','친구에게 먼저 만나자고 말하기']],
    tension:[['화분에 물 주기','책 한 쪽 읽기','어깨 스트레칭 한 번 하기'],['회의 링크 미리 열어 두기','내일 입을 옷 꺼내 두기','받은 파일 다운로드하기'],['발표 첫 슬라이드 소리 내어 읽기','처음 연락하는 사람에게 인사 보내기','면접 예상 질문 하나 답 적기'],['성적 확인 페이지 열기','피드백 메일 열어 보기','상사에게 휴가 일정 묻기'],['어려운 대화 첫 문장 정하기','늦은 과제 제출 버튼 누르기','미뤄 둔 전화 번호 누르기']],
    urgency:[['배우고 싶은 것 하나 적기','읽고 싶은 책 장바구니에 담기','가 보고 싶은 동네 메모하기'],['정기 검진 날짜 후보 고르기','구독 하나 해지할지 정하기','옷장 한 칸 비울 날 정하기'],['이번 주 장보기 날 캘린더에 넣기','모임 장소 후보 하나 공유하기','과제 자료 하나 찾아 두기'],['내일 회의 자료 파일 열기','가방에 충전기 넣기','내일 제출할 양식 출력하기'],['오늘 마감 신청서 제출하기','지금 약 챙겨 먹기','오늘 안에 송금 하나 보내기']],
    cohesion:[['떠오르는 생각 한 줄 적기','키워드 세 개 던져 두기','막연한 고민 한 문장으로 쓰기'],['메모 하나에 제목 붙이기','후보 두 개 중 하나 지우기','질문 하나로 좁혀 적기'],['첫 단계를 동사 하나로 쓰기','필요한 파일 하나 찾아 열기','물어볼 사람 이름 적기'],['보낼 메일 제목 확정하기','제출 파일 이름 정리하기','체크리스트 마지막 칸 확인하기'],['완성된 답장 보내기','정리된 서류 봉투 봉하기','준비된 파일 업로드하기']],
    angularity:[['따뜻한 차 우리기','담요 개기','손 씻고 로션 바르기'],['펜 꽂이 정리하기','산책 경로 하나 고르기','사진 한 장 즐겨찾기'],['문서 하나 맞춤법 검사하기','영수증 금액 하나 입력하기','회의 시간 하나 확정하기'],['계약서 조항 하나 표시하기','반대 의견 한 줄 쓰기','예산표 숫자 하나 맞추기'],['거절 메시지 보내기','잘못된 청구에 이의 제기하기','마감 연장 요청하기']],
    regularity:[['즉흥 낙서 하나 그리기','떠오른 멜로디 녹음하기','서랍 속 물건 하나 버리기'],['오늘 기분 한 단어 기록하기','사진 한 장 골라 보내기','생각나는 사람에게 안부 묻기'],['다음 주 식단 하루 정하기','운동 횟수 하나 기록하기','회의록 한 항목 채우기'],['매일 쓰는 양식에 날짜 넣기','정해진 시간에 약 먹기','주간 보고 틀에 한 줄 채우기'],['아침 루틴 첫 단계 하기','같은 시각에 물 마시기','가계부에 오늘 지출 입력하기']],
    entanglement:[['컵 하나 씻기','파일 하나 지우기','메모 하나 저장하기'],['두 사람 일정에 시간 제안하기','두 파일 중 최신본 고르기','장보기 목록 두 개 합치기'],['세 사람에게 같은 질문 보내기','겹친 일정 하나 옮기기','작업 순서 하나 정하기'],['팀원 의견 두 개 나란히 적기','예산과 일정 중 우선 하나 정하기','엮인 메일 스레드 한 줄 요약하기'],['결정안을 관련자 셋에게 공유하기','꼬인 일정 하나 처음부터 다시 놓기','얽힌 문제의 시작점 하나 적기']],
    porosity:[['정해진 칸에 이름 쓰기','확인 버튼 누르기','파일 저장하기'],['빈칸 하나 채우기','모르는 단어 하나 찾기','질문 하나 메모하기'],['빠진 자료 목록 적기','확인 안 된 항목 표시하기','물어볼 사람 정하기'],['비어 있는 부분 하나 질문하기','아직 모르는 것 세 가지 적기','답 없는 메일에 다시 묻기'],['무엇을 모르는지부터 적기','빈 곳 많은 초안 그대로 저장하기','출발점 없는 일의 첫 질문 쓰기']],
    texture:[['새 문서 열기','메일 보내기 버튼 누르기','파일 이름 바꾸기'],['문장 하나 다듬기','사진 하나 자르기','폴더 하나 정리하기'],['초안 한 문단 손보기','시안 색 하나 바꾸기','코드 한 줄 고치기'],['피드백 반영해 문단 하나 고치기','거친 스케치 선 하나 정리하기','버그 하나 재현해 보기'],['엉킨 문장 하나 처음부터 다시 쓰기','자전거 체인 닦기','오래된 함수 하나 읽기']]
  };
  const PRIM_TASKS={capsule:['물 한 잔 마시기','약 챙겨 먹기','알림 하나 끄기'],arch:['문 앞까지 나가 보기','책상에 앉기까지 가기','잠깐 들렀다 오기'],coil:['매일 스트레칭 10분','단어 열 개 외우기','하루 한 쪽 읽기'],knot:['얽힌 일정 하나 풀기','꼬인 대화 다시 정리하기','겹친 약속 하나 조정하기'],link:['두 사람 연결해 주기','파일 두 개 합치기','앞일과 이어서 하기'],peanut:['두 단계로 나눠 하기','장보고 요리하기','쓰고 한 번 고치기'],cluster:['자잘한 심부름 몰아서 하기','메일 여러 통 정리하기','짐 몇 가지 챙기기'],ribbed:['한 장씩 차근차근 정리하기','긴 문서 단락별로 읽기','반복 작업 끝까지 하기'],gem:['결정 하나 내리기','최종본 확정하기','제출 버튼 누르기'],stack:['서류 차곡차곡 쌓기','순서대로 처리하기','층층이 정리하기'],twistbar:['꼬여 버린 계획 바로잡기','부담스러운 통화 하기','버티며 마무리하기'],sparkle:['좋은 소식 전하기','작은 보상 주기','반짝 떠오른 아이디어 적기'],burst:['사방에서 오는 요청 처리하기','급한 민원 응대하기','예민한 피드백 받기'],flower:['친구에게 안부 묻기','선물 고르기','화분 돌보기'],frame:['계획의 뼈대 세우기','목차 먼저 잡기','틀만 만들어 두기'],honeycomb:['여러 칸 나눠 계획하기','팀 역할 나누기','주간 칸 채우기'],blob:['아이디어 하나 적어 두기','오늘 할 일 하나 고르기','생각 하나 말로 해 보기'],pebble:['서랍 속 물건 하나 제자리 두기','오래된 메모 하나 버리기','묵은 사진 한 장 정리하기'],box:['택배 상자 하나 접기','서류 하나 파일에 넣기','체크리스트 한 칸 채우기'],pillar:['하루 일정 첫 칸 고정하기','계획표의 중심 할일 하나 정하기','꾸준히 할 습관 하나 정하기'],cone:['가장 중요한 일 하나 표시하기','결론 문장 먼저 쓰기','목표 하나에 집중해 첫 줄 쓰기'],ring:['물 한 잔 마시기','아침 스트레칭 하기','일기 한 줄 쓰기'],crystal:['최종 결정 하나 기록하기','제출 버튼 누르기','약속 시간 확정해 보내기'],star:['떠오른 아이디어 중 하나 고르기','여러 연락 중 하나 먼저 답하기','열린 탭 하나만 남기기']};

  /* Research-informed colour / pattern / surface starting point (see RESEARCH: colour, pattern, touch). */
  function suggestLook(quiet){
    const m=state.mood,a=state.appearance,arousal=Math.max(m.tension,m.urgency),why=[];
    a.palette='jev';a.color='';a.color2='';why.push('할 일·마음·형태를 함께 보고 고른 판별 색');
    if(m.tension>=.6&&m.pull<.4){a.material=m.tension>=.75?'thorn':'obsidian';why.push(m.tension>=.75?'거칠고 손대기 어려운 가시':'단단하고 굳은 흑요석');}
    else if(m.weight>=.7&&m.pull<.3){a.material='moss';why.push('오래 놓인 무게를 담은 이끼');}
    else if(m.pull>=.65&&m.tension<.4){a.material=m.weight<.35?'fur':'velvet';why.push('다가가고 싶은 부드러운 촉감');}
    else if(m.urgency>=.75){a.material='jelly';a.core='glow';why.push('급할수록 빠르게 깜빡이는 속의 불씨');}
    else if(m.pull>=.5){a.material='pearl';why.push('끌림을 주는 광택');}
    else{a.material='ceramic';why.push('담담한 무광');}
    a.pattern='gradient';if(m.tension>=.65){a.contrast=.95;why.push('긴장을 드러내는 또렷한 두 색');}
    else if(m.pull>=.55&&m.tension<.45){a.contrast=.6;why.push('편안하게 은은히 섞이는 색');}
    else a.contrast=.8;
    state.preset=null;if(quiet)return why;syncAppearance();invalidate();persist();
    toast('연구 경향으로 제안했어요: '+why.join(', ')+'.',5600);
  }
  /* ---------- Task library ---------- */
  const LIB_DIMS=[...MOOD.map(d=>({key:d.key,name:d.name,group:'mood',levels:d.anchors})),...DEFINITIONS.map(d=>({key:d.key,name:d.name,group:'shape',levels:[d.low,'조금','중간','꽤',d.high]}))];
  let libMode='now',libDim='weight',libLevel=2,llmBusy=false;
  const dimValue=d=>d.group==='mood'?state.mood[d.key]:state.axes[d.key];
  function taskButton(text,apply){const b=document.createElement('button');b.type='button';b.className='lib-task';b.textContent=text;b.addEventListener('click',()=>{state.task=text;if(apply)apply();state.preset=null;syncUI();invalidate();persist();toast('‘'+text+'’로 바꿨어요.');});return b;}
  function renderLibrary(){
    document.querySelectorAll('.lib-tab').forEach(t=>t.setAttribute('aria-selected',String(t.dataset.mode===libMode)));
    const box=$('lib-body');box.replaceChildren();
    if(libMode==='now'){
      const ranked=LIB_DIMS.map(d=>({d,v:dimValue(d),dev:Math.abs(dimValue(d)-(d.group==='mood'?.5:BASE[d.key]))})).sort((x,y)=>y.dev-x.dev).slice(0,3);
      const groups=[...ranked.map(({d,v})=>({title:d.name+' · '+d.levels[anchorIndex(v)],tasks:TASK_LIBRARY[d.key][anchorIndex(v)]})),{title:'바탕 형태 · '+PRIMS.find(p=>p.id===state.geo.prim).label,tasks:(PRIM_TASKS[state.geo.prim]||[])}];
      const note=document.createElement('p');note.className='lib-note';note.textContent='지금 값에서 가장 두드러진 기준 세 가지와 바탕 형태에 맞는 행동이에요. 누르면 과업 이름으로 들어가요.';box.appendChild(note);
      for(const g of groups){const sec=document.createElement('div');sec.className='lib-group';const h=document.createElement('h3');h.textContent=g.title;sec.appendChild(h);const row=document.createElement('div');row.className='lib-tasks';g.tasks.forEach(t=>row.appendChild(taskButton(t)));sec.appendChild(row);box.appendChild(sec);}
    }else{
      const dims=document.createElement('div');dims.className='lib-chips';
      for(const d of LIB_DIMS){const c=document.createElement('button');c.type='button';c.className='lib-chip'+(d.group==='shape'?' shape':'');c.textContent=d.name;c.setAttribute('aria-pressed',String(d.key===libDim));c.addEventListener('click',()=>{libDim=d.key;renderLibrary();});dims.appendChild(c);}
      box.appendChild(dims);
      const d=LIB_DIMS.find(x=>x.key===libDim),levels=document.createElement('div');levels.className='lib-levels';
      d.levels.forEach((name,i)=>{const col=document.createElement('div');col.className='lib-level'+(i===anchorIndex(dimValue(d))?' current':'');const h=document.createElement('h3');h.textContent=name;col.appendChild(h);TASK_LIBRARY[d.key][i].forEach(t=>col.appendChild(taskButton(t,()=>{const v=(i+.5)/5;if(d.group==='mood')state.mood[d.key]=v;else state.axes[d.key]=v;})));levels.appendChild(col);});
      box.appendChild(levels);
      const note=document.createElement('p');note.className='lib-note';note.textContent='누르면 과업 이름과 함께 '+d.name+' 값도 그 단계로 옮겨요. 지금 값의 단계는 테두리로 표시돼요.';box.appendChild(note);
    }
  }
  async function generateTasks(){
    if(llmBusy)return;const out=$('llm-results'),status=$('llm-status');
    if(location.protocol==='file:'){status.textContent='LLM 생성은 배포된 사이트에서만 동작해요. 위의 라이브러리는 여기서도 쓸 수 있어요.';return;}
    llmBusy=true;$('llm-generate').disabled=true;status.textContent='지금 값에 맞는 행동을 만드는 중…';out.replaceChildren();
    try{
      const res=await fetch('/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mood:state.mood,axes:state.axes,geo:state.geo,appearance:{material:state.appearance.material,pattern:state.appearance.pattern,core:state.appearance.core},area:$('llm-area').value.slice(0,40),count:6})});
      const data=await res.json().catch(()=>({}));
      if(!res.ok||!Array.isArray(data.tasks))throw new Error(data.error||('응답 오류 '+res.status));
      for(const t of data.tasks){const li=document.createElement('li');li.appendChild(taskButton(t.task));if(t.why){const w=document.createElement('span');w.className='llm-why';w.textContent=t.why;li.appendChild(w);}out.appendChild(li);}
      status.textContent=data.tasks.length+'개를 만들었어요'+(/free/.test(data.model||'')?' (무료 모델)':'')+'. 누르면 과업 이름으로 들어가요.';
    }catch(error){status.textContent='만들지 못했어요: '+error.message;}
    finally{llmBusy=false;$('llm-generate').disabled=false;}
  }
  function createLibrary(){
    document.querySelectorAll('.lib-tab').forEach(t=>t.addEventListener('click',()=>{libMode=t.dataset.mode;renderLibrary();}));
    $('llm-generate').addEventListener('click',generateTasks);
    $('llm-area').addEventListener('keydown',e=>{if(e.key==='Enter')generateTasks();});
    $('suggest-look').addEventListener('click',suggestLook);
    $('pattern-contrast').addEventListener('input',e=>{state.appearance.contrast=Number(e.target.value)/100;syncAppearance();invalidate();persist();});
    $('see-through').addEventListener('input',e=>{state.appearance.see=Number(e.target.value)/100;syncAppearance();invalidate();persist();});
    $('rough').addEventListener('input',e=>{state.appearance.rough=Number(e.target.value)/100;syncAppearance();invalidate();persist();});
    $('edge-blur').addEventListener('input',e=>{state.appearance.blur=Number(e.target.value)/100;syncAppearance();invalidate();persist();});
  }

  /* ---------- Auto shape from the task sentence (LLM, with a keyword fallback) ---------- */
  const AUTO={on:true,last:'',timer:null,undo:null,seq:0};
  const has=(t,words)=>words.some(w=>t.includes(w));
  function heuristicForm(t){
    const m={weight:.35,pull:.5,tension:.2,urgency:.3,cohesion:.5};let prim='blob';
    if(has(t,['오늘','지금','당장','마감','급하']))m.urgency=.9;else if(has(t,['내일']))m.urgency=.75;else if(has(t,['이번 주','주말']))m.urgency=.55;else if(has(t,['언젠가','나중에','배우고 싶']))m.urgency=.08;
    if(has(t,['사과','거절','면접','발표','상사','교수','결과','성적','어려운','무서','항의','이의','독촉']))m.tension=.75;else if(has(t,['전화','처음','연락','답장','피드백','병원']))m.tension=.5;
    if(has(t,['여행','친구','좋아하는','설레','산책','음악','그림','그리기','놀','맛있','선물','취미']))m.pull=.85;else if(has(t,['서류','세금','고지서','청소','빨래','설거지','정산','영수증','연체','미룬','밀린']))m.pull=.22;
    if(has(t,['세금','보고서','논문','과제','이사','계약','병원','사과','서류']))m.weight=.72;else if(has(t,['물 ','물한','창문','알람','이모지','스트레칭','한 잔']))m.weight=.1;
    if(/(보내기|누르기|쓰기|읽기|열기|마시기|끄기|넣기|하기|고르기|정하기|적기)$/.test(t))m.cohesion=.78;if(has(t,['생각','고민','구상','아이디어','막연','어떻게']))m.cohesion=.22;
    if(has(t,['매일','루틴','습관','마시기','스트레칭','일기']))prim='ring';else if(has(t,['결정','제출','확정','선택','고르기']))prim='crystal';else if(has(t,['정리','상자','청소','비우기','넣기']))prim='box';else if(has(t,['미룬','묵은','오래','밀린','연체']))prim='pebble';else if(has(t,['여러','동시에','여기저기']))prim='star';else if(has(t,['꾸준','계획','중심']))prim='pillar';else if(has(t,['집중','하나만','결론']))prim='cone';
    if(prim==='blob')prim=rankPrims(m)[0];
    /* vagueness → edge blur (Reber et al. 1998: clear = fluent; blur reads as not-yet-grasped) */
    let blur=0;if(has(t,['막연','뭔가','어떻게','방향','구상','아이디어','언젠가','알아보','찾아보','고민','생각해','탐색','조사','계획 세우','뭘 ','무엇을']))blur=.6;else if(has(t,['생각','계획','정리해 보','살펴보']))blur=.35;if(m.cohesion>=.78)blur=Math.min(blur,.15);
    m.time=has(t,['보고서','논문','이사','대청소','발표 준비','포트폴리오','기획서','시험 공부'])?.8:has(t,['과제','정리','장보기','청소','회의','미팅','운동','공부','빨래'])?.5:has(t,['전화','문자','답장','예약','보내기','누르기','끄기','열기','마시기','버리기','물 주기','한 줄','하나'])?.08:.3;
    return {mood:m,prim,blur};
  }
  /* A task is its type's base shape, bent only by what was asked about it. So the geometry values are split three ways:
       the type owns   the primitive, kept plain and smooth: no rotational symmetry, flip or twist, the primitive's own two values
                       in the middle, and the five form axes at rest (smooth, regular, not tangled, no holes, no grain)
       the task moves  stretch (부담감), taper (기대), facet (듀 임박) inside their ranges, and its size (걸릴 것 같음)
       free            colour, material and what is inside (they are not geometry)
     A suggestion, a preset or a record made before this rule may bring other values in; they are put back before anything is drawn
     or saved. Not in the fixed test view, and not in the gradient look (it reads the form axes in its own way). */
  const LOCK_AXES={angularity:.18,regularity:.9,entanglement:0,porosity:0,texture:.05};
  function lockPrim(){if(IS_QA||flatLook())return;const g=state.geo,p=axisPrim(SAVE_KIND);g.prim=p;g.fold=0;g.flip=false;g.twist=0;g.pa=.5;g.pb=.5;g.count=Math.round(clamp(g.count??1,1,6));g.arrange=Math.round(clamp(g.arrange??0,0,6));
    g.stretch=clamp(g.stretch??.5,.3,.6);g.taper=.5;g.facet=0;g.bulge=clamp(g.bulge??.5,.06,.94);g.lean=clamp(g.lean??0,0,.8);g.dent=0;g.bump=clamp(g.bump??0,0,.75);Object.assign(state.axes,LOCK_AXES);}
  const snapshot=()=>{lockPrim();return JSON.parse(JSON.stringify({mood:state.mood,axes:state.axes,geo:state.geo,appearance:state.appearance}));};
  function setAutoStatus(text,undo){const el=$('auto-shape-status');el.replaceChildren(document.createTextNode(text));if(undo&&AUTO.undo){const b=document.createElement('button');b.type='button';b.className='text-button autoshape-undo';b.textContent='되돌리기';b.addEventListener('click',()=>{Object.assign(state,AUTO.undo);AUTO.undo=null;state.preset=null;syncUI();invalidate();persist();setAutoStatus('이전 값으로 되돌렸어요.');});el.append(' ',b);}}
  function formFromLLM(f){const s=f.assess||{};return {kind:KINDS[s.kind]?s.kind:null,mood:{...state.mood,...f.mood,time:typeof s.time==='number'?s.time:heuristicForm(state.task.trim()).mood.time},axes:{...state.axes,...f.axes},geo:{...BASE_GEO,...f.geo},appearance:{...state.appearance,palette:'jev',color:'',color2:'',material:f.look.material,core:f.look.core,pattern:f.look.pattern,blur:typeof f.look.blur==='number'?f.look.blur:0}};}
  function applyBase(text,base,note){
    AUTO.undo=snapshot();AUTO.base={task:text,form:JSON.parse(JSON.stringify(base))};
    const p=personalise(base,text),f=p.form;
    {/* type: the model's guess (keywords without it), unless the person's own close records agree on another */
      let k=KINDS[base.kind]?base.kind:guessKind(text);const sc={};let W=0;for(const x of p.neighbours){if(x.s<.4)continue;const w=x.s*x.s*(x.r.touched&&x.r.touched.kind===false?.4:1);sc[kindOf(x.r)]=(sc[kindOf(x.r)]||0)+w;W+=w;}
      const top=Object.entries(sc).sort((a,b)=>b[1]-a[1])[0];if(top&&top[1]/W>=.5&&kindList().some(x=>x.id===top[0]))k=top[0];SAVE_KIND=k;KIND_SET=true;TOUCH={};OWN={};GUESSED=true;}
    state.mood=cleanMood(f.mood);state.axes=cleanAxes(f.axes);state.geo=cleanGeo(f.geo);state.geo.icon=Math.max(state.geo.icon||0,APP_ICON);if(state.geo.prim==='ring')state.geo.fold=0;
    try{state.appearance=cleanAppearance(f.appearance);}catch{state.appearance=cleanAppearance({...state.appearance,...f.appearance,palette:state.appearance.palette});}
    {const nb=p.neighbours.find(x=>x.s>=.55&&x.r.final&&x.r.final.appearance&&Array.isArray(x.r.final.appearance.gradDots));
      if(nb){try{const d=cleanAppearance({...state.appearance,gradDots:nb.r.final.appearance.gradDots}).gradDots;if(d){state.appearance.gradDots=d;p.notes.push(T('그라데이션 점은 비슷한 내 기록의 배치에서 시작','gradient dots start from your record of a similar task'));}}catch{}}}
    /* the type's base shape (the person's pick) and the bends of the four values stand above the suggested form */
    applyAxisShape('all');
    GE.sel=null;state.preset=null;syncUI();invalidate();persist();setStep(2);
    const parts=[(note||'할일에 맞춰 전체를 제안했어요').replace(/[.。]?$/,'.')];if(p.notes.length)parts.push(p.notes.join(' · ')+'.');
    setAutoStatus('✦ '+parts.join(' ')+' 이제 살짝 다듬어 보세요.',true);
  }
  function applyForm(f){applyBase(state.task.trim(),formFromLLM(f),f.reason||'');}
  async function autoShape(force){
    const text=state.task.trim();if(text.length<2)return;
    if(!force&&text===AUTO.last)return;AUTO.last=text;const seq=++AUTO.seq;
    $('auto-shape').disabled=true;setAutoStatus('‘'+text+'’의 전체 제안을 만드는 중…');
    let form=null,note='',read=null;
    if(location.protocol!=='file:'){
      /* two readers at once: the shape model proposes the whole form, Jev reads the task itself (type + the felt values). While the
         shape model is the free stand-in (or does not answer), the five values the person sees come from Jev's read. */
      const ask=(url,body)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(async res=>{const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||res.status);return data;});
      const [sh,as]=await Promise.allSettled([ask('/api/shape',{task:text,examples:examplesFor(text),kinds:kindList().map(x=>({id:x.id,name:x.name}))}),ask('/api/classify',{assess:true,task:{text:text.slice(0,80)},kinds:kindList().map(x=>({id:x.id,name:x.name}))})]);
      if(sh.status==='fulfilled'){form=sh.value;note=(form.reason||'').replace(/[.。]?$/,'.')+(/free/.test(form.model||'')?' (무료 모델)':'');}
      else note='LLM을 쓰지 못해 키워드로 추정했어요 ('+sh.reason.message+').';
      if(as.status==='fulfilled'&&as.value&&as.value.assess&&(!form||/free/.test(form.model||'')))read=as.value.assess;
    }else note='배포된 사이트가 아니라서 키워드로 추정했어요.';
    if(seq!==AUTO.seq)return;
    const base=form?formFromLLM(form):baseFor(text);
    if(read){for(const k of ['weight','pull','tension','urgency','cohesion','time'])if(typeof read[k]==='number')base.mood[k]=read[k];if(KINDS[read.kind])base.kind=read.kind;
      note=(form?note+' ':'')+T('다섯 항목은 Jev가 할 일을 읽고 추측했어요.','Jev read the task and guessed the five values.');}
    applyBase(text,base,note);
    $('auto-shape').disabled=false;
  }
  function createAutoShape(){
    $('auto-shape').addEventListener('click',()=>autoShape(true));
    $('auto-shape-toggle').addEventListener('change',e=>{AUTO.on=e.target.checked;});
    $('task-name').addEventListener('input',()=>{if(!AUTO.on)return;clearTimeout(AUTO.timer);AUTO.timer=setTimeout(()=>autoShape(false),1400);});
    $('task-name').addEventListener('keydown',e=>{if(e.key==='Enter'){clearTimeout(AUTO.timer);autoShape(true);}});
  }

  /* ---------- Taste learning: saved records steer the next suggestions ----------
     Each record keeps the task sentence, the suggestion it started from (base) and what the person finally kept (final).
     A new task finds its nearest records by sentence similarity (local n-gram + concept embedding, no network) and then:
     numbers  → base + near-weighted "how they corrected similar tasks" (final−base) + pull toward very close finals + a weak global habit
     choices  → weighted vote of near records when they are clearly close; style choices (material/pattern/palette) also follow a strong overall habit
     colours  → OKLab average of near records' colours. The same neighbours go to the LLM as few-shot examples. */
  const REC_KEY='task-matter:records:v1',REC_MAX=200;
  /* Task type (the planner's axes). Each record carries one, so the app and the device put the shape in that type's place.
     Hesse 2026-12-10 13:18: the axes are FIXED at three (프로젝트, 주간, 집안일; names can change). Similar work is grouped INSIDE an
     axis: double-click (or double-tap) an axis chip to open it and add, rename or drop its groups. One list kept by matter-core
     (TMTypes in build/parts/task-blob.js) and the account. A record keeps its axis in kind and its group in sub. KINDS = axis id → name. */
  const KINDS={};
  const kindList=()=>window.TMTypes?TMTypes.list():[{id:'project',name:'프로젝트',subs:[]},{id:'weekly',name:'주간',subs:[]},{id:'chores',name:'집안일',subs:[]}];
  const kname=k=>KINDS[k]||k;
  function refreshKinds(){for(const k of Object.keys(KINDS))delete KINDS[k];for(const x of kindList())KINDS[x.id]=x.name;}
  refreshKinds();
  const subsOf=k=>window.TMTypes?TMTypes.subs(k):[];
  const subName=id=>{const x=id&&window.TMTypes?TMTypes.sub(id):null;return x?x.name:'';};

  /* ---------- A base shape per task type, picked by the person (Hesse 2026-12-09) ----------
     "사람마다 그 축에 맞는 기본도형을 고르게 만들고 그걸 상위 정보로 두고 제브판정/변형기록": each person picks one base shape for
     each type of task; that pick is the top fact about a blob. The four asked values then bend that shape, each in one way, with
     strengths that leave the base shape readable at 50px (sheet: project files, one-system/lab-primitives). The record keeps the
     pick and the bend next to Jev's reading. Kept in this browser (AX_KEY), like the lab's records. */
  const AX_KEY='task-matter:axis-shapes:v1';
  const AX_SHAPES=[['blob','구','Sphere'],['box','상자','Box'],['pillar','원기둥','Cylinder'],['disc','원판','Disc'],['ring','고리','Ring'],['capsule','알약','Capsule']];
  const AX_DEFAULT={project:'box',weekly:'ring',chores:'blob',classes:'capsule'};
  let AX_PICK=(()=>{try{const v=JSON.parse(localStorage.getItem(AX_KEY)||'null');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}})();
  const axisPicked=k=>AX_SHAPES.some(s=>s[0]===AX_PICK[k]);
  const axisPrim=k=>axisPicked(k)?AX_PICK[k]:AX_DEFAULT[k]||(window.TMBlob?TMBlob.basePrim(k):null)||'blob';
  /* 2026-12-10 mapping (all soft, no cut faces): 부담감 → squashed · 기대 → puffed up (looked forward to) or pinched at the waist (disliked)
     · 듀 임박 → leans forward · 걸릴 것 같음 → size · 긴장 → soft bumps. Same numbers as TMBlob.deformOf. */
  /* The shape layer (state.geo count/arrange/fuse/stretch/bulge/lean/bump + appearance.size) is its own set of values. It is filled
     from the feelings (state.mood) through the person's table (TMBlob.map); a factor the person moved by hand (OWN) stays as set. */
  const sfGet=id=>id==='size'?(state.appearance.size??1):state.geo[id];
  const sfSet=(id,v)=>{if(id==='size')state.appearance.size=v;else state.geo[id]=v;};
  function shapeLayer(){const v={};if(window.TMBlob&&TMBlob.FACT)for(const f of TMBlob.FACT){const x=sfGet(f.id);if(Number.isFinite(x))v[f.id]=x;}if(Number.isFinite(state.geo.arrange))v.arrange=state.geo.arrange;return {own:Object.keys(OWN).filter(k=>OWN[k]&&k in v),v};}
  function deformOf(m,S){return window.TMBlob&&TMBlob.shapeOf?TMBlob.shapeOf(m,axisPrim(SAVE_KIND),S===undefined?shapeLayer():S):{stretch:.5,taper:.5,facet:0,bulge:.5,lean:0,bump:0,count:1,arrange:0,fuse:.5,size:1};}
  /* which: 'all' = take the type's unit afresh; anything else = fill the shape layer again from the feelings through the table */
  function applyAxisShape(which){const S=shapeLayer(),g=state.geo;
    if(which==='all'){state.geo={...BASE_GEO,prim:axisPrim(SAVE_KIND),icon:g.icon};state.axes=cleanAxes({...state.axes,angularity:.18,regularity:.9,entanglement:0,porosity:0,texture:.05});}
    const d=deformOf(state.mood,S),G=state.geo;G.taper=.5;G.facet=0;G.stretch=d.stretch;G.bulge=d.bulge;G.lean=d.lean;G.bump=d.bump;G.count=d.count;G.arrange=d.arrange;G.fuse=d.fuse;state.appearance.size=d.size;paintShapeLayer();}
  /* a record is its type and its values: wherever it is drawn (stage, card, device) the type's unit is bent by the same rule */
  const ruled=()=>!IS_QA&&!flatLook();
  function axisRecord(){const base=axisPrim(SAVE_KIND);return {kind:SAVE_KIND,base,picked:axisPicked(SAVE_KIND),kept:state.geo.prim===base,deform:deformOf(state.mood)};}
  /* ---------- the shape layer's own controls, and the table from feelings to shape factors ---------- */
  const SF_ARR=[[0,'뭉침','Cluster'],[1,'줄','Row'],[2,'쌓임','Stack'],[3,'둥글게','Circle'],[4,'큰 것과 작은 것','One big, rest small'],[5,'사슬','Chain'],[6,'줄어드는 탑','Shrinking stack']];
  const sfPos=(f,v)=>f.int?Math.round(v-f.min):Math.round((v-f.min)/(f.max-f.min)*100),sfVal=(f,t)=>f.int?f.min+t:Math.round((f.min+(f.max-f.min)*t/100)*1e3)/1e3,sfPct=(f,t)=>(f.int?t/(f.max-f.min)*100:t)+'%';
  let mapCardTimer=null;
  function createShapeLayer(){const rows=$('sf-rows');if(!rows||!window.TMBlob||!TMBlob.FACT)return;const FA=TMBlob.FACT,FE=TMBlob.FEEL;
    rows.innerHTML=FA.map(f=>`<div class="sf-row" data-f="${f.id}"><div class="sf-top"><label for="sf-${f.id}"></label><button type="button" class="sf-src" data-f="${f.id}"></button><output for="sf-${f.id}"></output></div><input class="axis-range" id="sf-${f.id}" type="range" min="0" max="${f.int?f.max-f.min:100}" step="1"><div class="axis-ends"><span></span><span></span></div></div>`).join('');
    $('sf-arr').innerHTML=`<div class="sf-top"><span class="sf-name"></span><button type="button" class="sf-src" data-f="arrange"></button></div><div class="sf-chips" role="radiogroup">`+SF_ARR.map(a=>`<button type="button" role="radio" data-a="${a[0]}"></button>`).join('')+`</div>`;
    rows.addEventListener('input',e=>{const f=FA.find(x=>'sf-'+x.id===e.target.id);if(!f)return;sfSet(f.id,sfVal(f,Number(e.target.value)));OWN[f.id]=true;paintShapeLayer();changed();});
    $('shape-layer').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
      if(b.classList.contains('sf-src')){if(!OWN[b.dataset.f])return;delete OWN[b.dataset.f];applyAxisShape('re');syncGeo();changed();}
      else if(b.dataset.a!=null){state.geo.arrange=Number(b.dataset.a);OWN.arrange=true;paintShapeLayer();changed();}});
    $('map-rows').innerHTML=FA.map(f=>`<div class="map-row" data-f="${f.id}"><div class="map-head"><b></b><span aria-hidden="true">←</span><select id="map-from-${f.id}">${FE.map(x=>`<option value="${x.id}"></option>`).join('')}<option value="none"></option></select></div>`+
      [0,1].map(e=>`<label class="map-end"><span></span><input class="axis-range" type="range" data-e="${e}" min="0" max="${f.int?f.max-f.min:100}" step="1"><output></output></label>`).join('')+`</div>`).join('');
    const onMap=e=>{const row=e.target.closest('.map-row'),f=row&&FA.find(x=>x.id===row.dataset.f);if(!f)return;const m=TMBlob.map();
      if(e.target.tagName==='SELECT')m[f.id].from=e.target.value==='none'?null:e.target.value;else if(e.target.dataset.e!=null)m[f.id].out[Number(e.target.dataset.e)]=sfVal(f,Number(e.target.value));else return;
      TMBlob.setMap(m);changed();};
    $('map-rows').addEventListener('input',onMap);$('map-rows').addEventListener('change',e=>{if(e.target.tagName==='SELECT')onMap(e);});
    $('map-reset').addEventListener('click',()=>{TMBlob.setMap(null);changed();});
    /* the table changed (here, in another tab, or from the account): the shape layer is filled again and the cards follow */
    document.addEventListener('tm-map',()=>{if(ruled()){applyAxisShape('re');syncGeo();invalidate();}else paintShapeLayer();clearTimeout(mapCardTimer);mapCardTimer=setTimeout(backfillChips,1500);});
    if(window.TMLang)TMLang.on(()=>paintShapeLayer());
    paintShapeLayer();}
  function paintShapeLayer(){const rows=$('sf-rows');if(!rows||!rows.firstChild||!window.TMBlob||!TMBlob.FACT)return;const map=TMBlob.map(),FE=TMBlob.FEEL,fn=id=>{const F=FE.find(x=>x.id===id);return F?T(F.ko,F.en):'';};
    const src=(b,own,from)=>{b.dataset.own=own?'1':'0';b.textContent=own?T('직접 정함 · 되돌리기 ↺','Set by hand · undo ↺'):from;b.title=own?T('누르면 다시 느낌을 따라가요','Press to follow the feelings again'):'';};
    for(const f of TMBlob.FACT){const row=rows.querySelector(`[data-f="${f.id}"]`),v=sfGet(f.id)??f.nu,inp=$('sf-'+f.id),t=sfPos(f,Math.max(f.min,Math.min(f.max,v))),r=map[f.id];
      row.querySelector('label').textContent=T(f.ko,f.en);inp.value=t;inp.style.setProperty('--value',sfPct(f,t));row.querySelector('output').textContent=f.int?String(Math.round(v)):String(t);
      const ends=row.querySelectorAll('.axis-ends span');ends[0].textContent=T(f.lo,f.elo);ends[1].textContent=T(f.hi,f.ehi);
      src(row.querySelector('.sf-src'),!!OWN[f.id],r.from?'← '+fn(r.from):T('느낌과 안 이어짐','not tied to a feeling'));
      const mr=$('map-rows').querySelector(`[data-f="${f.id}"]`);mr.querySelector('b').textContent=T(f.ko,f.en);const sel=mr.querySelector('select');
      sel.querySelectorAll('option').forEach(o=>{o.textContent=o.value==='none'?T('안 움직임','nothing'):fn(o.value);});sel.value=r.from||'none';sel.setAttribute('aria-label',T(f.ko+'를 움직이는 느낌','Feeling that drives '+f.en));
      mr.querySelectorAll('.map-end').forEach((L,e)=>{L.hidden=!r.from;const i=L.querySelector('input'),tt=sfPos(f,r.out[e]);L.querySelector('span').textContent=r.from?fn(r.from)+(e?T(' 높을 때',' high'):T(' 낮을 때',' low')):'';i.value=tt;i.style.setProperty('--value',sfPct(f,tt));L.querySelector('output').textContent=f.int?String(Math.round(r.out[e])):String(tt);});}
    const u=AX_SHAPES.find(x=>x[0]===state.geo.prim);$('sf-unit').textContent=T('단위 도형 · '+(u?u[1]:state.geo.prim)+' ('+kname(SAVE_KIND)+' 유형의 도형, 위 유형에서 바꿔요)','Unit: '+(u?u[2]:state.geo.prim)+' (the '+kname(SAVE_KIND)+' type\'s shape; change it under Type above)');
    const arr=$('sf-arr');arr.querySelector('.sf-name').textContent=T('조합 방식','Arrangement');src(arr.querySelector('.sf-src'),!!OWN.arrange,'← '+T('단위 도형','the unit'));
    arr.querySelectorAll('[data-a]').forEach(b=>{const a=SF_ARR[Number(b.dataset.a)];b.textContent=T(a[1],a[2]);b.setAttribute('aria-checked',String(Number(b.dataset.a)===(state.geo.arrange|0)));});
    const by={};for(const f of TMBlob.FACT){const r=map[f.id];if(r.from)(by[r.from]=by[r.from]||[]).push(T(f.ko,f.en));}
    $('map-sum').textContent=FE.filter(x=>by[x.id]).map(x=>T(x.ko,x.en)+' → '+by[x.id].join(', ')).join(' · ');}

  const AX_THUMB={};
  function paintAxisShapes(){const box=$('axis-shapes');if(!box)return;const cur=axisPrim(SAVE_KIND);box.dataset.guess=axisPicked(SAVE_KIND)?'0':'1';
    $('axis-shape-of').textContent=T(kname(SAVE_KIND)+'의 기본 도형',kname(SAVE_KIND)+': base shape');
    for(const b of box.querySelectorAll('button')){b.setAttribute('aria-checked',String(b.dataset.prim===cur));const s=AX_SHAPES.find(x=>x[0]===b.dataset.prim);b.querySelector('span').textContent=T(s[1],s[2]);if(AX_THUMB[b.dataset.prim]&&!b.querySelector('img').src)b.querySelector('img').src=AX_THUMB[b.dataset.prim];}
    document.querySelectorAll('#assess-kinds button,#save-kinds button').forEach(b=>{const im=b.querySelector('img'),u=AX_THUMB[axisPrim(b.dataset.kind)];if(im&&u&&im.getAttribute('src')!==u)im.src=u;});}
  function createAxisShapes(){const box=$('axis-shapes');if(!box)return;
    for(const[p]of AX_SHAPES){const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.dataset.prim=p;b.innerHTML='<img alt=""><span></span>';
      b.addEventListener('click',()=>{AX_PICK={...AX_PICK,[SAVE_KIND]:p};try{localStorage.setItem(AX_KEY,JSON.stringify(AX_PICK));}catch{}window.TMBlob&&TMBlob.setPicks&&TMBlob.setPicks(AX_PICK);pushPicks();applyAxisShape('all');syncUI();changed();setTimeout(backfillChips,300);});box.appendChild(b);}
    paintAxisShapes();
    /* the little pictures are the lab renderer's own, drawn once when the page is idle (not in the fixed test view) */
    if(IS_QA||typeof MatterRenderer!=='function')return;
    const draw=()=>{try{const L=new MatterRenderer(document.createElement('canvas'),{});L.setMotion(false);L.setTime(0);L.quality=40;L.setSize(132,132,1);const ax={...state.axes,...BASE_MOOD,angularity:.18,regularity:.9,entanglement:0,porosity:0,texture:.05,fold:0,flip:0,twist:0,bend:0,taper:.5,stretch:.5,facet:0,pa:.5,pb:.5,icon:.4};
        L.setAppearance({material:'ceramic',pattern:'gradient',palette:'own',color:'#8f7cf8',color2:'#f3a6d8',background:'dark',core:'none',shadow:false,blur:0,contrast:1});L.setRotation(-.5,.3,0);
        const P=window.TMBlob?TMBlob.PRIMS:[];for(const[p]of AX_SHAPES){const i=P.indexOf(p);if(i<0)continue;L.setAxes({...ax,prim:i});L.render();const c=document.createElement('canvas');c.width=c.height=88;c.getContext('2d').drawImage(L.canvas,22,22,88,88,0,0,88,88);AX_THUMB[p]=c.toDataURL('image/png');}
        L.destroy();paintAxisShapes();}catch(e){console.warn('axis shape pictures',e);}};
    if(window.requestIdleCallback)requestIdleCallback(draw,{timeout:1500});else setTimeout(draw,600);}
  const KIND_RX=[['chores',/빨래|청소|설거지|장보기|분리수거|쓰레기|세탁|요리|화분|이불|욕실|냉장고|필터|집\s*정리/],['weekly',/주간|회고|이메일|메일|답장|정산|미팅|회의|보고|일정|계획|가계부|예약|연락/]];
  /* a group whose name is in the task's text files the task there (and so on that group's axis) */
  const guessSub=t=>{const low=String(t||'').toLowerCase();for(const x of kindList())for(const g of x.subs||[])if(g.name&&g.name.length>=2&&low.includes(g.name.toLowerCase()))return g;return null;};
  const guessKind=t=>{const on=kindList(),low=String(t||'').toLowerCase(),g=guessSub(t);if(g)return g.axis;
    for(const x of on)if(x.name&&x.name.length>=2&&low.includes(x.name.toLowerCase()))return x.id;
    for(const[k,rx]of KIND_RX)if(rx.test(t))return k;return 'project';};
  /* a record's axis and group. Records from before 2026-12-10 13:18 may carry an old type (수업, a type the person made) as kind:
     that type is now a group inside an axis (TMTypes moved it), so TMTypes.place finds both. */
  const placeOfRec=r=>{if(!r)return {axis:'project',sub:null};if(KINDS[r.kind])return {axis:r.kind,sub:r.sub&&subsOf(r.kind).some(g=>g.id===r.sub)?r.sub:null};
    if(window.TMTypes&&(TMTypes.sub(r.kind)||TMTypes.sub(r.sub)))return TMTypes.place(r.kind,r.sub);return {axis:guessKind(r.task||''),sub:null};};
  const kindOf=r=>placeOfRec(r).axis;
  let SAVE_KIND='project',SAVE_SUB=null;
  function paintKinds(){document.querySelectorAll('#save-kinds button[data-kind],#assess-kinds button[data-kind]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.kind===SAVE_KIND)));paintSubChips();}
  /* the three axis chips (under 유형 and in the save dialog). One press picks the axis; two presses open its groups (KIND_EDIT). */
  function pickKind(k,inSave){if(k!==SAVE_KIND)SAVE_SUB=null;SAVE_KIND=k;KIND_SET=true;TOUCH.kind=true;applyAxisShape('all');syncUI();changed();if(inSave){renderNow();$('save-thumb').src=grabThumb(192);}}
  function pickSub(id,inSave){SAVE_SUB=id||null;KIND_SET=true;TOUCH.kind=true;paintSubChips();if(inSave)$('save-thumb').src=grabThumb(192);}
  let KIND_EDIT=null;const TAP={k:null,t:0};
  function kindTap(k,inSave){const now=performance.now(),two=TAP.k===k&&now-TAP.t<450;TAP.k=two?null:k;TAP.t=now;
    if(two){openKindEdit(k);return;}if(k!==SAVE_KIND)pickKind(k,inSave);}
  function paintKindChips(){const on=kindList();
    for(const[id,save]of[['assess-kinds',false],['save-kinds',true]]){const g=$(id);if(!g)continue;g.querySelectorAll('button[data-kind]').forEach(b=>b.remove());
      for(const x of on){const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.dataset.kind=x.id;b.innerHTML='<img alt=""><span></span>';b.querySelector('span').textContent=x.name;
        b.title=T('두 번 누르면 이 축 안에 비슷한 일 묶음을 만들어요','Press twice to group similar tasks inside this axis');
        b.setAttribute('aria-checked',String(x.id===SAVE_KIND));b.addEventListener('click',()=>kindTap(x.id,save));b.addEventListener('dblclick',e=>{e.preventDefault();openKindEdit(x.id);});g.appendChild(b);}}
    paintSubChips();paintAxisShapes();}
  /* the groups of the picked axis, as a second row of chips: — (the axis itself) and each group. Hidden while the axis has none. */
  function paintSubChips(){const L=subsOf(SAVE_KIND);if(SAVE_SUB&&!L.some(g=>g.id===SAVE_SUB))SAVE_SUB=null;
    for(const[id,after,save]of[['assess-subs','assess-kinds',false],['save-subs','save-kinds',true]]){let row=$(id);const host=$(after);if(!host)continue;
      if(!row){row=document.createElement('div');row.id=id;row.className='save-kinds kind-subs';row.setAttribute('role','radiogroup');row.setAttribute('aria-label',T('묶음','Group'));(save?host:host.closest('.assess-kind')).after(row);}
      row.hidden=!L.length;row.textContent='';if(!L.length)continue;
      for(const g of [{id:'',name:'—',h:null},...L]){const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.dataset.sub=g.id;
        b.innerHTML=(g.h!=null?'<i style="background:hsl('+g.h+' 62% 66%)"></i>':'')+'<span></span>';b.querySelector('span').textContent=g.name;if(!g.id)b.setAttribute('aria-label',T(kname(SAVE_KIND)+' (묶음 없이)',kname(SAVE_KIND)+' (no group)'));
        b.setAttribute('aria-checked',String((g.id||null)===SAVE_SUB));b.addEventListener('click',()=>pickSub(g.id,save));row.appendChild(b);}}}
  /* one axis opened: its name, its groups (rename, drop) and a new group. Same list as the app's (TMTypes). */
  function openKindEdit(k){KIND_EDIT=k;let box=$('kind-edit');
    if(!box){const g=$('assess-kinds');if(!g)return;box=document.createElement('div');box.id='kind-edit';box.className='kind-edit';(document.getElementById('assess-subs')||g.closest('.assess-kind')).after(box);
      box.addEventListener('submit',e=>{e.preventDefault();const i=$('sub-new'),v=i.value.trim();if(!v)return;const id=TMTypes.addSub(KIND_EDIT,v);
        if(!id){toast(subsOf(KIND_EDIT).length>=TMTypes.SUBMAX?T('묶음은 한 축에 '+TMTypes.SUBMAX+'개까지예요.','Up to '+TMTypes.SUBMAX+' groups in an axis.'):T('같은 이름의 묶음이 있어요.','A group with that name is there already.'));return;}
        i.value='';if(SAVE_KIND!==KIND_EDIT)pickKind(KIND_EDIT,false);pickSub(id,false);paintKindEdit();setTimeout(()=>{const n=$('sub-new');n&&n.focus();},0);});
      box.addEventListener('change',e=>{const t=e.target;
        if(t.dataset.kindName){TMTypes.rename(t.dataset.kindName,t.value);t.value=TMTypes.name(t.dataset.kindName);}
        else if(t.dataset.subName&&!TMTypes.renameSub(t.dataset.subName,t.value)){t.value=subName(t.dataset.subName);toast(T('같은 이름의 묶음이 있거나 이름이 비었어요.','That name is empty or taken.'));}});
      box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
        if(b.dataset.subDrop){const nm=subName(b.dataset.subDrop);if(TMTypes.removeSub(b.dataset.subDrop))toast(T('‘'+nm+'’ 묶음을 뺐어요. 그 안의 할 일은 '+kname(KIND_EDIT)+'에 그대로 있어요.','Dropped ‘'+nm+'’. Its tasks stay in '+kname(KIND_EDIT)+'.'),3600);}
        else if(b.id==='kind-edit-done')closeKindEdit();});}
    box.hidden=false;paintKindEdit();setTimeout(()=>{const n=$('sub-new');n&&n.focus();},0);}
  function closeKindEdit(){KIND_EDIT=null;const box=$('kind-edit');if(box)box.hidden=true;}
  function paintKindEdit(){const box=$('kind-edit');if(!box||box.hidden||!KIND_EDIT||!window.TMTypes)return;const x=kindList().find(y=>y.id===KIND_EDIT);if(!x)return;const L=x.subs||[],esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const hsl=h=>'hsl('+h+' 62% 66%)';
    box.innerHTML='<form class="kind-edit-in"><div class="kind-row axis"><i style="background:'+hsl(x.h)+'"></i><input data-kind-name="'+x.id+'" value="'+esc(x.name)+'" maxlength="12" aria-label="'+esc(T('축 이름','Axis name'))+'"></div>'+
      '<p class="kind-edit-h"><small>'+T('이 축 안의 비슷한 일 묶음. 앱과 기기에도 같이 바뀌어요.','Groups of similar tasks inside this axis. The app and the device follow.')+'</small></p>'+
      L.map(g=>'<div class="kind-row sub"><i style="background:'+hsl(g.h)+'"></i><input data-sub-name="'+g.id+'" value="'+esc(g.name)+'" maxlength="12" aria-label="'+esc(T('묶음 이름','Group name'))+'">'+
        '<button type="button" class="kind-tool" data-sub-drop="'+g.id+'" aria-label="'+esc(T(g.name+' 빼기','Drop '+g.name))+'">×</button></div>').join('')+
      (L.length<TMTypes.SUBMAX?'<div class="kind-row sub add"><i></i><input id="sub-new" maxlength="12" placeholder="'+esc(T('새 묶음 이름','New group name'))+'" autocomplete="off"><button type="submit" class="kind-tool" aria-label="'+esc(T('추가','Add'))+'">↵</button></div>':'<p class="kind-edit-h"><small>'+T('묶음은 한 축에 '+TMTypes.SUBMAX+'개까지예요.','Up to '+TMTypes.SUBMAX+' groups in an axis.')+'</small></p>')+
      '<button type="button" class="button secondary" id="kind-edit-done">'+T('닫기','Close')+'</button></form>';}
  /* the list changed (here, in the app in another tab, or from the account) */
  if(window.TMTypes)TMTypes.on(()=>{refreshKinds();paintKindChips();const box=$('kind-edit');const f=document.activeElement;if(box&&!box.hidden&&!(f&&f.tagName==='INPUT'&&box.contains(f)))paintKindEdit();});
  let RECORDS=[];
  const validRecord=r=>{try{return r&&typeof r.task==='string'&&r.final&&cleanAxes(r.final.axes)&&cleanMood(r.final.mood)&&cleanGeo(r.final.geo)&&cleanAppearance(r.final.appearance)&&true;}catch{return false;}};
  function loadRecords(){if(IS_QA)return;try{const a=JSON.parse(localStorage.getItem(REC_KEY)||'[]');RECORDS=Array.isArray(a)?a.filter(validRecord):[];}catch{RECORDS=[];}}
  function saveRecords(){if(IS_QA)return true;try{localStorage.setItem(REC_KEY,JSON.stringify(RECORDS));return true;}catch{toast('기록을 저장할 공간이 모자라요. 오래된 기록을 지우거나 내보내 주세요.');return false;}}
  const CONCEPTS={연락:['메일','이메일','답장','연락','전화','문자','카톡','메시지','회신','디엠'],문서:['보고서','논문','과제','리포트','발표','슬라이드','서류','계약서','문서','원고'],집안일:['청소','빨래','설거지','이불','쓰레기','환기','분리수거','정리'],몸:['운동','스트레칭','산책','요가','헬스','마시기','일어나','잠'],돈:['세금','영수증','정산','결제','공과금','월세','계좌','송금','환불'],관계:['친구','가족','선물','생일','안부','엄마','아빠','동생'],공부:['공부','강의','시험','단어','복습','읽기','책'],일정:['일정','예약','회의','약속','미팅','캘린더'],건강:['병원','치과','진료','검진','약국'],창작:['그림','스케치','음악','작곡','글쓰기','사진'],마감:['오늘','마감','당장','급하','내일'],막연:['언젠가','고민','구상','방향','아이디어','알아보','찾아보']};
  const fnv=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
  const vecCache=new Map();
  function embedText(text){
    if(vecCache.has(text))return vecCache.get(text);
    const D=384,v=new Float32Array(D),t=text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim(),c=t.replace(/ /g,'');
    const add=(tok,w)=>{const h=fnv(tok);v[h%D]+=((h>>>16)&1?-1:1)*w;};
    for(let n=1;n<=3;n++)for(let i=0;i+n<=c.length;i++)add(n+':'+c.slice(i,i+n),n===1?.35:n===2?1:.8);
    for(const w of t.split(' '))if(w)add('w:'+w,1.2);
    for(const[k,ws]of Object.entries(CONCEPTS))if(ws.some(w=>t.includes(w)))add('c:'+k,2.6);
    let n=0;for(const x of v)n+=x*x;n=Math.sqrt(n)||1;for(let i=0;i<D;i++)v[i]/=n;
    vecCache.set(text,v);return v;
  }
  const sim=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s;};
  function neighbours(text,k=5,exclude=null){if(!text||!RECORDS.length)return [];const q=embedText(text);return RECORDS.filter(r=>r!==exclude).map(r=>({r,s:sim(q,embedText(r.task))})).filter(x=>x.s>.22).sort((a,b)=>b.s-a.s).slice(0,k);}
  const NUM=[...MOOD.map(d=>['mood',d.key]),['mood','time'],...DEFINITIONS.map(d=>['axes',d.key]),['geo','twist'],['geo','taper'],['geo','stretch'],['geo','facet'],['appearance','contrast'],['appearance','blur']];
  const CAT=[['geo','prim'],['geo','fold'],['geo','flip'],['appearance','material'],['appearance','pattern'],['appearance','core'],['appearance','palette']];
  const STYLE_CAT=['material','pattern','palette'];
  const HABIT_WORDS={angularity:['더 각지게','더 둥글게'],regularity:['더 반듯하게','더 자유롭게'],texture:['결을 더 살려','더 매끈하게'],porosity:['구멍을 더','더 꽉 차게'],entanglement:['더 얽히게','더 단순하게'],twist:['더 비틀어','덜 비틀어'],stretch:['더 길쭉하게','더 납작하게'],facet:['더 깎아','덜 깎아'],blur:['더 흐릿하게','더 또렷하게'],weight:['더 무겁게','더 가볍게'],pull:['더 끌리게','덜 끌리게'],tension:['더 긴장되게','더 느긋하게'],contrast:['대비를 높여','대비를 낮춰']};
  const getv=(o,g,k)=>o&&o[g]?o[g][k]:undefined;
  const setv=(o,g,k,v)=>{(o[g]||(o[g]={}))[k]=v;};
  /* OKLab for colour averaging */
  const s2l=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4),l2s=c=>c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055;
  function hexToLab(h){const r=s2l(parseInt(h.slice(1,3),16)/255),g=s2l(parseInt(h.slice(3,5),16)/255),b=s2l(parseInt(h.slice(5,7),16)/255);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];}
  function labToHex([L,a,b]){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;const rgb=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];return'#'+rgb.map(c=>Math.round(clamp(l2s(clamp(c,0,1)),0,1)*255).toString(16).padStart(2,'0')).join('');}
  function shiftHue(h,deg,dl=0){const[L,a,b]=hexToLab(h),C=Math.hypot(a,b),H=Math.atan2(b,a)+deg*Math.PI/180;return labToHex([clamp(L+dl,0,1),C*Math.cos(H),C*Math.sin(H)]);}
  function avgColour(list){let W=0,acc=[0,0,0];for(const[h,w]of list){const p=hexToLab(h);acc=acc.map((x,i)=>x+p[i]*w);W+=w;}return W?labToHex(acc.map(x=>x/W)):'';}
  function personalise(base,text){
    const out=JSON.parse(JSON.stringify(base)),notes=[],nb=neighbours(text,5),S=nb.length?nb[0].s:0;
    const W=nb.map(x=>x.s*x.s),Wt=W.reduce((a,b)=>a+b,0)||1,near=Math.min(1,S/.45),close=Math.max(0,(S-.4)/.5),n=RECORDS.length,gw=n>=2?Math.min(1,n/6)*.5*(1-near):0,habits=[];
    for(const[g,k]of NUM){
      let v=getv(out,g,k);if(typeof v!=='number')continue;let d=0,p=0,pw=0;
      nb.forEach((x,i)=>{const f=getv(x.r.final,g,k),b=getv(x.r.base,g,k);if(typeof f!=='number')return;const tw=g==='mood'&&x.r.touched&&x.r.touched[k]===false?.4:1;if(typeof b==='number')d+=tw*W[i]/Wt*(f-b);p+=tw*W[i]*f;pw+=tw*W[i];});
      let gb=0;if(gw){let c=0;for(const r of RECORDS){const f=getv(r.final,g,k),b=getv(r.base,g,k);if(typeof f==='number'&&typeof b==='number'){gb+=f-b;c++;}}gb=c?gb/c:0;if(n>=3&&Math.abs(gb)>.08&&HABIT_WORDS[k])habits.push([Math.abs(gb),HABIT_WORDS[k][gb>0?0:1]]);}
      /* one after the other, so that the correction and the pull toward close finals do not add up past what the person set */
      v=v+.75*near*d;if(pw)v+=.65*close*(p/pw-v);v+=gw*gb;setv(out,g,k,clamp(v,0,1));
    }
    for(const[g,k]of CAT){
      const sc=new Map();nb.forEach((x,i)=>{const f=getv(x.r.final,g,k);if(f===undefined)return;const key=JSON.stringify(f);sc.set(key,(sc.get(key)||0)+W[i]/Wt);});
      const top=[...sc].sort((a,b)=>b[1]-a[1])[0],cur=getv(out,g,k);
      if(top&&S>=.4&&top[1]>=.5&&top[0]!==JSON.stringify(cur)){setv(out,g,k,JSON.parse(top[0]));continue;}
      if(STYLE_CAT.includes(k)&&n>=3){const cnt=new Map();for(const r of RECORDS){const f=getv(r.final,g,k),b=getv(r.base,g,k);if(f!==undefined&&f!==b)cnt.set(f,(cnt.get(f)||0)+1);}
        const t=[...cnt].sort((a,b)=>b[1]-a[1])[0];if(t&&t[1]>=3&&t[1]/n>=.5&&t[0]!==cur){setv(out,g,k,t[0]);const opt=APPEARANCE_OPTIONS[k]?.find(o=>o.id===t[0]);habits.push([1,'평소 고르는 '+({material:'재질',pattern:'무늬',palette:'색'}[k])+' ‘'+(opt?opt.label:t[0])+'’']);}}
    }
    /* own parameters only travel between the same base shape */
    const same=nb.filter(x=>x.r.final.geo?.prim===out.geo.prim);if(same.length){for(const k of['pa','pb']){let p=0,w=0;same.forEach(x=>{const f=x.r.final.geo[k];if(typeof f==='number'){p+=x.s*x.s*f;w+=x.s*x.s;}});if(w)out.geo[k]=clamp((out.geo[k]??.5)+near*(p/w-(out.geo[k]??.5)),0,1);}}
    const cols=nb.filter(x=>/^#[0-9a-f]{6}$/.test(x.r.final.appearance?.color||''));
    if(cols.length&&S>=.35){out.appearance.color=avgColour(cols.map(x=>[x.r.final.appearance.color,x.s*x.s]));const c2=cols.filter(x=>/^#[0-9a-f]{6}$/.test(x.r.final.appearance.color2||''));out.appearance.color2=c2.length?avgColour(c2.map(x=>[x.r.final.appearance.color2,x.s*x.s])):'';}
    if(nb.length)notes.push('비슷한 기록 '+nb.length+'개 반영(‘'+nb[0].r.task.slice(0,14)+'’ '+Math.round(S*100)+'%)');
    habits.sort((a,b)=>b[0]-a[0]);if(habits.length)notes.push('평소 취향: '+habits.slice(0,2).map(h=>h[1]).join(', '));
    return {form:out,notes,neighbours:nb};
  }
  const examplesFor=text=>neighbours(text,3).filter(x=>x.s>.3).map(({r})=>({task:r.task,prim:r.final.geo.prim,pa:r.final.geo.pa??.5,pb:r.final.geo.pb??.5,material:r.final.appearance.material,pattern:r.final.appearance.pattern,mood:r.final.mood,kind:kindOf(r),touched:r.touched?TOUCH_KEYS.filter(k=>r.touched[k]):[]}));

  /* ---------- Flow steps ---------- */
  let STEP=1;
  /* /lab?expo=1 (2026-12-15, Hesse): the right panel is paged by the five levels in the bar at its top. Each level shows only its own
     section, a button at the bottom goes to the next level, and the bar stays at the top and can be tapped. The flow state STEP still
     moves as before, but in exhibition mode the bar shows the page, not STEP. */
  const EXPO=document.documentElement.classList.contains('tm-expo');
  const EXPO_PAGES={1:['.task-field','.mood-section'],2:['.look-panel','#map-layer','#shape-layer','.geo-section','#shape-section'],3:['.appearance-panel'],4:['.partial'],5:['.final-save']};
  let PAGE=1;
  function expoPager(){const cp=document.querySelector('.control-panel');if(!cp)return;
    for(const [pg,sels] of Object.entries(EXPO_PAGES))for(const sel of sels){const el=cp.querySelector(':scope > '+sel);if(el)el.dataset.pg=pg;}
    const nav=document.createElement('div');nav.className='expo-next';nav.innerHTML='<button type="button" class="button primary" id="expo-next"></button>';cp.appendChild(nav);
    $('expo-next').addEventListener('click',()=>goPage(PAGE+1));
    document.querySelectorAll('#flow-steps li').forEach(li=>{li.tabIndex=0;li.setAttribute('role','button');const go=()=>goPage(Number(li.dataset.step));
      li.addEventListener('click',go);li.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});});
    goPage(1,true);}
  function goPage(n,quiet){PAGE=clamp(n,1,5);const cp=document.querySelector('.control-panel');cp.dataset.page=String(PAGE);
    document.querySelectorAll('#flow-steps li').forEach(li=>{const s=Number(li.dataset.step);li.classList.toggle('done',s<PAGE);if(s===PAGE)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');});
    const names=[null,T('할 일','Task'),T('전체 제안','Full suggestion'),T('살짝 다듬기','Refine a little'),T('부분 제안','Partial suggestion'),T('저장','Save')];
    const btn=$('expo-next');btn.parentElement.hidden=PAGE>=5;if(PAGE<5)btn.textContent=T('다음','Next')+' · '+names[PAGE+1]+' →';
    if(!quiet)cp.scrollTo({top:0,behavior:'auto'});}
  function setStep(n){STEP=n;if(EXPO)return;document.querySelectorAll('#flow-steps li').forEach(li=>{const s=Number(li.dataset.step);li.classList.toggle('done',s<n);if(s===n)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');});}

  /* ---------- Thumbnails from the live renderer ---------- */
  function grabThumb(size=128){const src=$('matter');if(!src||!src.width)return'';const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d'),s=Math.min(src.width,src.height)*.96;x.drawImage(src,(src.width-s)/2,Math.max(0,(src.height-s)/2-src.height*.02),s,s,0,0,size,size);try{return c.toDataURL('image/jpeg',.82);}catch{return'';}}
  function applyPatch(p){for(const g of['mood','axes','geo','appearance'])if(p[g])state[g]={...state[g],...p[g]};}
  async function previewOf(patch,pq=60,size=128){
    if(!renderer||renderFailed)return'';const keep=snapshot(),q=renderer.quality;
    previewing=true;applyPatch(patch);renderer.quality=pq;renderNow();const url=grabThumb(size);
    state.mood=keep.mood;state.axes=keep.axes;state.geo=keep.geo;state.appearance=keep.appearance;renderer.quality=q;renderNow();previewing=false;
    await new Promise(r=>setTimeout(r,0));return url;
  }

  /* ---------- Partial suggestions: change one part, keep the rest ---------- */
  const PRIM_AFF={blob:[0,0,-.2,-.2,-.6],pebble:[.8,-.4,0,-.3,.2],box:[.3,-.1,0,0,.7],pillar:[.4,0,0,0,.6],cone:[.1,-.1,.4,.6,.6],ring:[-.5,.3,-.5,-.2,.6],crystal:[.2,.2,.3,.3,.8],star:[0,.1,.5,.4,-.4],
    capsule:[-.6,.3,-.4,0,.9],arch:[-.1,.2,-.2,.1,.3],coil:[0,0,.2,-.2,.2],knot:[.4,-.3,.7,0,-.7],link:[.1,.1,.1,0,-.2],peanut:[.2,.1,-.2,-.1,.1],cluster:[.2,-.1,.2,.2,-.8],ribbed:[.3,0,.1,-.2,.4],
    gem:[.2,.2,.3,.3,.9],stack:[.6,-.3,0,0,.5],twistbar:[.6,-.5,.7,.3,.2],sparkle:[-.5,.9,-.1,.3,.6],burst:[.2,-.6,.9,.7,-.3],flower:[-.4,.8,-.6,-.3,.4],frame:[.1,0,0,-.3,.1],honeycomb:[.1,0,.1,-.2,-.4]};
  const primScore=(m,id)=>{const a=PRIM_AFF[id]||[0,0,0,0,0];return a[0]*(m.weight-.5)+a[1]*(m.pull-.5)+a[2]*(m.tension-.5)+a[3]*(m.urgency-.5)+a[4]*(m.cohesion-.5);};
  const rankPrims=m=>PRIMS.map(p=>[p.id,primScore(m,p.id)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const KIT_COLOURS=['#ff6b5a','#ffb547','#f4d03f','#8fb83a','#3fbf8f','#56c7a1','#3ec7d6','#38b6e8','#4f8dff','#2f6bff','#2f3d8c','#8a6bff','#a66bff','#f08bd1','#ff8fb1','#e8453c'];
  function moodColour(m){/* calm → blue/green, aroused → orange/red; liking lifts lightness (Valdez & Mehrabian 1994; Wilms & Oberfeld 2018) */const ar=Math.max(m.tension,m.urgency),hue=(235-200*ar+360)%360,L=.5+.25*(m.pull-.5)-.12*(m.weight-.5);
    return KIT_COLOURS.map(h=>{const[l,a,b]=hexToLab(h),hh=(Math.atan2(b,a)*180/Math.PI+360)%360,dh=Math.min(Math.abs(hh-hue),360-Math.abs(hh-hue));return[h,dh/60+Math.abs(l-L)*3];}).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);}
  const primLabel=id=>PRIMS.find(p=>p.id===id)?.label||id,matLabel=id=>APPEARANCE_OPTIONS.material.find(o=>o.id===id)?.label||id;
  function partialOptions(kind){
    const text=state.task.trim(),nb=neighbours(text,5),base=AUTO.base&&AUTO.base.task===text?AUTO.base.form:null,opts=[],seen=new Set();
    const push=(label,why,patch)=>{if(!IS_QA&&patch.geo&&patch.geo.prim)return;const k=patch.geo&&patch.geo.prim?'prim:'+patch.geo.prim:patch.appearance&&patch.appearance.material&&Object.keys(patch.appearance).length===1?'mat:'+patch.appearance.material:JSON.stringify(patch);if(seen.has(k))return;seen.add(k);opts.push({label,why,patch});};
    const short=t=>'‘'+t.slice(0,10)+(t.length>10?'…':'')+'’';
    if(kind==='shape'){
      const cur=state.geo.prim;
      for(const{r}of nb)if(r.final.geo.prim!==cur)push(primLabel(r.final.geo.prim),'비슷한 기록 '+short(r.task),{geo:{prim:r.final.geo.prim,pa:r.final.geo.pa??.5,pb:r.final.geo.pb??.5,fold:r.final.geo.fold}});
      if(base&&base.geo.prim!==cur)push(primLabel(base.geo.prim),'처음 받은 전체 제안',{geo:{prim:base.geo.prim,pa:base.geo.pa??.5,pb:base.geo.pb??.5,fold:base.geo.fold}});
      const fam=PRIMS.find(p=>p.id===cur)?.family;
      const tl=(FAMILY&&FAMILY.task&&FAMILY.task.all)||localTaskLayer().all;
      for(const[id]of tl){if(id===cur)continue;const p=PRIMS.find(x=>x.id===id);push(p.label,(fam&&p.family===fam?'같은 계열 · ':'')+'할 일과 지금 마음에 맞는 형태',{geo:{prim:id,pa:.5,pb:.5,fold:0}});if(opts.length>=6)break;}
    }else if(kind==='color'){
      const a=state.appearance;
      for(const{r}of nb){const f=r.final.appearance;if(f.color&&f.color!==a.color)push('기록의 색','비슷한 기록 '+short(r.task),{appearance:{color:f.color,color2:f.color2||'',pattern:f.pattern,palette:'own'}});else if(!f.color&&f.palette!==a.palette)push(APPEARANCE_OPTIONS.palette.find(o=>o.id===f.palette)?.label||f.palette,'비슷한 기록 '+short(r.task),{appearance:{color:'',color2:'',palette:f.palette,pattern:f.pattern}});}
      if(COLOUR&&(a.palette!=='jev'||a.color!==COLOUR.hex))push('판별 색',(COLOUR.source==='jev'?'Jev가':'브라우저가')+(flatLook()?' 할 일과 마음 값으로 고른 ':' 할 일·마음·형태로 고른 ')+COLOUR.name,{appearance:{color:'',color2:'',palette:'jev'}});
      const mc=moodColour(state.mood);
      push('마음에 맞춘 두 색','긴장·급함은 색상, 끌림은 밝기로',{appearance:{color:mc[0],color2:shiftHue(mc[0],40),pattern:'gradient',contrast:1,palette:'own'}});
      push('단색','형태가 가장 또렷하게 읽혀요',{appearance:{color:mc[1],color2:'',pattern:'solid',palette:'own'}});
      if(a.palette!=='mood'||a.color)push('마음 색','마음 값을 따라 계속 바뀌어요',{appearance:{color:'',color2:'',palette:'mood'}});
      push('반대쪽 색','지금과 다른 분위기',{appearance:{color:mc[mc.length-3],color2:shiftHue(mc[mc.length-3],-40),pattern:'gradient',contrast:1,palette:'own'}});
    }else if(kind==='material'){
      const cur=state.appearance.material;
      for(const{r}of nb){const m=r.final.appearance.material;if(m!==cur)push(matLabel(m),'비슷한 기록 '+short(r.task),{appearance:{material:m}});}
      const keep=JSON.parse(JSON.stringify(state.appearance));suggestLook(true);const look=state.appearance.material;state.appearance=keep;
      if(look!==cur)push(matLabel(look),'지금 마음에 어울리는 재질',{appearance:{material:look}});
      for(const m of['plastic','flock','ceramic','glass','velvet','pearl'])if(m!==cur)push(matLabel(m),m==='plastic'?'가장 깔끔한 기본':m==='flock'?'보드라운 무광':'다른 질감',{appearance:{material:m}});
    }else if(kind==='mood'){
      const cur=JSON.stringify(state.mood);
      if(base&&JSON.stringify(base.mood)!==cur)push('처음 읽은 마음','전체 제안 때 읽은 값',{mood:base.mood});
      if(nb.length){const m={};for(const d of MOOD){let s=0,w=0;nb.forEach(x=>{s+=x.s*x.s*x.r.final.mood[d.key];w+=x.s*x.s;});m[d.key]=clamp(s/w,0,1);}push('비슷한 기록의 마음','내가 비슷한 일에 매긴 값',{mood:m});}
      const h=heuristicForm(text).mood;push('문장에서 다시 읽기','단어로 추정한 값',{mood:h});
      push('조금 더 가볍게','무게·긴장을 한 단계 낮춰요',{mood:{...state.mood,weight:clamp(state.mood.weight-.2,0,1),tension:clamp(state.mood.tension-.2,0,1)}});
    }
    return opts.slice(0,3);
  }
  let partialBusy=false;
  async function showPartial(kind){
    if(partialBusy)return;partialBusy=true;const box=$('partial-options'),status=$('partial-status');
    document.querySelectorAll('.partial-kinds button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
    box.replaceChildren();status.textContent='다른 부분은 그대로 두고 '+({shape:'형태',color:'색',material:'재질',mood:'마음'}[kind])+'만 바꿔 보는 중…';
    const opts=partialOptions(kind);
    for(const o of opts){const b=document.createElement('button');b.type='button';b.className='partial-opt';const img=document.createElement('img');img.alt='';img.src=await previewOf(o.patch);const t=document.createElement('b');t.textContent=o.label;const w=document.createElement('span');w.textContent=o.why;b.append(img,t,w);
      b.addEventListener('click',()=>{AUTO.undo=snapshot();applyPatch(o.patch);if(o.patch.geo&&o.patch.geo.prim==='ring')state.geo.fold=0;state.preset=null;syncUI();invalidate();persist();setStep(4);setAutoStatus('‘'+o.label+'’로 '+({shape:'형태',color:'색',material:'재질',mood:'마음'}[kind])+'만 바꿨어요.',true);});box.appendChild(b);}
    status.textContent=opts.length?'마음에 드는 걸 누르면 그 부분만 바뀌어요. 다른 슬라이더 값은 그대로예요.':'더 보여줄 제안이 없어요.';partialBusy=false;
  }

  /* ---------- What does this control change? Live low / now / high previews ----------
     Hovering or focusing a shape control renders the current object with only that control moved, so each control
     explains itself with the actual shape instead of words. Rendered small and cached; nothing else changes. */
  const thumbCache=new Map();
  async function thumbFor(patch){const key=JSON.stringify([state.mood,state.axes,state.geo,state.appearance.material,state.appearance.core,state.appearance.see,state.appearance.color,state.appearance.palette,patch]);if(thumbCache.has(key))return thumbCache.get(key);const url=await previewOf(patch,48);thumbCache.set(key,url);if(thumbCache.size>90)thumbCache.delete(thumbCache.keys().next().value);return url;}
  const NO_FOLD=['ring','capsule','cone','pillar','stack','peanut','ribbed','coil','knot','link','sparkle','flower','honeycomb','frame'];
  let explainSeq=0,openPeek=null;
  /* Previews open only when asked: a small "미리보기" button next to each control toggles an inline strip under it. */
  async function explain(row,spec,box){
    const seq=++explainSeq;box.replaceChildren();const d=document.createElement('p');d.className='ctl-desc';d.textContent=spec.desc;const strip=document.createElement('div');strip.className='ctl-strip';box.append(d,strip);box.hidden=false;
    const figs=spec.items.map(it=>{const f=document.createElement('figure');if(it.current)f.className='is-current';const img=document.createElement('img');img.alt='';const c=document.createElement('figcaption');c.textContent=it.label;f.append(img,c);strip.appendChild(f);return[img,it];});
    for(const[img,it]of figs){if(seq!==explainSeq)return;img.src=await thumbFor(it.patch);}
  }
  function bindExplain(row,specFn){
    const anchor=row.querySelector('label,h3')||row,btn=document.createElement('button');btn.type='button';btn.className='peek';btn.textContent='미리보기';btn.setAttribute('aria-expanded','false');
    const box=document.createElement('div');box.className='ctl-inline';box.hidden=true;box.setAttribute('aria-live','polite');
    anchor.appendChild(btn);row.after(box);
    const close=()=>{box.hidden=true;btn.setAttribute('aria-expanded','false');if(openPeek&&openPeek.box===box)openPeek=null;explainSeq++;};
    btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(!box.hidden)return close();if(openPeek)openPeek.close();const sp=specFn();if(!sp)return;btn.setAttribute('aria-expanded','true');openPeek={box,close};explain(row,sp,box);});
    let rt=null;row.addEventListener('input',()=>{if(box.hidden)return;clearTimeout(rt);rt=setTimeout(()=>{const sp=specFn();if(sp)explain(row,sp,box);},450);});
  }
  const pct=v=>Math.round(v*100);
  function createExplain(){
    for(const def of GEO_SLIDERS){const row=$('geo-'+def.key).closest('.mood-axis');bindExplain(row,()=>{const v=state.geo[def.key],lo=def.labels?def.labels[0]:def.low,hi=def.labels?def.labels[4]:def.high;return{title:def.name+' — 이것만 움직이면',desc:def.description,items:[{label:lo,patch:{geo:{[def.key]:0}}},{label:'지금 '+pct(v),patch:{geo:{}},current:true},{label:hi,patch:{geo:{[def.key]:1}}}]};});}
    for(const k of['pa','pb']){const row=$('geo-'+k).closest('.own-row');bindExplain(row,()=>{const p=PRIMS.find(x=>x.id===state.geo.prim),n=(p.params||[])[k==='pa'?0:1];if(!n||n==='-')return null;return{title:p.label+' · '+n,desc:p.label+'만 가진 조절값이에요. 다른 도형에는 없는 값이라 도형을 바꾸면 의미도 바뀌어요.',items:[{label:'0',patch:{geo:{[k]:0}}},{label:'지금 '+pct(state.geo[k]??.5),patch:{geo:{}},current:true},{label:'100',patch:{geo:{[k]:1}}}]};});}
    for(const def of DEFINITIONS){const row=$('axis-'+def.key).closest('.axis');bindExplain(row,()=>({title:def.name+' — 이것만 움직이면',desc:def.description,items:[{label:def.low,patch:{axes:{[def.key]:0}}},{label:'지금 '+pct(state.axes[def.key]),patch:{axes:{}},current:true},{label:def.high,patch:{axes:{[def.key]:1}}}]}));}
    bindExplain($('see-through').closest('.see-block'),()=>({title:'비침 정도 — 이것만 움직이면',desc:'겉면이 빛을 얼마나 통과시키는지예요. 올릴수록 안에 담긴 속(불씨·씨앗·알갱이·실타래)이 비쳐 보여요.'+(state.appearance.core==='none'?' 지금은 속이 비어 있어서, ‘속’을 하나 고르면 차이가 잘 보여요.':''),items:[{label:'안 비침',patch:{appearance:{see:0}}},{label:'지금 '+pct(seeValue()),patch:{appearance:{}},current:true},{label:'훤히 비침',patch:{appearance:{see:1}}}]}));
    bindExplain($('geo-fold').closest('.geo-row'),()=>{if(NO_FOLD.includes(state.geo.prim))return{title:'회전 대칭',desc:'지금 도형('+primLabel(state.geo.prim)+')은 이미 모든 방향이 같거나 고유한 구조가 있어서 회전 대칭이 바꾸는 게 거의 없어요. 덩어리·조약돌·상자·결정·별·뭉치처럼 불규칙한 도형에서 효과가 커요.',items:[{label:'지금',patch:{geo:{}},current:true}]};
      return{title:'회전 대칭 — 위에서 본 반복',desc:'위에서 내려다봤을 때 한 조각을 n번 돌려 붙여요. 불규칙한 혹·결이 꽃잎처럼 정돈되고, 수가 많을수록 둥글게 보여요. 뒤집기는 위아래를 바꿔요.',items:[0,3,5,8].map(n=>({label:n?n+'겹':'없음',patch:{geo:{fold:n}},current:state.geo.fold===n}))};});
  }
  function syncFoldRelevance(){const off=NO_FOLD.includes(state.geo.prim);$('geo-fold').classList.toggle('is-moot',off);$('geo-fold').title=off?'이 도형에서는 회전 대칭이 거의 보이지 않아요':'';}

  /* ---------- Shape family naming (Jev-style: a calibrated choice among base shapes, then a variant name) ----------
     The shape is summarised by a rotation/size-invariant descriptor (see tmDescriptor) and compared with prototypes of every base shape
     (each rendered at several of its own parameter settings). Choice = softmax over the nearest prototype distance per family, with a
     prior toward the shape it was built from. High confidence → plain family name; middle → named variant ("공 달린 아치");
     low → a new form close to the nearest family. Variant words come from what was actually moved away from the base. */
  const TM_PROTOS={"blob":[[0.02,0.051,0.088,0.129,0.158,0.188,0.23,0.135,0,0,0,0,0.932,0.893,0,1,0.0,0.0,1.0],[0.017,0.051,0.088,0.123,0.167,0.198,0.235,0.12,0.0,0,0,0,0.942,0.897,0,1,0.021,0.031,0.939]],"pebble":[[0.02,0.062,0.1,0.13,0.207,0.167,0.142,0.118,0.053,0,0,0,0.894,0.271,0,1,0.164,0.187,0.91],[0.02,0.058,0.093,0.142,0.188,0.177,0.155,0.112,0.049,0.005,0,0,0.901,0.263,0,1,0.201,0.193,0.865]],"box":[[0.014,0.058,0.08,0.132,0.168,0.202,0.239,0.105,0.005,0,0,0,0.957,0.902,0,1,0.078,0.074,0.855],[0.017,0.054,0.09,0.142,0.147,0.191,0.245,0.107,0.008,0,0,0,0.934,0.894,0,1,0.135,0.094,0.757]],"pillar":[[0.017,0.055,0.086,0.142,0.173,0.206,0.191,0.107,0.021,0,0,0,0.637,0.609,0,1,0.082,0.11,0.878],[0.018,0.05,0.094,0.135,0.172,0.21,0.193,0.102,0.025,0,0,0,0.678,0.615,0,1,0.112,0.121,0.828]],"cone":[[0.02,0.059,0.087,0.142,0.172,0.179,0.187,0.137,0.017,0,0,0,0.918,0.871,0,1,0.212,0.162,0.763],[0.022,0.048,0.097,0.128,0.171,0.217,0.178,0.122,0.016,0,0,0,0.929,0.876,0,1,0.254,0.175,0.719]],"ring":[[0.021,0.064,0.146,0.138,0.143,0.142,0.174,0.115,0.057,0,0,0,0.945,0.129,1,1,0.607,0.234,0.962],[0.021,0.062,0.156,0.139,0.143,0.166,0.151,0.1,0.061,0.001,0,0,0.932,0.129,1,1,0.63,0.244,0.901]],"crystal":[[0.019,0.048,0.092,0.121,0.149,0.198,0.259,0.097,0.015,0.001,0,0,0.712,0.677,0,1,0.058,0.075,0.853],[0.022,0.055,0.083,0.121,0.144,0.212,0.252,0.099,0.011,0.001,0,0,0.775,0.751,0,1,0.087,0.074,0.78]],"star":[[0.018,0.05,0.085,0.128,0.158,0.213,0.226,0.115,0.007,0,0,0,0.953,0.893,0,1,0.286,0.091,0.995],[0.019,0.037,0.092,0.121,0.183,0.211,0.201,0.114,0.02,0.001,0,0,0.956,0.925,0,1,0.563,0.148,0.995]],"capsule":[[0.017,0.062,0.118,0.162,0.227,0.145,0.1,0.08,0.052,0.032,0.004,0,0.229,0.225,0,1,0.174,0.273,0.894],[0.022,0.063,0.101,0.157,0.223,0.162,0.1,0.087,0.058,0.023,0.002,0,0.267,0.259,0,1,0.149,0.247,0.906],[0.017,0.054,0.11,0.182,0.217,0.129,0.102,0.084,0.062,0.033,0.009,0,0.214,0.198,0,1,0.192,0.288,0.883],[0.02,0.052,0.095,0.138,0.195,0.215,0.128,0.088,0.056,0.014,0,0,0.373,0.339,0,1,0.1,0.199,0.929],[0.026,0.074,0.121,0.23,0.153,0.128,0.091,0.068,0.049,0.04,0.018,0.003,0.145,0.142,0,1,0.267,0.344,0.857]],"arch":[[0.021,0.073,0.14,0.12,0.142,0.172,0.163,0.112,0.044,0.011,0,0,0.953,0.092,0,1,0.698,0.257,0.937],[0.02,0.079,0.155,0.122,0.136,0.141,0.169,0.11,0.058,0.009,0,0,0.7,0.095,0,1,0.615,0.266,0.944],[0.027,0.086,0.138,0.114,0.148,0.173,0.148,0.098,0.052,0.015,0,0,0.677,0.081,0,1,0.745,0.264,0.951],[0.024,0.064,0.135,0.163,0.119,0.15,0.15,0.126,0.061,0.008,0,0,0.753,0.13,0,1,0.606,0.259,0.969],[0.029,0.095,0.144,0.126,0.148,0.164,0.117,0.103,0.054,0.019,0.001,0,0.743,0.071,0,1,0.754,0.267,0.9]],"coil":[[0.012,0.061,0.092,0.138,0.173,0.202,0.188,0.093,0.029,0.01,0.002,0,0.812,0.733,0,1,1.47,0.208,0.969],[0.018,0.062,0.087,0.14,0.165,0.212,0.186,0.092,0.028,0.008,0.002,0,0.71,0.644,0,1,1.428,0.204,0.971],[0.011,0.053,0.096,0.142,0.175,0.211,0.171,0.09,0.043,0.009,0,0,0.755,0.729,0,1,1.204,0.238,0.998],[0.015,0.067,0.08,0.141,0.188,0.195,0.177,0.088,0.039,0.008,0.003,0,0.658,0.643,0,1,1.255,0.229,0.971],[0.013,0.056,0.087,0.132,0.16,0.233,0.192,0.089,0.034,0.004,0.0,0,0.831,0.763,0,1,1.675,0.21,0.967]],"knot":[[0.016,0.072,0.108,0.157,0.167,0.182,0.13,0.092,0.055,0.021,0.002,0,0.962,0.35,7,1,1.208,0.347,0.988],[0.015,0.07,0.107,0.159,0.193,0.174,0.135,0.076,0.05,0.02,0.0,0,0.975,0.33,1,1,1.293,0.341,0.987],[0.018,0.045,0.115,0.166,0.188,0.182,0.13,0.088,0.05,0.017,0.001,0,0.97,0.372,4,1,1.072,0.344,0.989],[0.015,0.07,0.107,0.159,0.193,0.174,0.135,0.076,0.05,0.02,0.0,0,0.975,0.33,1,1,1.293,0.341,0.987],[0.018,0.045,0.115,0.166,0.188,0.182,0.13,0.088,0.05,0.017,0.001,0,0.97,0.372,4,1,1.072,0.344,0.989]],"link":[[0.019,0.067,0.12,0.157,0.179,0.171,0.139,0.065,0.04,0.026,0.016,0.001,0.289,0.274,2,1,0.924,0.37,0.98],[0.019,0.072,0.127,0.155,0.174,0.177,0.128,0.064,0.045,0.028,0.011,0.001,0.302,0.283,2,1,1.056,0.368,0.978],[0.019,0.068,0.136,0.152,0.184,0.161,0.13,0.066,0.04,0.032,0.011,0,0.282,0.26,2,1,0.831,0.33,0.982],[0.017,0.059,0.137,0.152,0.177,0.167,0.137,0.075,0.045,0.026,0.007,0.0,0.325,0.305,2,1,0.821,0.322,0.98],[0.022,0.082,0.11,0.155,0.184,0.172,0.116,0.064,0.048,0.033,0.013,0.002,0.264,0.245,2,1,1.021,0.369,0.98]],"peanut":[[0.018,0.062,0.121,0.156,0.22,0.148,0.096,0.072,0.063,0.04,0.003,0,0.236,0.214,0,1,0.277,0.311,0.993],[0.027,0.06,0.095,0.148,0.177,0.22,0.123,0.066,0.064,0.02,0,0,0.339,0.326,0,1,0.153,0.222,0.981],[0.024,0.062,0.125,0.188,0.227,0.081,0.097,0.09,0.061,0.041,0.004,0,0.188,0.178,0,2,0.345,0.349,1.0],[0.013,0.058,0.088,0.142,0.228,0.215,0.107,0.079,0.049,0.021,0,0,0.353,0.341,0,1,0.139,0.23,0.976],[0.026,0.068,0.117,0.168,0.203,0.14,0.09,0.093,0.054,0.033,0.009,0,0.217,0.203,0,2,0.303,0.312,1.0]],"cluster":[[0.011,0.047,0.094,0.141,0.153,0.199,0.222,0.104,0.028,0.002,0,0,0.953,0.951,0,1,0.321,0.157,0.997],[0.015,0.043,0.093,0.138,0.156,0.203,0.225,0.1,0.026,0.001,0,0,0.963,0.931,0,1,0.301,0.148,0.998],[0.018,0.054,0.087,0.147,0.152,0.202,0.219,0.096,0.024,0.002,0,0,0.952,0.904,0,1,0.339,0.164,0.997],[0.012,0.05,0.095,0.124,0.159,0.201,0.239,0.101,0.02,0,0,0,0.955,0.929,0,1,0.169,0.113,0.98],[0.013,0.047,0.092,0.165,0.155,0.198,0.187,0.108,0.031,0.005,0,0,0.973,0.921,0,1,0.511,0.202,0.999]],"ribbed":[[0.017,0.06,0.09,0.122,0.158,0.195,0.225,0.132,0,0,0,0,0.937,0.882,0,1,0.206,0.041,0.994],[0.018,0.052,0.09,0.118,0.167,0.192,0.246,0.117,0,0,0,0,0.95,0.866,0,1,0.062,0.032,0.991],[0.015,0.046,0.098,0.124,0.16,0.199,0.226,0.133,0.0,0,0,0,0.985,0.932,0,1,0.433,0.048,0.982],[0.018,0.048,0.093,0.117,0.154,0.198,0.236,0.135,0.001,0,0,0,0.923,0.887,0,1,0.193,0.053,0.994],[0.022,0.049,0.083,0.108,0.162,0.21,0.235,0.131,0,0,0,0,0.957,0.874,0,1,0.164,0.03,0.997]],"gem":[[0.016,0.05,0.089,0.125,0.167,0.198,0.248,0.09,0.014,0.003,0,0,0.915,0.87,0,1,0.16,0.112,0.693],[0.016,0.05,0.092,0.133,0.17,0.19,0.23,0.1,0.018,0.0,0,0,0.939,0.924,0,1,0.259,0.118,0.541],[0.016,0.047,0.084,0.127,0.166,0.197,0.231,0.132,0,0,0,0,0.947,0.879,0,1,0.018,0.024,0.943],[0.017,0.047,0.081,0.139,0.151,0.188,0.262,0.102,0.014,0,0,0,0.943,0.914,0,1,0.182,0.109,0.666],[0.016,0.047,0.089,0.131,0.16,0.205,0.216,0.135,0.003,0,0,0,0.884,0.829,0,1,0.052,0.04,0.85],[0.018,0.058,0.105,0.142,0.18,0.18,0.157,0.115,0.041,0.005,0,0,0.911,0.874,0,1,0.484,0.248,0.482],[0.021,0.055,0.085,0.126,0.163,0.198,0.245,0.106,0.0,0,0,0,0.879,0.851,0,1,0.08,0.047,0.76],[0.02,0.054,0.092,0.121,0.145,0.217,0.231,0.12,0,0,0,0,0.925,0.901,0,1,0.045,0.037,0.855],[0.02,0.057,0.097,0.14,0.176,0.168,0.183,0.111,0.045,0.003,0,0,0.991,0.917,0,1,0.408,0.227,0.551]],"stack":[[0.012,0.041,0.11,0.152,0.195,0.183,0.142,0.115,0.042,0.01,0,0,0.939,0.615,0,3,1.161,0.272,0.575],[0.017,0.058,0.11,0.152,0.191,0.173,0.132,0.096,0.059,0.013,0,0,0.947,0.233,0,2,1.073,0.292,0.549],[0.012,0.051,0.121,0.159,0.186,0.169,0.153,0.096,0.04,0.012,0.001,0,0.725,0.695,0,4,1.218,0.274,0.598],[0.012,0.054,0.128,0.154,0.172,0.164,0.147,0.11,0.056,0.002,0,0,0.885,0.335,0,2,0.872,0.273,0.597],[0.015,0.045,0.104,0.153,0.177,0.197,0.158,0.11,0.037,0.005,0,0,0.923,0.817,0,4,1.42,0.261,0.549],[0.017,0.048,0.122,0.157,0.179,0.165,0.136,0.112,0.058,0.006,0,0,0.939,0.298,0,2,0.959,0.272,0.576],[0.015,0.053,0.106,0.152,0.19,0.175,0.159,0.107,0.037,0.007,0.0,0,0.848,0.829,0,4,1.305,0.266,0.576]],"twistbar":[[0.021,0.046,0.1,0.145,0.185,0.223,0.121,0.081,0.074,0.004,0,0,0.389,0.345,0,1,0.268,0.205,0.877],[0.019,0.061,0.092,0.145,0.204,0.178,0.129,0.102,0.069,0.001,0,0,0.39,0.383,0,1,0.317,0.191,0.885],[0.017,0.045,0.099,0.154,0.196,0.205,0.13,0.085,0.065,0.005,0,0,0.376,0.367,0,1,0.287,0.202,0.898],[0.022,0.055,0.093,0.126,0.2,0.223,0.136,0.089,0.051,0.005,0,0,0.456,0.435,0,1,0.391,0.193,0.923],[0.017,0.045,0.1,0.154,0.194,0.203,0.125,0.087,0.072,0.003,0,0,0.366,0.361,0,1,0.252,0.202,0.843],[0.015,0.052,0.094,0.133,0.185,0.229,0.149,0.102,0.038,0.002,0,0,0.703,0.66,0,1,0.612,0.188,0.936],[0.013,0.057,0.109,0.14,0.195,0.208,0.113,0.09,0.068,0.007,0,0,0.363,0.342,0,1,0.231,0.203,0.846]],"sparkle":[[0.018,0.054,0.111,0.138,0.164,0.21,0.17,0.09,0.033,0.01,0.003,0.0,0.923,0.849,0,1,0.599,0.225,0.926],[0.015,0.061,0.102,0.133,0.164,0.21,0.195,0.083,0.03,0.005,0.002,0,0.913,0.412,0,1,0.271,0.182,0.931],[0.021,0.065,0.087,0.13,0.17,0.216,0.176,0.091,0.032,0.009,0.003,0.001,0.912,0.863,0,1,0.656,0.245,0.96],[0.014,0.058,0.099,0.147,0.172,0.201,0.192,0.08,0.024,0.009,0.002,0,0.905,0.532,0,1,0.39,0.19,0.967],[0.019,0.056,0.097,0.124,0.17,0.225,0.188,0.097,0.018,0.005,0.003,0,0.979,0.912,0,1,0.521,0.199,0.872]],"burst":[[0.014,0.046,0.091,0.165,0.196,0.191,0.152,0.094,0.036,0.01,0.004,0.0,0.962,0.889,0,1,1.054,0.254,0.996],[0.015,0.052,0.092,0.147,0.192,0.214,0.137,0.103,0.04,0.008,0.001,0,0.947,0.92,0,1,0.663,0.227,0.99],[0.013,0.039,0.1,0.166,0.187,0.193,0.147,0.095,0.043,0.014,0.004,0,0.959,0.951,0,1,1.386,0.276,0.997],[0.02,0.055,0.092,0.165,0.211,0.173,0.129,0.088,0.05,0.011,0.003,0.002,0.908,0.805,0,1,0.975,0.312,0.99],[0.013,0.048,0.098,0.145,0.172,0.222,0.17,0.093,0.031,0.007,0.002,0,0.95,0.908,0,1,1.018,0.207,0.997]],"flower":[[0.018,0.056,0.131,0.143,0.175,0.149,0.16,0.105,0.051,0.011,0,0,0.978,0.151,0,1,0.622,0.252,0.823],[0.018,0.06,0.142,0.144,0.155,0.168,0.144,0.108,0.048,0.013,0.0,0,0.958,0.122,0,1,0.588,0.272,0.785],[0.014,0.054,0.129,0.148,0.187,0.145,0.16,0.105,0.05,0.007,0,0,0.956,0.187,0,1,0.651,0.231,0.836],[0.022,0.051,0.116,0.158,0.166,0.171,0.143,0.112,0.051,0.009,0,0,0.958,0.194,0,1,0.489,0.243,0.811],[0.014,0.064,0.147,0.149,0.156,0.148,0.14,0.105,0.06,0.017,0,0,0.963,0.113,0,1,0.726,0.276,0.823],[0.017,0.053,0.129,0.163,0.168,0.15,0.152,0.102,0.055,0.012,0,0,0.874,0.156,0,1,0.492,0.267,0.789],[0.019,0.059,0.119,0.158,0.167,0.153,0.15,0.111,0.056,0.009,0,0,0.977,0.15,0,1,0.703,0.253,0.834]],"frame":[[0.022,0.068,0.078,0.118,0.178,0.205,0.194,0.107,0.027,0.002,0,0,0.946,0.897,5,1,1.451,0.158,0.557],[0.021,0.07,0.07,0.12,0.166,0.231,0.195,0.103,0.022,0.001,0,0,0.997,0.853,5,1,1.575,0.133,0.578],[0.013,0.062,0.092,0.117,0.18,0.221,0.175,0.103,0.033,0.004,0,0,0.95,0.913,5,1,1.334,0.189,0.54],[0.013,0.062,0.092,0.117,0.18,0.221,0.175,0.103,0.033,0.004,0,0,0.95,0.913,5,1,1.334,0.189,0.54],[0.021,0.07,0.07,0.12,0.166,0.231,0.195,0.103,0.022,0.001,0,0,0.997,0.853,5,1,1.575,0.133,0.578]],"honeycomb":[[0.024,0.075,0.123,0.183,0.163,0.129,0.134,0.087,0.046,0.026,0.008,0.0,0.54,0.049,4,1,1.402,0.344,0.723],[0.028,0.08,0.106,0.16,0.182,0.125,0.113,0.123,0.066,0.017,0,0,0.919,0.072,3,1,1.448,0.326,0.742],[0.014,0.085,0.115,0.156,0.168,0.159,0.119,0.089,0.078,0.018,0,0,0.875,0.074,7,1,1.286,0.311,0.729],[0.022,0.084,0.117,0.141,0.183,0.139,0.12,0.101,0.075,0.019,0,0,0.949,0.086,3,1,1.179,0.327,0.729],[0.017,0.065,0.142,0.158,0.14,0.165,0.128,0.087,0.08,0.018,0,0,0.957,0.069,7,1,1.581,0.318,0.755]]};
  const FW=[1,1,1,.5,.3,1.5,2],FTAU=.05;
  const descVec=d=>[...d.d2,d.pca[0],d.pca[1],d.holes,d.parts,d.compact,d.radial,d.normalEntropy];
  function fdist(a,b){let s=0;for(let i=0;i<12;i++)s+=Math.abs(a[i]-b[i]);let d=FW[0]*s;d+=FW[1]*(Math.abs(a[12]-b[12])+Math.abs(a[13]-b[13]));d+=FW[2]*Math.abs(Math.min(a[14],6)-Math.min(b[14],6))/3+FW[3]*Math.abs(Math.min(a[15],4)-Math.min(b[15],4))/3;d+=FW[4]*Math.abs(a[16]-b[16])+FW[5]*Math.abs(a[17]-b[17])+FW[6]*Math.abs(a[18]-b[18]);return d;}
  function classifyShape(desc,prior){
    const v=descVec(desc),z={};let tot=0;
    for(const[k,L]of Object.entries(TM_PROTOS)){let m=Infinity;for(const p of L){const d=fdist(v,p);if(d<m)m=d;}z[k]=Math.exp(-m/FTAU)*(k===prior?3:1);tot+=z[k];}
    const probs=Object.entries(z).map(([k,x])=>[k,x/tot]).sort((a,b)=>b[1]-a[1]);
    return{choice:probs[0][0],p:probs[0][1],probs:probs.slice(0,3),top5:probs.slice(0,5)};
  }
  const OWN_WORDS={capsule:[['짧은','긴'],['가는','통통한']],arch:[['다리 짧은','다리 긴'],[null,'공 달린']],coil:[['느슨한','많이 감긴'],['가는','굵은']],knot:[['가는','굵은'],[null,null]],link:[['살짝 걸친','깊게 겹친'],['가는','굵은']],
    peanut:[['꼭 붙은','길게 늘어난'],['아래가 작은',null]],cluster:[['촘촘한','흩어진'],[null,'녹아 붙은']],ribbed:[['굵은 주름','잔주름'],['얕은 홈','깊게 파인']],stack:[['두 장','네 장'],['얇은','두꺼운']],
    twistbar:[[null,null],['살짝 비튼','많이 비튼']],sparkle:[[null,'입체'],['통통한','뾰족한']],burst:[['가시 적은','가시 많은'],['가시 짧은','가시 긴']],flower:[[null,null],['얇은','두툼한']],frame:[[null,null],['가는 살','두꺼운 살']],honeycomb:[[null,null],['얇은 벽','두꺼운 벽']]};
  function variantWords(){
    const g=state.geo,a=state.axes,m=state.mood,w=[],add=(s,t)=>{if(t>0)w.push([t,s]);};
    const own=OWN_WORDS[g.prim];if(own){let best=null;['pa','pb'].forEach((k,i)=>{const v=g[k]??.5,[lo,hi]=own[i];if(v<.3&&lo&&(!best||(.5-v)*1.6>best[0]))best=[(.5-v)*1.6,lo];if(v>.7&&hi&&(!best||(v-.5)*1.6>best[0]))best=[(v-.5)*1.6,hi];});if(best)add(best[1],best[0]);}
    if(g.prim==='gem')add(['사면','육면','팔면','십이면','이십면'][Math.min(4,Math.floor((g.pa??.5)*5))],.45);
    if(g.prim==='twistbar')add(['세모','네모','오각','육각'][Math.round(3*(g.pa??.5))],.4);
    if(g.prim==='flower')add((5+Math.round(5*(g.pa??.5)))+'잎',.35);
    if(g.prim==='honeycomb')add((g.pa??.5)<.34?'세 칸':(g.pa??.5)<.67?'네 칸':'일곱 칸',.35);
    add('비튼',g.twist>.25?g.twist:0);add('아래로 뾰족한',g.taper<.35?(.5-g.taper)*2:0);add('위로 솟은',g.taper>.65?(g.taper-.5)*2:0);
    add('납작한',g.stretch<.35?(.5-g.stretch)*2:0);add('길쭉한',g.stretch>.65?(g.stretch-.5)*2:0);add('깎인',g.facet>.15?g.facet+.2:0);
    if(g.fold>=2&&!NO_FOLD.includes(g.prim))add(g.fold+'겹',.5);if(g.flip)add('뒤집힌',.55);
    add('각진',a.angularity>.6?a.angularity-.2:0);add('울퉁불퉁한',a.regularity<.4?(.6-a.regularity):0);add('얽힌',a.entanglement>.3?a.entanglement:0);add('구멍 난',a.porosity>.25?a.porosity+.1:0);add('결이 있는',a.texture>.35?a.texture-.1:0);add('내려앉은',m.weight>.65?m.weight-.3:0);
    return w.sort((x,y)=>y[0]-x[0]).slice(0,2).map(x=>x[1]);
  }
  let FAMILY=null,familyTimer=null;
  /* ---------- Task layer (Jev-style, local first) ----------
     The shape layer above says what the object IS. The task layer says what the task CALLS FOR: which base shape would carry this
     task (mood → PRIM_AFF, task type → KIND_AFF, text → nearest example tasks per shape and this person's own records), and how
     strongly the five felt values should bend it (still → strong). The two meet in fit: how high the shape layer's answer sits in
     the task layer's ranking. /api/classify asks Jev the same three things; its answers replace these when it replies. */
  const KIND_AFF={project:{frame:.5,honeycomb:.4,stack:.35,crystal:.25,peanut:.2},weekly:{coil:.45,ring:.45,honeycomb:.35,ribbed:.3,cluster:.25,link:.2},chores:{cluster:.45,box:.35,pebble:.35,capsule:.3,ribbed:.2},classes:{stack:.45,ribbed:.4,frame:.3,gem:.25,coil:.2}};
  const STRENGTHS=['still','light','clear','strong'],FITS=['off','loose','good','exact'];
  const STRENGTH_WORDS={still:'마음이 거의 안 드러나도 됨',light:'마음이 살짝 묻어나면 됨',clear:'마음이 뚜렷이 드러나야 함',strong:'마음이 크게 휘어야 함'};
  const FIT_WORDS={off:'할 일과 어긋남',loose:'할 일과 조금 맞음',good:'할 일과 잘 맞음',exact:'할 일과 딱 맞음'};
  /* ---------- Colour layer (Jev-style, local first) ----------
     One colour for the object, read from the task (text, type), the felt values and the shape together. Jev answers a hue family
     (Choice of 14) and lightness and vividness (Scores, 4 steps each); the browser turns them into OKLCH. Locally the colour is
     마음 색 (calm → blue/green, tense or urgent → orange/red, wanted → lighter, heavy → deeper; Valdez & Mehrabian 1994) with
     vividness from the task layer's mood strength. The second colour is the same colour turned 35° (style kit). */
  const HUES={red:[27,'빨강'],coral:[40,'산호'],orange:[58,'주황'],amber:[78,'호박'],yellow:[100,'노랑'],lime:[128,'연두'],green:[150,'초록'],teal:[182,'청록'],cyan:[215,'하늘'],blue:[255,'파랑'],indigo:[278,'남색'],violet:[302,'보라'],magenta:[330,'자홍'],pink:[355,'분홍']};
  const LIGHTS=['deep','mid','light','pale'],LIGHT_L=[.5,.63,.75,.86],VIVIDS=['muted','soft','clear','vivid'],VIVID_C=[.045,.085,.125,.165];
  const hueDist=(a,b)=>{const d=Math.abs(a-b)%360;return Math.min(d,360-d);};
  const nearestHue=H=>Object.keys(HUES).reduce((best,k)=>hueDist(HUES[k][0],H)<hueDist(HUES[best][0],H)?k:best,'red');
  function oklchHex(L,C,H){const h=H*Math.PI/180;let c=Math.max(0,C);
    for(;c>0;c-=.004){const a=c*Math.cos(h),b=c*Math.sin(h),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,q=(L-.0894841775*a-1.291485548*b)**3;
      const rgb=[4.0767416621*l-3.3077115913*m+.2309699292*q,-1.2684380046*l+2.6097574011*m-.3413193965*q,-.0041960863*l-.7034186147*m+1.707614701*q];if(rgb.every(x=>x>=-.002&&x<=1.002))break;}
    c=Math.max(0,c);return labToHex([L,c*Math.cos(h),c*Math.sin(h)]);}
  function hexLch(hex){const[L,a,b]=hexToLab(hex);return[L,Math.hypot(a,b),(Math.atan2(b,a)*180/Math.PI+360)%360];}
  const colourName=(L,C,H)=>[L<.57?'짙은':L<.69?'':L<.81?'밝은':'연한',C<.065?'차분한':C<.105?'부드러운':C<.145?'맑은':'선명한',HUES[nearestHue(H)][1]].filter(Boolean).join(' ');
  const secondColour=(L,C,H)=>oklchHex(Math.min(.95,L+.04),C*.9,(H+35)%360);
  function localColour(m,strength){const ar=Math.max(m.tension,m.urgency),l=.5+.25*(m.pull-.5)-.12*(m.weight-.5);
    return{H:(235-200*ar+360)%360,L:.45+.42*clamp((l-.32)/.36,0,1),C:VIVID_C[Math.max(0,STRENGTHS.indexOf(strength))]};}
  /* Jev's answer where it gave one, the local colour for anything it left out. */
  function colourOf(j,strength){
    const lc=localColour(state.mood,strength),jc=j&&HUES[j.hue]?j:null;
    const c=jc?{H:HUES[jc.hue][0],L:LIGHTS.includes(jc.lightness)?LIGHT_L[LIGHTS.indexOf(jc.lightness)]:lc.L,C:VIVIDS.includes(jc.vividness)?VIVID_C[VIVIDS.indexOf(jc.vividness)]:lc.C,source:'jev',probs:jc.probs||[]}:{...lc,source:'local',probs:[]};
    c.hex=oklchHex(c.L,c.C,c.H);c.hex2=secondColour(c.L,c.C,c.H);c.name=colourName(c.L,c.C,c.H);return c;}
  let COLOUR=null;
  const kindNow=()=>{const t=state.task.trim(),prev=RECORDS.find(r=>r.task===t);return prev?kindOf(prev):guessKind(t);};
  const taskKey=()=>state.task.trim()+'|'+kindNow()+'|'+MOOD.map(d=>Math.round(state.mood[d.key]*20)).join(',');
  const taskLayerCache=new Map();
  function localTaskLayer(){
    const key=taskKey();if(taskLayerCache.has(key))return taskLayerCache.get(key);
    const text=state.task.trim(),kind=kindNow(),m=state.mood,q=text?embedText(text):null,own={};
    if(text)for(const{r,s}of neighbours(text,5))own[r.final.geo.prim]=(own[r.final.geo.prim]||0)+s;
    const z=PRIMS.map(p=>{let s=1.4*primScore(m,p.id)+((KIND_AFF[kind]||{})[p.id]||0);
      if(q){let best=0;for(const t of PRIM_TASKS[p.id]||[])best=Math.max(best,sim(q,embedText(t)));s+=2.2*best;}
      return[p.id,s+1.5*(own[p.id]||0)];});
    const mx=Math.max(...z.map(x=>x[1]));let tot=0;const e=z.map(([k,s])=>{const v=Math.exp((s-mx)/.35);tot+=v;return[k,v];});
    const all=e.map(([k,v])=>[k,v/tot]).sort((a,b)=>b[1]-a[1]);
    const dev=MOOD.reduce((a,d)=>a+Math.abs(m[d.key]-.5)*2,0)/MOOD.length,arousal=Math.max(m.tension,m.urgency,m.weight,1-m.pull);
    const out={choice:all[0][0],p:all[0][1],probs:all.slice(0,3),all,strength:STRENGTHS[Math.min(3,Math.floor((.55*dev+.45*arousal)*4))],kind,source:'local'};
    taskLayerCache.set(key,out);if(taskLayerCache.size>60)taskLayerCache.delete(taskLayerCache.keys().next().value);return out;
  }
  const agreementOf=(choice,all)=>{const top=all[0]?.[1]||0,here=(all.find(([k])=>k===choice)||[0,0])[1];return top>0?here/top:0;};
  const fitFromAgreement=a=>a>=.85?'exact':a>=.5?'good':a>=.2?'loose':'off';
  function nameShape(override){
    const d=renderer?.shapeDescriptor?.();if(!d)return null;
    const c=override||classifyShape(d,state.geo.prim),base=primLabel(state.geo.prim),look=primLabel(c.choice),adj=variantWords().join(' ');
    let name,band;
    let near='';
    if(c.p<.4){band='new';name=(adj?adj+' ':'')+base;near='새 형태 · '+look+' 쪽';}
    else if(c.choice!==state.geo.prim){band='variant';name=(adj?adj+' ':'')+base;near=look+'에 가까움';}
    else if(c.p>=.7&&!adj){band='base';name=base;}
    else{band='variant';name=(adj?adj+' ':'')+base;}
    if(c.variation==='base'&&c.choice===state.geo.prim&&!adj){band='base';}
    /* task layer + fit: Jev's when it answered both layers, else local */
    const lt=localTaskLayer(),jt=c.task&&PRIMS.some(x=>x.id===c.task.choice)?c.task:null;
    const task=jt?{choice:jt.choice,p:jt.p,probs:jt.probs,all:jt.probs.length?jt.probs:lt.all,strength:jt.strength||lt.strength,kind:lt.kind,source:'jev'}:lt;
    const agreement=jt&&c.fit&&typeof c.fit.agreement==='number'?c.fit.agreement:agreementOf(c.choice,task.all),fit=(jt&&c.fit&&FITS.includes(c.fit.level))?c.fit.level:fitFromAgreement(agreement);
    const taskLine=task.choice!==c.choice&&FITS.indexOf(fit)<=1?'할 일엔 '+primLabel(task.choice)+' 쪽':FIT_WORDS[fit];
    /* Under the type rule the shape is not judged, it is derived: type → unit, 걸릴 것 같음 → how many, 하나됨 → how fused, the other
       values → the bends. The chip says exactly that, so the name, the stage and the card cannot disagree. */
    if(ruled()){const g=state.geo,m=state.mood,u=AX_SHAPES.find(x=>x[0]===g.prim),un=u?T(u[1],u[2]):base,n=g.count||1,
        cw=[['뭉침','clustered'],['나란히','in a row'],['쌓임','stacked'],['둘러앉음','in a circle'],['큰 것과 작은 것','one big, some small'],['사슬','chained'],['줄어들며 쌓임','piled, shrinking']][g.arrange|0]||['',''],w=[];
      if(m.weight>.6)w.push(T('눌린','pressed'));if(m.pull>.62)w.push(T('부푼','puffed'));else if(m.pull<.38)w.push(T('잘록한','pinched'));if(m.urgency>.55)w.push(T('기운','leaning'));if(m.tension>.5)w.push(T('혹 난','bumpy'));
      name=(w.length?w.slice(0,2).join(' ')+' ':'')+un+(n>1?T(' '+n+'개 '+cw[0],' ×'+n+' '+cw[1]):'');near='';band='base';
      const line=T(kname(SAVE_KIND)+' 유형',kname(SAVE_KIND)+' type');
      return{name,near,band,ruled:true,choice:c.choice,p:c.p,probs:c.probs,top5:c.top5,source:c.source||'local',model:c.model||'',variation:c.variation||null,task,fit,agreement,taskLine:line,colour:colourOf(c.colour,task.strength),full:name+' · '+line};}
    return{name,near,band,choice:c.choice,p:c.p,probs:c.probs,top5:c.top5,source:c.source||'local',model:c.model||'',variation:c.variation||null,
      task,fit,agreement,taskLine,colour:colourOf(c.colour,task.strength),full:name+(near?' · '+near:'')+' · '+taskLine};
  }
  /* Jev (TypeSafe AI, via AI Gateway) gives the calibrated answer when the site is deployed; the local prototype match shows first
     and stays if Jev can't be reached. */
  const jevCache=new Map();let jevSeq=0,jevOff=false;
  function modifiersNow(){const g=state.geo,a=state.axes;return{twist:g.twist,taper:Math.abs(g.taper-.5)*2,stretch:Math.abs(g.stretch-.5)*2,facet:g.facet,pa:g.pa??.5,pb:g.pb??.5,angularity:a.angularity,irregularity:1-a.regularity,entanglement:a.entanglement,porosity:a.porosity,texture:a.texture,sag:Math.max(0,state.mood.weight-.35),fold:g.fold,flip:g.flip};}
  async function askJev(key,local){
    if(location.protocol==='file:'||jevOff)return null;if(jevCache.has(key))return jevCache.get(key);
    const d=renderer?.shapeDescriptor?.();if(!d)return null;
    const tl=localTaskLayer(),task={text:state.task.trim().slice(0,80),kind:tl.kind,mood:{...state.mood},local:Object.fromEntries(tl.all.slice(0,5))};
    try{const res=await fetch('/api/classify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({built_from:state.geo.prim,modifiers:modifiersNow(),descriptor:{holes:d.holes,parts:d.parts,pca:d.pca,radial:d.radial,compact:d.compact,normalEntropy:d.normalEntropy},local:Object.fromEntries(local.top5||local.probs),task,colour:true,appearance:{material:state.appearance.material}})});
      const data=await res.json().catch(()=>({}));if(!res.ok){if(res.status===502||res.status===503)jevOff=/403|401|503|인증/.test(data.error||'');console.info('Jev:',data.error||res.status);return null;}
      if(!PRIMS.some(x=>x.id===data.choice)||!Array.isArray(data.probs)||typeof data.p!=='number')return null;const t=data.task&&PRIMS.some(x=>x.id===data.task.choice)&&Array.isArray(data.task.probs)?{choice:data.task.choice,p:Number(data.task.p)||0,probs:data.task.probs.filter(x=>Array.isArray(x)&&PRIMS.some(p=>p.id===x[0])),strength:STRENGTHS.includes(data.task.strength)?data.task.strength:null}:null;
      const r={choice:data.choice,p:data.p,probs:data.probs,top5:data.probs,variation:data.variation,task:t,fit:t&&data.fit?{level:data.fit.level,agreement:data.fit.agreement}:null,colour:data.colour&&HUES[data.colour.hue]?{hue:data.colour.hue,lightness:data.colour.lightness,vividness:data.colour.vividness,probs:Array.isArray(data.colour.probs)?data.colour.probs:[]}:null,source:'jev',model:typeof data.model==='string'?data.model:''};jevCache.set(key,r);return r;}catch{return null;}
  }
  function paintFamily(f){FAMILY=f;const el=$('family-chip');if(!el)return;el.dataset.band=f.band;el.dataset.source=f.source;el.querySelector('.fam-label').textContent=f.source==='jev'?(/clef/i.test(f.model||'')?'Clef':'Jev'):'계열';el.querySelector('.fam-name').textContent=f.name;el.querySelector('.fam-p').textContent=f.ruled?'':(f.near?f.near+' ':'')+Math.round(f.p*100)+'%';
    let tk=el.querySelector('.fam-task');if(!tk){tk=document.createElement('span');tk.className='fam-task';el.appendChild(tk);}tk.textContent=f.taskLine||'';tk.dataset.fit=f.fit||'';
    const who=s=>s==='jev'?(/clef/i.test(f.model||'')?'Clef(Cloudflare)':'Jev(TypeSafe AI)'):'브라우저';
    el.title='형태 층 — '+who(f.source)+'가 본 기본 도형: '+f.probs.map(([k,p])=>primLabel(k)+' '+Math.round(p*100)+'%').join(' · ')+
      (f.task?'\n할 일 층 — '+who(f.task.source)+'가 본 이 할 일('+KINDS[f.task.kind]+')에 맞는 도형: '+f.task.probs.map(([k,p])=>primLabel(k)+' '+Math.round(p*100)+'%').join(' · ')+' · '+STRENGTH_WORDS[f.task.strength]:'')+
      (f.fit?'\n함께 — '+FIT_WORDS[f.fit]+' (할 일 순위에서 지금 형태 '+Math.round((f.agreement||0)*100)+'%)':'')+
      (f.colour?'\n색 — '+who(f.colour.source)+'가 고른 '+f.colour.name+' '+f.colour.hex:'');
    if(f.colour){COLOUR=f.colour;syncColour();}}
  /* ---------- Colour controls: the judged colour, and hue / lightness / vividness sliders ----------
     palette 'jev' follows the judged colour as it changes; touching a slider makes it 'own' (kept as is). */
  let colourBusy=false;
  function currentLch(){const a=state.appearance;if(/^#[0-9a-f]{6}$/i.test(a.color||''))return hexLch(a.color);return COLOUR?hexLch(COLOUR.hex):[.72,.11,255];}
  function syncColour(){
    if(colourBusy||!$('colour-row'))return;colourBusy=true;
    try{const a=state.appearance;
      if(a.palette==='jev'&&COLOUR&&(a.color!==COLOUR.hex||a.color2!==(a.pattern==='solid'?'':COLOUR.hex2))){a.color=COLOUR.hex;a.color2=a.pattern==='solid'?'':COLOUR.hex2;invalidate();persist();}
      if(COLOUR){$('colour-swatch').style.background='linear-gradient(135deg,'+COLOUR.hex+','+COLOUR.hex2+')';$('colour-name').textContent=COLOUR.name;
        $('colour-why').textContent=(COLOUR.source==='jev'?(/clef/i.test(FAMILY?.model||'')?'Clef':'Jev')+(flatLook()?'가 할 일과 마음 값을 보고 고른 색':'가 할 일·마음·형태를 함께 보고 고른 색'):'브라우저: 긴장·급함 → 색조, 끌림·무게 → 밝기, 마음 세기 → 선명도')+(COLOUR.probs.length?' ('+COLOUR.probs.map(([k,p])=>(HUES[k]?.[1]||k)+' '+Math.round(p*100)+'%').join(' · ')+')':'');}
      $('colour-use').hidden=a.palette==='jev';
      const[L,C,H]=currentLch(),set=(id,v,txt)=>{const el=$(id);el.value=v;el.style.setProperty('--value',((v-el.min)/(el.max-el.min)*100)+'%');$(id+'-value').textContent=txt;};
      set('colour-h',Math.round(H)%360,HUES[nearestHue(H)][1]);set('colour-l',Math.round(L*100),Math.round(L*100));set('colour-c',Math.round(C/.18*100),Math.round(C/.18*100));
      $('colour-l').style.background='linear-gradient(90deg,'+oklchHex(.35,C,H)+','+oklchHex(.93,C,H)+')';$('colour-c').style.background='linear-gradient(90deg,'+oklchHex(L,0,H)+','+oklchHex(L,.18,H)+')';
    }finally{colourBusy=false;}
  }
  /* the two colour wells: the person's own colours, picked directly. They show what is on the blob now, whatever set it. */
  const wellHex=c=>typeof c==='string'?c.toLowerCase():c&&c.getHexString?'#'+c.getHexString():'#888888';
  function syncWells(){if(!$('colour-a')||!renderer)return;const a=state.appearance,p=renderer.palette(),A=/^#[0-9a-f]{6}$/i.test(a.color||'')?a.color.toLowerCase():wellHex(p[0]),B=/^#[0-9a-f]{6}$/i.test(a.color2||'')?a.color2.toLowerCase():wellHex(p[1]);
    if(document.activeElement!==$('colour-a'))$('colour-a').value=A;if(document.activeElement!==$('colour-b'))$('colour-b').value=B;$('colour-b-wrap').hidden=a.pattern==='solid';}
  function createColourControls(){
    if(!$('colour-row'))return;
    const fromWells=()=>{const a=state.appearance;a.palette='own';a.color=$('colour-a').value.toLowerCase();a.color2=a.pattern==='solid'?'':$('colour-b').value.toLowerCase();syncAppearance();invalidate();persist();};
    for(const id of['colour-a','colour-b']){$(id).addEventListener('input',fromWells);$(id).addEventListener('change',()=>changed());}
    $('colour-h').style.background='linear-gradient(90deg,'+Array.from({length:13},(_,i)=>oklchHex(.72,.13,i*30)).join(',')+')';
    const fromSliders=()=>{const H=Number($('colour-h').value),L=Number($('colour-l').value)/100,C=Number($('colour-c').value)/100*.18,a=state.appearance;
      a.palette='own';a.color=oklchHex(L,C,H);a.color2=a.pattern==='solid'?'':secondColour(L,C,H);syncAppearance();changed();};
    for(const id of['colour-h','colour-l','colour-c'])$(id).addEventListener('input',fromSliders);
    $('colour-use').addEventListener('click',()=>{state.appearance.palette='jev';syncAppearance();changed();});
    /* other palettes drop a picked colour so they show; 'own' keeps the sliders' colour */
    for(const b of document.querySelectorAll('#appearance-palette [data-value]'))b.addEventListener('click',()=>{const a=state.appearance,v=b.dataset.value;
      if(v==='own'){if(!a.color){const[L,C,H]=currentLch();a.color=oklchHex(L,C,H);a.color2=secondColour(L,C,H);}}else if(v!=='jev'){a.color='';a.color2='';}
      syncAppearance();changed();});
  }
  function syncFamily(){clearTimeout(familyTimer);const seq=++jevSeq;familyTimer=setTimeout(async()=>{const f=nameShape();if(!f)return;paintFamily(f);await new Promise(r=>setTimeout(r,650));if(seq!==jevSeq)return;
    const key=renderer.geometryKey+'|'+JSON.stringify(modifiersNow())+'|'+taskKey()+'|'+state.appearance.material;const j=await askJev(key,f);if(j&&seq===jevSeq){const jf=nameShape(j);if(jf)paintFamily(jf);}},260);}
  const familyKey=()=>renderer.geometryKey+'|'+taskKey()+'|'+state.appearance.material;
  /* ---------- Jev for the looks without 3D ----------
     In the gradient look nothing of the old shape model is asked or read (no base shape, no geometry summary, no material).
     Jev is asked about the look's own picture, straight from the task: its text, its type and the five felt values →
     the arrangement of the dots, the shape of one dot, how far apart they sit, how far the colours spread, and the colour.
     Until it answers (or when it can't be reached) the renderer reads the same things from the five values alone (tmGradRead). */
  const GRAD_KO={core:['치우친 핵','off-centre'],nested:['겹겹','nested'],tail:['꼬리','tail'],pill:['알약','capsule'],flat:['납작','flat'],two:['두 점','two dots'],round:['원','round'],oval:['타원','oval'],drop:['물방울','drop'],square:['둥근 네모','soft square'],triangle:['둥근 세모','soft triangle']};
  const jevLookCache=new Map();let jevLookSeq=0,lookJevKey='',lookJevTimer=null,lookAutoShown='';
  const flatLook=()=>window.TMLook&&TMLook.get().look==='gradient'?'gradient':'';
  const moodStrength=()=>{const m=state.mood,dev=MOOD.reduce((a,d)=>a+Math.abs(m[d.key]-.5)*2,0)/MOOD.length,ar=Math.max(m.tension,m.urgency,m.weight,1-m.pull);return STRENGTHS[Math.min(3,Math.floor((.55*dev+.45*ar)*4))];};
  async function askJevLook(look,key){
    if(location.protocol==='file:'||jevOff)return null;if(jevLookCache.has(key))return jevLookCache.get(key);
    try{const res=await fetch('/api/classify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({look,task:{text:state.task.trim().slice(0,80),kind:kindNow(),mood:{...state.mood}},colour:true})});
      const data=await res.json().catch(()=>({}));if(!res.ok){if(res.status===502||res.status===503)jevOff=/403|401|503|인증/.test(data.error||'');console.info('Jev:',data.error||res.status);return null;}
      const L=data.look;if(!L||L.id!==look||!GRAD_KO[L.comp])return null;
      const r={read:{comp:L.comp,dot:GRAD_KO[L.dot]?L.dot:'',apart:typeof L.apart==='number'?L.apart:null,colours:typeof L.colours==='number'?L.colours:null,...Object.fromEntries(['flow','link','haze'].filter(k=>typeof L[k]==='number').map(k=>[k,L[k]]))},probs:Array.isArray(L.compProbs)?L.compProbs:[],dotProbs:Array.isArray(L.dotProbs)?L.dotProbs:[],
        colour:data.colour&&HUES[data.colour.hue]?{hue:data.colour.hue,lightness:data.colour.lightness,vividness:data.colour.vividness,probs:Array.isArray(data.colour.probs)?data.colour.probs:[]}:null,model:typeof data.model==='string'?data.model:''};
      jevLookCache.set(key,r);return r;}catch{return null;}
  }
  /* the chip under the stage and the "by task" chips say what was read, and who read it */
  function paintLookRead(j){const el=$('family-chip'),g=renderer&&renderer.gradInfo;if(!el||!g)return;
    const jr=state.appearance.lookJ&&state.appearance.lookJ.gradient,by=jr&&jr.key===taskKey(),rd=by?jr:g.read,who=by?(/clef/i.test(j?.model||'')?'Clef':'Jev'):T('마음 값','felt values');
    el.dataset.band='base';el.dataset.source=by?'jev':'local';el.querySelector('.fam-label').textContent=who;el.querySelector('.fam-name').textContent=tx(GRAD_KO[rd.comp]||GRAD_KO.core)+' · '+tx(GRAD_KO[rd.dot]||GRAD_KO.round);
    el.querySelector('.fam-p').textContent=j&&j.probs[0]?Math.round(j.probs[0][1]*100)+'%':'';const tk=el.querySelector('.fam-task');if(tk)tk.textContent='';
    el.title=by?T('제브가 할 일과 마음 값을 읽고 고른 짜임과 점 모양이에요.','Jev read the task and its felt values and picked this arrangement and dot shape.')+(j&&j.probs.length?'\n'+j.probs.map(([k,p])=>tx(GRAD_KO[k]||[k,k])+' '+Math.round(p*100)+'%').join(' · '):''):T('제브의 답이 오기 전이에요. 마음 값 다섯 개만으로 고른 짜임과 점 모양이에요.','Jev has not answered yet: picked from the five felt values alone.');
    syncLookAuto(true);}
  function syncLookAuto(force){const g=renderer&&renderer.gradInfo;if(!g||!flatLook())return;const k=g.comp+'|'+g.dot+'|'+(window.TMLang?TMLang.get():'');if(!force&&k===lookAutoShown)return;lookAutoShown=k;
    for(const b of document.querySelectorAll('#look-sliders [data-auto]')){const id=b.dataset.auto==='comp'?['core','nested','tail','pill','flat','two'][g.comp-1]:['round','oval','drop','square','triangle'][g.dot-1];b.textContent=b.dataset.base+(b.getAttribute('aria-pressed')==='true'&&GRAD_KO[id]?' · '+tx(GRAD_KO[id]):'');}}
  function checkLookJev(){const lk=flatLook(),key=lk+'|'+taskKey();if(key===lookJevKey){syncLookAuto();return;}lookJevKey=key;const seq=++jevLookSeq;
    const a=state.appearance,old=a.lookJ&&a.lookJ[lk];if(old&&old.key!==taskKey()){a.lookJ=null;invalidate();}
    COLOUR=colourOf(null,moodStrength());syncColour();paintLookRead(null);
    clearTimeout(lookJevTimer);lookJevTimer=setTimeout(async()=>{const j=await askJevLook(lk,key);if(!j||seq!==jevLookSeq)return;
      state.appearance.lookJ={[lk]:{...j.read,key:taskKey()}};if(j.colour){COLOUR=colourOf(j.colour,moodStrength());syncColour();}
      invalidate();persist();requestAnimationFrame(()=>paintLookRead(j));},700);}
  /* ===== gradient look: the dots are moved by hand on the stage (Hesse 2026-12-09: "드래그해서 움직여서 조정하는 식") =====
     The picture starts as the one worked out from the task. The first real change (a drag, a colour, a dot added or removed) turns
     it into the person's own dots, state.appearance.gradDots: for each dot x y (centre, in dot-space units, y up), r (size), s (blur),
     c (colour), plus dx dy a f carried over from the arrangement. They are saved with the shape, so the record, the app and the device
     draw the same picture. "과업 따라 다시" drops them and the picture follows the task again. Sliders in the look panel that are
     about the whole picture (grain, flow, sprayed edge, bleed inside a dot) still apply. */
  const GE={sel:null,drag:null,svg:null,bar:null,sig:''};
  const GRAD_SETS=[['#ff7bca','#8a6cff','#49cfd0'],['#ffd27a','#ff7a59','#7a3cff'],['#f6f1c9','#8fd3a8','#1f6f8b'],['#ffe1ef','#ff5f8f','#3b1f6b'],['#cfe9ff','#5b8cff','#1b1464'],['#fff3b0','#ffa24c','#d7263d'],['#e8f7ee','#3ddc97','#0b3954'],['#f3e8ff','#c77dff','#240046'],['#ffe5d9','#f28482','#355070'],['#e0fbfc','#98c1d9','#293241'],['#fdf0d5','#c1121f','#003049'],['#d8f3dc','#74c69d','#1b4332']];
  const gradDots=()=>Array.isArray(state.appearance.gradDots)&&state.appearance.gradDots.length?state.appearance.gradDots:null;
  const gradCur=()=>gradDots()||(renderer&&renderer.gradLayout&&renderer.gradLayout())||[];
  function gradTake(){let D=gradDots();if(D)return D;const L=renderer&&renderer.gradLayout&&renderer.gradLayout();if(!L||!L.length)return null;state.appearance.gradDots=D=L.map(d=>({...d}));return D;}
  function gradGeo(){const r=$('matter').getBoundingClientRect(),z=renderer&&renderer.gradDisc?renderer.gradDisc[2]:.255;return{W:r.width,H:r.height,k:z*r.height,left:r.left,top:r.top};}
  const gradXY=(d,g)=>[g.W/2+d.x*g.k,g.H/2-d.y*g.k];
  const gradMix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  /* what is under the pointer: the selected dot's two handles first, then the front-most dot that holds the point */
  function gradHit(D,g,px,py){const sd=GE.sel!=null&&D[GE.sel];
    if(sd){const[X,Y]=gradXY(sd,g),rx=sd.r*(sd.a||1)*g.k,ry=sd.r*g.k,sk=sd.s*g.k;if(Math.hypot(px-(X+rx),py-Y)<13)return{i:GE.sel,part:'size'};if(Math.hypot(px-X,py-(Y-ry-Math.max(sk,14)))<13)return{i:GE.sel,part:'blur'};}
    const inside=i=>{const d=D[i],[X,Y]=gradXY(d,g),rx=Math.max(d.r*(d.a||1)*g.k,16),ry=Math.max(d.r*g.k,16);return ((px-X)/rx)**2+((py-Y)/ry)**2<=1;};
    for(let i=D.length-1;i>=0;i--)if(inside(i))return{i,part:'move',under:Array.from({length:i},(_,j)=>i-1-j).find(inside)};
    return null;}
  function gradInit(){if(GE.svg)return;const shell=$('canvas-shell');
    const svg=GE.svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='grad-edit';svg.setAttribute('aria-hidden','true');shell.append(svg);
    const bar=GE.bar=document.createElement('div');bar.id='grad-bar';bar.hidden=true;
    bar.innerHTML=`<div class="gb-row"><div class="gb-dots" role="group"></div><span class="gb-sep"></span><label class="gb-btn gb-col"><input type="color" id="gb-colour"><span></span></label><button type="button" class="gb-btn" data-g="up"></button><button type="button" class="gb-btn" data-g="down"></button><button type="button" class="gb-btn" data-g="del"></button><span class="gb-sep"></span><button type="button" class="gb-btn" data-g="auto"></button></div><div class="gb-row gb-sets" role="group"></div><p class="gb-hint"></p>`;
    shell.append(bar);
    for(const st of GRAD_SETS){const b=document.createElement('button');b.type='button';b.className='gb-set';b.style.background=`linear-gradient(90deg,${st.join(',')})`;b.addEventListener('click',()=>{const D=gradTake();if(!D)return;const n=D.length;D.forEach((d,i)=>{const t=n>1?i/(n-1)*2:1;d.c=t<=1?gradMix(st[0],st[1],t):gradMix(st[1],st[2],t-1);delete d.c2;});changed();gradSync(true);});bar.querySelector('.gb-sets').append(b);}
    bar.addEventListener('click',e=>{const b=e.target.closest('[data-g],[data-dot]');if(!b)return;
      if(b.dataset.dot!=null){if(b.dataset.dot==='+'){const D=gradTake();if(!D||D.length>=6)return;const f=D[D.length-1],st=GRAD_SETS[D.length%GRAD_SETS.length];D.push({x:Math.round((f.x+.32)*1e3)/1e3,y:Math.round((f.y+.26)*1e3)/1e3,r:.3,s:.1,c:st[1],dx:0,dy:0,a:1,f:0});GE.sel=D.length-1;changed();}else GE.sel=+b.dataset.dot;return gradSync(true);}
      const k=b.dataset.g;if(k==='auto'){delete state.appearance.gradDots;GE.sel=null;changed();return gradSync(true);}
      const D=gradTake(),i=GE.sel;if(!D||i==null||!D[i])return;
      if(k==='del'){if(D.length<2)return;D.splice(i,1);GE.sel=Math.min(i,D.length-1);}
      else{const j=k==='up'?i+1:i-1;if(j<0||j>=D.length)return;[D[i],D[j]]=[D[j],D[i]];GE.sel=j;}
      changed();gradSync(true);});
    const ci=bar.querySelector('#gb-colour');ci.addEventListener('input',()=>{const D=gradTake(),d=D&&D[GE.sel];if(!d)return;d.c=ci.value.toLowerCase();delete d.c2;invalidate();gradSync(true);});ci.addEventListener('change',()=>changed());
    svg.addEventListener('pointerdown',e=>{if(e.button)return;const g=gradGeo(),px=e.clientX-g.left,py=e.clientY-g.top,h=gradHit(gradCur(),g,px,py);
      if(!h){GE.sel=null;return gradSync(true);}
      GE.drag={part:h.part,x:px,y:py,moved:false,again:h.part==='move'&&GE.sel===h.i,under:h.under};GE.sel=h.i;svg.setPointerCapture(e.pointerId);e.preventDefault();gradSync(true);});
    svg.addEventListener('pointermove',e=>{const dr=GE.drag,g=gradGeo(),px=e.clientX-g.left,py=e.clientY-g.top;
      if(!dr){const h=gradHit(gradCur(),g,px,py);svg.style.cursor=h?(h.part==='move'?'grab':h.part==='size'?'ew-resize':'ns-resize'):'default';return;}
      if(!dr.moved&&Math.hypot(px-dr.x,py-dr.y)<3)return;dr.moved=true;const D=gradTake(),d=D&&D[GE.sel];if(!d)return;const r3=v=>Math.round(v*1e3)/1e3,[X,Y]=gradXY(d,g);
      if(dr.part==='move'){d.x=r3(clamp(d.x+(px-dr.x)/g.k,-2.2,2.2));d.y=r3(clamp(d.y-(py-dr.y)/g.k,-2.2,2.2));dr.x=px;dr.y=py;}
      else if(dr.part==='size')d.r=r3(clamp(Math.hypot(px-X,py-Y)/g.k/(Math.abs(px-X)>Math.abs(py-Y)?d.a||1:1),.06,1.7));
      else d.s=r3(clamp((Y-py)/g.k-d.r,.004,1.2));
      invalidate();gradSync(true);});
    const end=()=>{const dr=GE.drag;if(!dr)return;GE.drag=null;if(dr.moved)changed();else if(dr.again&&dr.under!=null)GE.sel=dr.under;gradSync(true);};
    svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
    addEventListener('resize',()=>gradSync(true));}
  /* draw the handles and the bar for the picture as it stands */
  function gradSync(force){const on=!!flatLook()&&!IS_QA&&!!renderer;if(!on){if(GE.svg){GE.svg.style.display='none';GE.bar.hidden=true;}return;}
    gradInit();const D=gradCur(),g=gradGeo(),mine=!!gradDots();if(GE.sel!=null&&!D[GE.sel])GE.sel=null;
    const sig=JSON.stringify([D,GE.sel,g.W,g.H,g.k,mine,window.TMLang?TMLang.get():'']);if(!force&&sig===GE.sig)return;GE.sig=sig;
    GE.svg.style.display='';GE.bar.hidden=false;GE.svg.setAttribute('viewBox',`0 0 ${g.W} ${g.H}`);let h='';
    D.forEach((d,i)=>{const[X,Y]=gradXY(d,g),rx=d.r*(d.a||1)*g.k,ry=d.r*g.k,sel=i===GE.sel;
      if(sel){const sk=d.s*g.k,by=Y-ry-Math.max(sk,14);h+=`<ellipse class="ge-blur" cx="${X}" cy="${Y}" rx="${rx+sk}" ry="${ry+sk}"/><ellipse class="ge-ring" cx="${X}" cy="${Y}" rx="${rx}" ry="${ry}"/><line class="ge-stem" x1="${X}" y1="${Y-ry}" x2="${X}" y2="${by}"/><circle class="ge-h" cx="${X+rx}" cy="${Y}" r="7"/><circle class="ge-h ge-hb" cx="${X}" cy="${by}" r="6"/>`;}
      h+=`<circle class="ge-pip${sel?' on':''}" cx="${X}" cy="${Y}" r="${sel?6:4.5}" fill="${d.c}"/>`;});
    GE.svg.innerHTML=h;
    const box=GE.bar.querySelector('.gb-dots');box.innerHTML=D.map((d,i)=>`<button type="button" class="gb-dot" data-dot="${i}" aria-pressed="${i===GE.sel}" style="--c:${d.c}" aria-label="${T('점','Dot')} ${i+1}"></button>`).join('')+(D.length<6?`<button type="button" class="gb-dot gb-add" data-dot="+" aria-label="${T('점 더하기','Add a dot')}">+</button>`:'');
    const has=GE.sel!=null,sd=has?D[GE.sel]:null,q=k=>GE.bar.querySelector(`[data-g="${k}"]`);GE.bar.dataset.sel=has?'1':'0';
    const ci=GE.bar.querySelector('#gb-colour');if(sd&&document.activeElement!==ci)ci.value=sd.c;GE.bar.querySelector('.gb-col span').textContent=T('색','Colour');
    q('up').textContent=T('앞으로','Forward');q('down').textContent=T('뒤로','Back');q('del').textContent=T('지우기','Remove');q('auto').textContent=T('과업 따라 다시','Follow the task again');q('auto').hidden=!mine;
    q('up').disabled=!has||GE.sel>=D.length-1;q('down').disabled=!has||GE.sel<=0;q('del').disabled=!has||D.length<2;
    GE.bar.querySelector('.gb-hint').textContent=has?T('가운데를 끌면 옮겨지고, 오른쪽 손잡이는 크기, 위쪽 손잡이는 흐림이에요.','Drag the middle to move it; the right handle is its size, the top handle its blur.'):T('점을 눌러 고르고, 끌어서 옮기세요. 아래 띠를 누르면 점들의 색이 한꺼번에 바뀌어요.','Tap a dot to pick it, drag to move it. A strip below recolours all the dots at once.');}
  /* a few numbers that sum the picture up, saved beside the record: what is linked with the asked values later (not the raw coordinates) */
  function gradSummary(){if(!flatLook()||!renderer)return null;const D=gradCur();if(!D.length)return null;const n=D.length,r2=v=>Math.round(v*100)/100,f=D[n-1];
    let sp=0,c=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){sp+=Math.hypot(D[i].x-D[j].x,D[i].y-D[j].y);c++;}
    const hue=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),M=Math.max(...v),m=Math.min(...v),d=M-m;if(d<.04)return null;const k=M===v[0]?((v[1]-v[2])/d)%6:M===v[1]?(v[2]-v[0])/d+2:(v[0]-v[1])/d+4;return (k*60+360)%360;},hs=D.map(d=>hue(d.c)).filter(v=>v!=null);
    let hd=0;for(const a of hs)for(const b of hs)hd=Math.max(hd,Math.min(Math.abs(a-b),360-Math.abs(a-b)));
    return{dots:n,spread:r2(c?sp/c:0),front:r2(f.r),off:r2(Math.hypot(f.x,f.y)),dir:Math.round(Math.atan2(f.y,f.x)*180/Math.PI),blur:r2(D.reduce((a,d)=>a+d.s,0)/n),colours:new Set(D.map(d=>d.c)).size,hues:Math.round(hd),byHand:!!gradDots()};}
  function checkFamily(){if(!renderer||previewing)return;gradSync();if(flatLook())return checkLookJev();lookJevKey='';const k=familyKey();if(k!==lastFamilyKey){lastFamilyKey=k;syncFamily();}}
  function oldSyncFamily(){clearTimeout(familyTimer);familyTimer=setTimeout(()=>{const f=nameShape();if(!f)return;FAMILY=f;const el=$('family-chip');if(!el)return;
    el.dataset.band=f.band;el.querySelector('.fam-name').textContent=f.name;el.querySelector('.fam-p').textContent=f.ruled?'':(f.near?f.near+' ':'')+Math.round(f.p*100)+'%';
    el.title='어느 기본 도형으로 보이는지: '+f.probs.map(([k,p])=>primLabel(k)+' '+Math.round(p*100)+'%').join(' · ');},260);}

  /* ---------- Account (Clerk sign-in, Neon Postgres) ----------
     Signed in, what is saved here also goes to the account: each record (the server makes or refreshes its task too, so /tasks,
     /planner and /device draw it without this browser) and the base shape picked per task type. Signed out, everything stays
     in this browser as before. Records made before signing in are not moved by themselves; saving one again sends it. */
  const ACCOUNT={auth:false,db:false,clerk:null,user:null,busy:0};
  const signedIn=()=>!!(ACCOUNT.user&&ACCOUNT.db);
  async function acct(path,method,body){let t=null;try{t=await ACCOUNT.clerk?.session?.getToken?.();}catch{}if(!t||!ACCOUNT.db)return null;
    const r=await fetch(path,{method,headers:{Authorization:'Bearer '+t,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}),d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(d.error||r.status);return d;}
  function paintAccount(){const st=$('save-status'),box=$('account');
    if(box){box.replaceChildren();box.hidden=!ACCOUNT.auth;
      if(ACCOUNT.auth&&ACCOUNT.user){const m=document.createElement('span');m.className='account-mount';box.appendChild(m);try{ACCOUNT.clerk.mountUserButton(m);}catch{}}
      else if(ACCOUNT.auth){const b=document.createElement('button');b.type='button';b.className='button secondary';b.id='account-in';b.textContent=T('로그인','Sign in');b.addEventListener('click',()=>ACCOUNT.clerk.openSignIn({}));box.appendChild(b);}}
    if(st)st.textContent=signedIn()?(ACCOUNT.busy?T('계정과 맞추는 중…','Syncing with your account…'):T('계정에 저장 · 앱과 기기에서도 보여요','Saved to your account · shows in the app and on the device')):ACCOUNT.auth?T('이 브라우저에만 저장 · 로그인하면 계정에 저장','Saved only in this browser · sign in to save to your account'):T('이 브라우저에 자동 저장','Saved in this browser automatically');}
  const cloudRec=r=>({id:r.id,task:r.task,kind:r.kind,...(r.sub?{sub:r.sub}:{}),at:r.at,base:r.base,final:r.final,family:r.family,axis:r.axis,shape:r.shape,touched:r.touched,thumb:r.thumb});
  async function pushRecord(r){if(!signedIn())return false;try{await acct('/api/records','POST',{record:cloudRec(r)});return true;}catch(e){toast(T('계정에 저장하지 못했어요(이 브라우저에는 남아 있어요): ','Could not save to your account (it is still in this browser): ')+e.message);return false;}}
  /* going back to the app waits for the account (a few seconds at most), so the task is there when /tasks opens */
  const pushed=r=>Promise.race([pushRecord(r),new Promise(z=>setTimeout(z,4000))]);
  async function dropRecord(id){if(!signedIn())return;try{await acct('/api/records?id='+encodeURIComponent(id),'DELETE');}catch{}}
  {let mapPushTimer=null;if(window.TMBlob)TMBlob.mapPusher=prefs=>{clearTimeout(mapPushTimer);mapPushTimer=setTimeout(()=>{if(signedIn()&&prefs&&prefs.map)acct('/api/planner','POST',{prefs:{map:prefs.map}}).catch(()=>{});},900);};}
  if(window.TMTypes)TMTypes.pusher=prefs=>{if(signedIn()&&prefs&&prefs.types)acct('/api/planner','POST',{prefs:{types:prefs.types}}).catch(()=>{});};
  function pushPicks(){if(!signedIn())return;acct('/api/planner','POST',{prefs:{shapes:Object.fromEntries(Object.entries(AX_PICK).filter(([k])=>axisPicked(k)))}}).catch(()=>{});}
  async function pullAccount(){if(!signedIn())return;ACCOUNT.busy++;paintAccount();
    try{const [recs,pf]=await Promise.all([acct('/api/records','GET'),acct('/api/planner?prefs=1','GET')]);
      /* records made elsewhere come in; one saved later there replaces this browser's copy */
      let n=0;for(const r of (recs?.records||[]).filter(validRecord)){const i=RECORDS.findIndex(x=>x.id===r.id);
        if(i<0){if(!RECORDS.some(x=>x.task===r.task)){RECORDS.push(r);n++;}}else if((r.at||0)>(RECORDS[i].at||0)){RECORDS[i]={...RECORDS[i],...r};n++;}}
      if(n){RECORDS.sort((a,b)=>(b.at||0)-(a.at||0));RECORDS=RECORDS.slice(0,REC_MAX);saveRecords();renderRecords();}
      /* base shapes: the account's picks win; picks made here that the account lacks go up */
      const cloud=pf?.prefs?.shapes&&typeof pf.prefs.shapes==='object'?pf.prefs.shapes:{},mine=Object.keys(AX_PICK).some(k=>axisPicked(k)&&!cloud[k]),merged={...AX_PICK,...cloud};
      if(JSON.stringify(merged)!==JSON.stringify(AX_PICK)){AX_PICK=merged;try{localStorage.setItem(AX_KEY,JSON.stringify(AX_PICK));}catch{}paintAxisShapes();setTimeout(backfillChips,300);}
      if(mine)pushPicks();
      /* the person's task types: the newer list wins (TMTypes.merge sends this browser's up when it is the newer) */
      if(window.TMTypes)TMTypes.merge(pf?.prefs?.types);
      /* the table from feelings to shape factors: the newer one stands; this browser's goes up when it is the newer */
      if(window.TMBlob&&TMBlob.mergeMap){const mine=TMBlob.mapState(),theirs=pf?.prefs?.map;if(!TMBlob.mergeMap(theirs)&&mine.at>((theirs&&theirs.at)||0))acct('/api/planner','POST',{prefs:{map:mine}}).catch(()=>{});}
    }catch(e){toast(T('계정 기록을 불러오지 못했어요: ','Could not load your account records: ')+e.message);}
    finally{ACCOUNT.busy--;paintAccount();}}
  /* ---- the example person (TMBlob.persona in task-blob.js) ----
     Put into this browser's records and, signed in, into the account (records, the tasks made from them with their progress, and
     the base shape picks), so the app and the device have a full set to show. Only adds: nothing that is there is removed. */
  async function seedPersona(){const P=window.TMBlob&&TMBlob.persona,btn=$('records-persona');if(!P||typeof MatterRenderer!=='function')return toast(T('지금은 넣을 수 없어요.','Cannot add it right now.'));btn.disabled=true;
    try{AX_PICK={...AX_PICK,...P.shapes};try{localStorage.setItem(AX_KEY,JSON.stringify(AX_PICK));}catch{}TMBlob.setPicks(AX_PICK);
      /* each one is drawn by a renderer of its own, off the page, so what is on the stage is left alone */
      const all=Object.fromEntries(TOUCH_KEYS.map(k=>[k,true])),made=[],nm=t=>t.name,L=new MatterRenderer(document.createElement('canvas'),{}),cv=document.createElement('canvas');cv.width=cv.height=128;
      L.setMotion(false);L.setTime(0);L.quality=40;L.setSize(176,176,1);L.setRotation(.28,-.12,0);
      const B=P.behaviour();
      for(const t of B.tasks){const A=t.lab,fin={mood:cleanMood(A.mood),axes:cleanAxes(A.axes),geo:cleanGeo({...BASE_GEO,...A.geo}),appearance:cleanAppearance({...DEFAULT_APPEARANCE,...A.appearance})},{kind,base,picked,kept,...deform}=A.axis;
        L.setAxes(axesFor(fin));L.setAppearance(fin.appearance);L.render();cv.getContext('2d').drawImage(L.canvas,0,0,L.canvas.width,L.canvas.height,0,0,128,128);
        made.push({id:t.from,task:nm(t),kind:t.axis,at:t.at,base:JSON.parse(JSON.stringify(fin)),final:fin,axis:{kind,base,picked,kept,deform},touched:all,thumb:cv.toDataURL('image/jpeg',.82)});}
      L.destroy();applyAxisShape('all');syncUI();invalidate();
      RECORDS=[...made,...RECORDS.filter(r=>!made.some(m=>m.id===r.id))].sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,REC_MAX);saveRecords();renderRecords();
      if(signedIn()){await acct('/api/records','POST',{records:made.map(cloudRec)});
        /* what this person did comes along: the days' check-ins as rows of their own, and the starts in the app's saved state.
           The state that is there is kept and added to (its own log entries stay; stage and day only go up). */
        const cur=(await acct('/api/planner','GET'))||{},own=cur.state&&typeof cur.state==='object'?cur.state:{},st=B.state,
          log=[...(Array.isArray(own.log)?own.log.filter(e=>e&&!String(e.id).startsWith('m_Lpersona-')):[]),...st.log].sort((a,b)=>a.at-b.at).slice(-90),
          axes=[...new Set([...(Array.isArray(own.axes)?own.axes:[]),...st.axes])],sameAxes=Array.isArray(own.axes)&&own.axes.length===axes.length,
          state={...own,stage:Math.max(own.stage||1,st.stage),day:Math.max(own.day||1,st.day),accHist:(own.accHist||[]).length>st.accHist.length?own.accHist:st.accHist,streak:Math.max(own.streak||0,st.streak),
            records:Math.max(own.records||0,st.records),log,axes,...(sameAxes?{}:{ai:axes.length===st.axes.length?st.ai:Object.fromEntries(axes.map(a=>[a,1/axes.length])),ang:null,bal:null,dot:null})};
        if(!own.screen)state.screen='am';
        await acct('/api/planner','POST',{prefs:{shapes:Object.fromEntries(Object.entries(AX_PICK).filter(([k])=>axisPicked(k)))},tasks:B.tasks.map(({en,proj,...t})=>t),state,checkins:B.checkins});
        toast(T('예시 사람 '+P.name.ko+'의 할 일 '+made.length+'개와 '+P.days.length+'일 치 체크인·수행 기록을 계정에 넣었어요. 앱과 기기에서 보여요.','Added the example person '+P.name.en+': '+made.length+' tasks and '+P.days.length+' days of check-ins and starts. They show in the app and on the device.'),5200);}
      else toast(T('예시 사람 '+P.name.ko+'의 할 일 '+made.length+'개를 이 브라우저에 넣었어요.','Added '+made.length+' tasks of the example person '+P.name.en+' to this browser.'),5200);
    }catch(e){toast(T('넣지 못했어요: ','Could not add it: ')+e.message);}finally{btn.disabled=false;}}
  /* every record this person made, gone: this browser's and, signed in, the account's (with the tasks that came from them) */
  let CLEAR_ARM=0;
  async function clearRecords(){const b=$('records-clear');
    if(Date.now()>CLEAR_ARM){CLEAR_ARM=Date.now()+5000;b.textContent=T('한 번 더 누르면 모두 지워요','Press again to remove all');b.classList.add('is-armed');setTimeout(()=>{if(Date.now()>=CLEAR_ARM){b.textContent=T('모두 지우기','Remove all');b.classList.remove('is-armed');}},5100);return;}
    CLEAR_ARM=0;b.textContent=T('모두 지우기','Remove all');b.classList.remove('is-armed');const n=RECORDS.length;RECORDS=[];REC_EDIT=null;saveRecords();renderRecords();
    try{const d=signedIn()?await acct('/api/records?all=1','DELETE'):null;
      toast(d?T('계정의 기록 '+d.records+'개와 거기서 만든 할 일 '+d.tasks+'개를 지웠어요.','Removed '+d.records+' records and the '+d.tasks+' tasks made from them from your account.'):T('이 브라우저의 기록 '+n+'개를 지웠어요.','Removed '+n+' records from this browser.'),5200);
    }catch(e){toast(T('계정에서는 지우지 못했어요: ','Could not remove them from your account: ')+e.message);}}
  function loadScript(src,attrs={}){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.async=true;s.crossOrigin='anonymous';for(const[k,v]of Object.entries(attrs))s.setAttribute(k,v);s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
  async function initAccount(){paintAccount();
    if(location.protocol==='file:'||IS_QA)return;
    try{const cfg=await (await fetch('/api/config')).json().catch(()=>({}));ACCOUNT.auth=!!cfg.auth;ACCOUNT.db=!!cfg.db;
      if(!ACCOUNT.auth||!cfg.clerkPublishableKey){paintAccount();return;}
      const pk=cfg.clerkPublishableKey,host=atob(pk.split('_')[2]||'').replace(/\$$/,'');if(!/^[a-z0-9.-]+$/i.test(host))throw new Error('Clerk host');
      /* Clerk Core 3: the UI bundle (@clerk/ui@1) loads first, then the SDK (@clerk/clerk-js@6), and load() is handed the UI constructor. */
      if(!window.Clerk){await loadScript('https://'+host+'/npm/@clerk/ui@1/dist/ui.browser.js');await loadScript('https://'+host+'/npm/@clerk/clerk-js@6/dist/clerk.browser.js',{'data-clerk-publishable-key':pk});}
      const C=window.Clerk;if(!C)throw new Error('Clerk');if(!C.loaded)await C.load({ui:{ClerkUI:window.__internal_ClerkUICtor}});
      ACCOUNT.clerk=C;ACCOUNT.user=C.user||null;paintAccount();if(ACCOUNT.user)pullAccount();
      C.addListener(({user})=>{const was=ACCOUNT.user?.id,now=user?.id;ACCOUNT.user=user||null;paintAccount();if(now&&now!==was)pullAccount();});
    }catch(e){console.info('account:',e.message);ACCOUNT.auth=false;paintAccount();}
  }

  /* ---------- Final save: record (data) / image / JSON ---------- */
  function baseFor(text){if(AUTO.base&&AUTO.base.task===text)return AUTO.base.form;const keep=snapshot(),h=heuristicForm(text);state.appearance={...state.appearance,color:'',color2:''};state.mood=h.mood;state.geo={...BASE_GEO,prim:h.prim};suggestFromMood(true);suggestLook(true);state.appearance.blur=h.blur;const b=snapshot();Object.assign(state,keep);return b;}
  function openSave(){const t=state.task.trim()||'이름 없는 과업',f=flatLook()?null:(FAMILY||nameShape());{if(!KIND_SET){const prev=RECORDS.find(r=>r.task===t);if(prev){const p=placeOfRec(prev);SAVE_KIND=p.axis;SAVE_SUB=p.sub;}else{const g=guessSub(t);SAVE_KIND=g?g.axis:guessKind(t);SAVE_SUB=g?g.id:null;}}paintGuess();}$('save-task').textContent=t+(f?'  ·  '+f.full+' '+Math.round(f.p*100)+'%':'');$('save-thumb').src=grabThumb(192);$('save-dialog').showModal?$('save-dialog').showModal():$('save-dialog').setAttribute('open','');}
  function closeSave(){const d=$('save-dialog');d.close?d.close():d.removeAttribute('open');}
  function confirmSave(){
    const text=state.task.trim()||'이름 없는 과업',done=[];let sent=null;
    if($('save-record').checked){const rec={id:(Date.now().toString(36)+Math.random().toString(36).slice(2,8)).replace(/[^a-z0-9]/g,''),task:text,kind:SAVE_KIND,...(SAVE_SUB?{sub:SAVE_SUB}:{}),at:Date.now(),base:JSON.parse(JSON.stringify(baseFor(text))),final:snapshot(),axis:axisRecord(),...(ruled()?{shape:shapeLayer()}:{}),...(gradSummary()?{grad:gradSummary()}:{}),touched:Object.fromEntries(TOUCH_KEYS.map(k=>[k,!!TOUCH[k]||!(GUESSED&&AUTO.base&&AUTO.base.task===text)])),thumb:grabThumb(128),family:(()=>{const f=FAMILY||nameShape();return f?{name:f.full,choice:f.choice,p:Math.round(f.p*100)/100,source:f.source}:null;})()};
      const i=RECORDS.findIndex(r=>r.task===text);if(i>=0){rec.id=RECORDS[i].id;RECORDS.splice(i,1);}RECORDS.unshift(rec);sent=pushed(rec);makeChip(rec.final,rec.kind,rec.shape).then(c=>{if(c){rec.chip=c;rec.chipOf=cardKey(rec);saveRecords();renderRecords();}}).catch(()=>{});if(RECORDS.length>REC_MAX)RECORDS.length=REC_MAX;if(saveRecords())done.push('내 기록');renderRecords();}
    if($('save-image').checked){exportPNG();done.push('이미지');}
    if($('save-json').checked){downloadBlob(new Blob([JSON.stringify({...serialise(),base:baseFor(text),savedAt:new Date().toISOString()},null,2)],{type:'application/json'}),filename()+'.json');done.push('데이터 파일');}
    closeSave();if(done.length){setStep(5);toast('저장했어요: '+done.join(' · ')+'.'+(done.includes('내 기록')?' 기록 '+RECORDS.length+'개 — 다음 제안부터 이 취향을 따라가요.':''),4200);}if(done.includes('내 기록'))Promise.resolve(sent).then(backToApp);
  }
  function openRecord(r){try{AUTO.undo=snapshot();{const p=placeOfRec(r);SAVE_KIND=p.axis;SAVE_SUB=p.sub;}KIND_SET=true;TOUCH={...(r.touched||Object.fromEntries(TOUCH_KEYS.map(k=>[k,true])))};OWN=Object.fromEntries(((r.shape&&r.shape.own)||[]).map(k=>[k,true]));GUESSED=true;state.mood=cleanMood(r.final.mood);state.axes=cleanAxes(r.final.axes);state.geo=cleanGeo(r.final.geo);state.appearance=cleanAppearance(r.final.appearance);if(ruled())applyAxisShape('re');state.task=r.task;AUTO.last=r.task;AUTO.base={task:r.task,form:r.base};state.preset=null;syncUI();invalidate();persist();setStep(3);setAutoStatus('기록 ‘'+r.task+'’을 불러왔어요.',true);openRecEdit(r);}catch(e){toast('이 기록을 불러오지 못했어요.');}}
  /* Opened from the app (/tasks → /lab?from=app): shape making lives here only, so the app sends the person over to make or
     fix a shape and gets them back once the record is saved. Which record or which words to open with comes through
     sessionStorage, not the address. Without ?from=app nothing here runs and the lab behaves as before. */
  const FROM_APP=!IS_QA&&new URLSearchParams(location.search).get('from')==='app';
  function backToApp(){if(!FROM_APP)return;toast('저장했어요. 앱의 할 일로 돌아가요.',1500);setTimeout(()=>{location.href='/tasks';},1200);}
  function openFromApp(){if(!FROM_APP)return;let o=null;
    try{if(!localStorage.getItem('tm-lab-sync-from'))localStorage.setItem('tm-lab-sync-from',String(Date.now()-1));o=JSON.parse(sessionStorage.getItem('tm-lab-open')||'null');sessionStorage.removeItem('tm-lab-open');}catch{}
    const r=o&&typeof o.rec==='string'&&RECORDS.find(x=>x.id===o.rec),tx=o&&typeof o.task==='string'?o.task.trim().slice(0,80):'';
    if(r)openRecord(r);else if(tx){state.task=tx;syncUI();persist();}}
  function renderRecords(){
    const ul=$('records-grid');ul.replaceChildren();
    for(const r of RECORDS){const li=document.createElement('li');li.className='record'+(r.id===REC_EDIT?' editing':'');li.dataset.id=r.id;const b=document.createElement('button');b.type='button';b.className='rec-open';const img=document.createElement('img');img.alt='';if(r.chip||r.thumb)img.src=r.chip||r.thumb;if(r.chip)img.className='is-chip';const s=document.createElement('span');s.textContent=r.task;const kd=document.createElement('i');kd.className='rec-kind';{const p=placeOfRec(r);kd.textContent=KINDS[p.axis]+(p.sub?' · '+subName(p.sub):'');}b.append(img,kd,s);if(r.family&&r.family.name){const fm=document.createElement('small');fm.className='rec-family';fm.textContent=r.family.name;b.appendChild(fm);}
      b.addEventListener('click',()=>openRecord(r));
      const del=document.createElement('button');del.type='button';del.className='rec-del';del.textContent='×';del.setAttribute('aria-label',r.task+' 기록 지우기');del.addEventListener('click',()=>{RECORDS=RECORDS.filter(x=>x!==r);dropRecord(r.id);saveRecords();renderRecords();toast('기록을 지웠어요. 다음 제안에서 빠져요.');});
      li.append(b,del);ul.appendChild(li);}
    const n=RECORDS.length;$('record-count').textContent=n?'내 기록 '+n+'개가 제안에 반영돼요':'저장한 기록이 쌓이면 제안이 내 취향을 따라가요';
    $('records-note').textContent=n?'기록 '+n+'개 · 비슷한 일을 입력하면 이 기록들의 형태·색·재질 취향을 따라가요.':'최종 저장한 덩어리가 쌓이고, 다음 제안이 이 취향을 따라가요.';
  }
  /* Bake each type's records on a white, shadowless stage (so the demo can lay them on its own screens), publish them as one
     kit and open the demo with it. The kit holds only the task text, family name and picture. */
  /* White stage → transparent picture: flood-fill the near-white background in from the border (pale highlights inside the
     chunk are enclosed, so they stay), then feather the rim by how white each edge pixel is. */
  function keyOut(url){return new Promise(ok=>{if(!url)return ok('');const im=new Image();im.onload=()=>{try{
    const W=im.width,H=im.height,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0);
    const d=x.getImageData(0,0,W,H),p=d.data,bg=new Uint8Array(W*H),q=[];
    const white=i=>{const r=p[i*4],g=p[i*4+1],b=p[i*4+2],lo=Math.min(r,g,b);return lo>=234&&Math.max(r,g,b)-lo<14;};
    for(let i=0;i<W;i++){q.push(i,(H-1)*W+i);}for(let j=0;j<H;j++){q.push(j*W,j*W+W-1);}
    while(q.length){const i=q.pop();if(bg[i]||!white(i))continue;bg[i]=1;const u=i%W,v=(i/W)|0;if(u>0)q.push(i-1);if(u<W-1)q.push(i+1);if(v>0)q.push(i-W);if(v<H-1)q.push(i+W);}
    for(let i=0;i<W*H;i++){if(bg[i]){p[i*4+3]=0;continue;}const u=i%W,v=(i/W)|0;
      if((u>0&&bg[i-1])||(u<W-1&&bg[i+1])||(v>0&&bg[i-W])||(v<H-1&&bg[i+W])){const lo=Math.min(p[i*4],p[i*4+1],p[i*4+2]);p[i*4+3]=Math.round(255*Math.min(1,Math.max(.25,(255-lo)/40)));}}
    // Holes (a ring's middle) are white regions the border fill can't reach: clear the large, very white ones too.
    {const seen=new Uint8Array(W*H),vw=i=>{const r=p[i*4],g=p[i*4+1],b=p[i*4+2],lo=Math.min(r,g,b);return lo>=244&&Math.max(r,g,b)-lo<8;};
     for(let s0=0;s0<W*H;s0++){if(seen[s0]||bg[s0]||!vw(s0))continue;const comp=[],st=[s0];seen[s0]=1;
      while(st.length){const i=st.pop();comp.push(i);const u=i%W,v=(i/W)|0;for(const n of[u>0?i-1:-1,u<W-1?i+1:-1,v>0?i-W:-1,v<H-1?i+W:-1])if(n>=0&&!seen[n]&&!bg[n]&&vw(n)){seen[n]=1;st.push(n);}}
      if(comp.length>W*H*.012)for(const i of comp)p[i*4+3]=0;}}
    x.putImageData(d,0,0);
    // Crop to the chunk (square, small margin) so the demo's token size means the chunk's size.
    let x0=W,y0=H,x1=-1,y1=-1;for(let i=0;i<W*H;i++)if(p[i*4+3]>24){const u=i%W,v=(i/W)|0;if(u<x0)x0=u;if(u>x1)x1=u;if(v<y0)y0=v;if(v>y1)y1=v;}
    if(x1>x0&&y1>y0){const side=Math.min(Math.max(W,H),Math.round(Math.max(x1-x0,y1-y0)*1.12)+2),cx=(x0+x1)/2,cy=(y0+y1)/2,o=document.createElement('canvas');o.width=o.height=128;
      o.getContext('2d').drawImage(c,cx-side/2,cy-side/2,side,side,0,0,128,128);c.width=c.height=128;c.getContext('2d').drawImage(o,0,0);}
    let out=c.toDataURL('image/webp',.86);if(!out.startsWith('data:image/webp'))out=c.toDataURL('image/png');ok(out);}catch{ok(url);}};im.onerror=()=>ok(url);im.src=url;});}
  /* The record's chip: its chunk on a white shadowless stage, background cut out — what the planner shows in the task's place. */
  /* The record's chip for the planner. Earlier chips were a JPEG on a white stage with the white keyed out: hard white fringes,
     JPEG noise at the edge, raw (unsmoothed) shape, front-on camera, so they looked pasted onto the planner. Now:
     - the shape is drawn at 아이콘화 ≥ .85, so it reads as its base shape at token size;
     - a fixed three-quarter view from slightly above, like the planner's own tokens;
     - true alpha from two renders (white and black backdrop): alpha = 1 - (white - black). Soft edges and see-through
       materials keep their real transparency, no keying;
     - cropped by visible area (not bounding box) so a thin ring and a solid box carry the same weight;
     - no contact shadow (removed 2026-11-27: the app shows tokens without anything under them). */
  /* kind: the record's own type. The card is drawn on THAT type's unit, by the same rule as the stage; before 2026-12-10 it was drawn on
     whichever type happened to be selected on the stage, and never again, so a card could show a box where the stage showed a flower. */
  async function makeChip(f,kind,shape){if(!f||!renderer||renderFailed)return'';
    const keep=snapshot(),keepKind=SAVE_KIND,keepOwn=OWN,q=renderer.quality,yaw=state.yaw,pitch=state.pitch,roll=state.roll;previewing=true;state.roll=0;makeChip.fam=null;
    try{
      if(kind)SAVE_KIND=kind;OWN=Object.fromEntries(((shape&&shape.own)||[]).map(k=>[k,true]));
      applyPatch({mood:f.mood,axes:f.axes,geo:{...BASE_GEO,...f.geo,icon:Math.max(f.geo?.icon||0,.85)},appearance:{...f.appearance,background:'white',shadow:false,blur:0,core:'none'}});if(ruled())applyAxisShape('re');
      state.yaw=-.5;state.pitch=.38;renderer.quality=84;renderNow();try{makeChip.fam=nameShape();}catch{}
      const R=renderer,gl=R.renderer,src=$('matter'),W=src.width,H=src.height,S=Math.min(W,H),ox=(W-S)/2,oy=(H-S)/2,N=Math.min(512,S);
      const grab=()=>{const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,ox,oy,S,S,0,0,N,N);return x.getImageData(0,0,N,N).data;};
      const bg=R.scene.background,exp=gl.toneMappingExposure;gl.toneMappingExposure=.62;R.render();const A=grab();
      R.scene.background=R.backgrounds.white.clone().setRGB(0,0,0);R.render();const B=grab();R.scene.background=bg;gl.toneMappingExposure=exp;
      const out=new ImageData(N,N),o=out.data;let x0=N,y0=N,x1=-1,y1=-1,area=0,sx=0,sy=0;
      for(let i=0;i<N*N;i++){const j=i*4,a=1-Math.max(A[j]-B[j],A[j+1]-B[j+1],A[j+2]-B[j+2])/255;if(a<.02)continue;
        o[j]=Math.min(255,B[j]/a);o[j+1]=Math.min(255,B[j+1]/a);o[j+2]=Math.min(255,B[j+2]/a);o[j+3]=Math.round(255*a);
        if(a>.5){area++;const u=i%N,v=(i/N)|0;sx+=u;sy+=v;if(u<x0)x0=u;if(u>x1)x1=u;if(v<y0)y0=v;if(v>y1)y1=v;}}
      if(x1<x0)return'';
      const full=document.createElement('canvas');full.width=full.height=N;full.getContext('2d').putImageData(out,0,0);
      const T=256,c=document.createElement('canvas');c.width=c.height=T;const x=c.getContext('2d');
      const s=Math.min(Math.sqrt(T*T*.3/area),T*.78/Math.max(x1-x0+1,y1-y0+1)),cx=(x0+x1)/2,cy=(y0+y1)/2;
      x.imageSmoothingQuality='high';x.drawImage(full,T/2-cx*s,T/2-cy*s-T*.02,N*s,N*s);
      let url=c.toDataURL('image/webp',.9);if(!url.startsWith('data:image/webp'))url=c.toDataURL('image/png');return url;
    }catch{return'';}
    finally{SAVE_KIND=keepKind;OWN=keepOwn;state.mood=keep.mood;state.axes=keep.axes;state.geo=keep.geo;state.appearance=keep.appearance;state.yaw=yaw;state.pitch=pitch;state.roll=roll;renderer.quality=q;renderNow();previewing=false;paintShapeLayer();await new Promise(r=>setTimeout(r,0));}}
  /* what a record's card was drawn with: redraw when the rule, the record's type or that type's unit changes */
  const cardKey=r=>'u3|'+kindOf(r)+'|'+axisPrim(kindOf(r))+'|'+(window.TMBlob&&TMBlob.mapSig?TMBlob.mapSig():'')+'|'+((r.shape&&r.shape.own)||[]).join(',');
  async function drawCard(r){const c=await makeChip(r.final,kindOf(r),r.shape);if(!c)return false;r.chip=c;r.chipOf=cardKey(r);const f=makeChip.fam;if(f&&ruled())r.family={name:f.full,choice:f.choice,p:Math.round(f.p*100)/100,source:f.source};return true;}
  let chipJob=null;
  function backfillChips(){if(chipJob||!renderer||renderFailed)return chipJob;chipJob=(async()=>{let n=0;
    /* chips drawn before the current pipeline (v3: app look at 아이콘화 .85 by default) are redrawn once per record and browser.
       The redrawn ids are remembered here. */
    let done=new Set();try{done=new Set(JSON.parse(localStorage.getItem('tm-chip-v5')||'[]'));}catch{}
    for(const r of RECORDS.slice(0,60)){if(r.chip&&r.chipOf===cardKey(r))continue;try{if(await drawCard(r)){n++;done.add(r.id);}}catch{}await new Promise(z=>setTimeout(z,30));}
    if(n){saveRecords();renderRecords();}try{localStorage.setItem('tm-chip-v5',JSON.stringify([...done].slice(-200)));}catch{}})().finally(()=>{chipJob=null;});return chipJob;}
  function sendToDemo(){
    /* The planner demo is on this same site and reads this browser's records (chips update there as they are redrawn here). */
    if(!RECORDS.length)return toast('먼저 ‘최종 저장’으로 기록을 남겨 주세요.');
    const w=window.open('/planner#demo','_blank');backfillChips();if(!w)location.href='/planner#demo';
  }
  /* Record card → "이 기록 다듬기": the record is loaded on the stage and its 아이콘화 slider sits here, with one button to
     write the tidier version back into the same record (values, thumbnail and planner chip). */
  let REC_EDIT=null;
  function paintRecEdit(){const v=Math.round((state.geo.icon||0)*100),el=$('rec-icon');if(!el)return;el.value=v;el.style.setProperty('--value',v+'%');$('rec-icon-value').textContent=v;}
  function openRecEdit(r){REC_EDIT=r.id;$('rec-edit-name').textContent=r.task;$('rec-edit').hidden=false;paintRecEdit();
    document.querySelectorAll('.record').forEach(li=>li.classList.toggle('editing',li.dataset.id===r.id));requestAnimationFrame(()=>$('rec-edit').scrollIntoView({block:'start',behavior:REDUCED_MOTION?'auto':'smooth'}));}
  function closeRecEdit(){REC_EDIT=null;$('rec-edit').hidden=true;document.querySelectorAll('.record.editing').forEach(li=>li.classList.remove('editing'));}
  async function applyRecEdit(){const r=RECORDS.find(x=>x.id===REC_EDIT);if(!r)return closeRecEdit();
    renderNow();r.final=snapshot();r.kind=SAVE_KIND;r.axis=axisRecord();if(ruled())r.shape=shapeLayer();r.touched=Object.fromEntries(TOUCH_KEYS.map(k=>[k,!!TOUCH[k]]));r.thumb=grabThumb(128);r.at=Date.now();r.family=(()=>{const f=FAMILY||nameShape();return f?{name:f.full,choice:f.choice,p:Math.round(f.p*100)/100,source:f.source}:r.family;})();
    await drawCard(r);saveRecords();renderRecords();openRecEdit(r);toast('기록 ‘'+r.task+'’을 다듬은 모습으로 바꿨어요. 플래너에도 이 모습으로 보여요.',3600);await pushed(r);backToApp();}
  function createFlow(){
    loadRecords();renderRecords();setStep(1);if(EXPO)expoPager();setTimeout(backfillChips,1800);
    $('rec-icon').addEventListener('input',e=>{state.geo.icon=clamp(Number(e.target.value)/100,0,1);paintRecEdit();syncUI();invalidate();persist();});
    $('rec-edit-apply').addEventListener('click',applyRecEdit);$('rec-edit-close').addEventListener('click',closeRecEdit);
    paintKindChips();
    $('records-demo').addEventListener('click',sendToDemo);
    document.querySelectorAll('.partial-kinds button').forEach(b=>{b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>showPartial(b.dataset.kind));});
    $('final-save').addEventListener('click',openSave);$('save-cancel').addEventListener('click',closeSave);$('save-confirm').addEventListener('click',confirmSave);
    $('records-export').addEventListener('click',()=>{if(!RECORDS.length)return toast('내보낼 기록이 없어요.');downloadBlob(new Blob([JSON.stringify({kind:'task-matter-records',version:1,records:RECORDS},null,2)],{type:'application/json'}),'task-matter-기록.json');});
    $('records-import').addEventListener('click',()=>$('records-file').click());
    $('records-persona').addEventListener('click',seedPersona);$('records-clear').addEventListener('click',clearRecords);
    $('records-file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>8e6)throw new Error('파일이 너무 커요');const d=JSON.parse(await f.text()),list=(Array.isArray(d)?d:d.records||[]).filter(validRecord);let added=0;for(const r of list){if(RECORDS.some(x=>x.task===r.task))continue;RECORDS.push({id:r.id||Date.now().toString(36)+added,task:r.task.slice(0,80),at:r.at||Date.now(),base:r.base||r.final,final:r.final,thumb:typeof r.thumb==='string'&&r.thumb.startsWith('data:image/')?r.thumb:''});added++;}RECORDS=RECORDS.slice(0,REC_MAX);saveRecords();renderRecords();toast('기록 '+added+'개를 가져왔어요.');}catch(err){toast('가져오기 실패: '+err.message);}finally{e.target.value='';}});
    $('task-name').addEventListener('input',()=>{if(STEP!==1)setStep(1);});
  }

  /* ---------- Rendering ---------- */
  function rendererAxes(){lockPrim();return axesFor(state);}
  function axesFor(f){const g=f.geo;return {...f.axes,...f.mood,prim:PRIMS.findIndex(p=>p.id===g.prim),fold:g.fold,flip:g.flip?1:0,twist:g.twist,taper:g.taper,stretch:g.stretch,facet:g.facet,pa:g.pa??.5,pb:g.pb??.5,icon:g.icon||0,bulge:g.bulge??.5,lean:g.lean||0,dent:g.dent||0,bump:g.bump||0,count:g.count||1,arrange:g.arrange||0,fuse:g.fuse??.4};}
  let lastFamilyKey='',previewing=false;
  function invalidate(){if(loopFrame!==null)return;if(frame===null)frame=requestAnimationFrame(()=>{frame=null;renderNow();});}
  function renderNow(){
    if(!renderer||renderFailed)return;
    try{renderer.setAxes(rendererAxes());renderer.setAppearance(state.appearance);renderer.setRotation(state.yaw,state.pitch,state.roll||0);renderer.setMotion(state.motion);renderer.render();checkFamily();}
    catch(error){handleError(error);}
  }
  function loop(ts){if(!state.motion){loopFrame=null;return;}renderer?.setTime(ts/1000);renderNow();loopFrame=requestAnimationFrame(loop);}
  function startLoop(){if(loopFrame===null&&renderer&&!renderFailed)loopFrame=requestAnimationFrame(loop);}
  function stopLoop(){if(loopFrame!==null)cancelAnimationFrame(loopFrame);loopFrame=null;}
  function handleError(error){renderFailed=true;stopLoop();$('render-error').hidden=false;$('export-png').disabled=true;console.error('Task Matter renderer:',error);}
  function resize(){if(!renderer||renderFailed)return;const rect=$('canvas-shell').getBoundingClientRect();renderer.setSize(Math.max(1,rect.width),Math.max(1,rect.height),Math.max(1,Math.min(window.devicePixelRatio||1,2,Math.sqrt(6e6/Math.max(1,rect.width*rect.height)))));invalidate();}
  function initRenderer(){
    try{stopLoop();if(renderer)renderer.destroy();renderer=new MatterRenderer($('matter'),{onError:handleError,onRestored:()=>{renderer.quality=72;renderFailed=false;$('render-error').hidden=true;$('export-png').disabled=false;resize();syncMotion();}});renderFailed=false;$('render-error').hidden=true;$('export-png').disabled=false;resize();syncMotion();}
    catch(error){handleError(error);}
  }

  /* ---------- Export ---------- */
  function downloadBlob(blob,filename){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
  function filename(){return (state.task.trim()||'task-matter').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,64);}
  function fitText(ctx,text,maxWidth){while(text.length>0&&ctx.measureText(text).width>maxWidth)text=text.slice(0,-1);return text;}
  function geoSummary(){const g=state.geo,parts=[PRIMS.find(p=>p.id===g.prim).label];if(g.fold)parts.push(g.fold+'겹 대칭');if(g.flip)parts.push('뒤집힘');if(g.twist>.05)parts.push('비틀림 '+Math.round(g.twist*100));if(Math.abs(g.taper-.5)>.05)parts.push(GEO_SLIDERS[1].labels[anchorIndex(g.taper)]);if(Math.abs(g.stretch-.5)>.05)parts.push(GEO_SLIDERS[2].labels[anchorIndex(g.stretch)]);if(g.facet>.05)parts.push('면 깎기 '+Math.round(g.facet*100));return parts.join(' · ');}
  function exportPNG(){
    if(!renderer||renderFailed)return toast('3D 화면을 먼저 불러와 주세요.');
    renderNow();
    if(renderFailed)return toast('3D 화면을 다시 불러온 뒤 저장해 주세요.');
    const source=$('matter'),output=document.createElement('canvas');output.width=1600;output.height=1600;
    const ctx=output.getContext('2d');
    if(!ctx)return toast('이미지를 만들 수 없는 브라우저입니다.');
    const light=state.appearance.background==='light',paper=light?'#f1eff6':'#10121a',ink=light?'#302b3b':'#f0e9f7',muted=light?'#79658e':'#b6a5d1',faint=light?'#9a8aac':'#8a7ea0',savedFilename=filename()+'.png';
    const sans='"Apple SD Gothic Neo","Malgun Gothic","Segoe UI",sans-serif';
    ctx.fillStyle=paper;ctx.fillRect(0,0,1600,1600);
    const gradient=ctx.createRadialGradient(800,680,0,800,680,720);gradient.addColorStop(0,light?'#ffffff':'#282135');gradient.addColorStop(1,paper);ctx.fillStyle=gradient;ctx.fillRect(0,0,1600,1600);
    ctx.fillStyle=muted;ctx.font='500 20px '+sans;ctx.fillText('TASK MATTER  /  YOUR TASK, IN FORM',85,90);
    ctx.fillStyle=ink;ctx.font='500 48px '+sans;let label=state.task.trim()||'이름 없는 과업';const trimmed=fitText(ctx,label,1430);if(trimmed!==label)label=trimmed.slice(0,-1)+'…';ctx.fillText(label,85,170);
    ctx.fillStyle=muted;ctx.font='400 25px '+sans;ctx.fillText($('mood-caption').textContent,85,218);
    ctx.fillStyle=faint;ctx.font='400 21px '+sans;ctx.fillText(fitText(ctx,geoSummary()+'  ·  겉 '+appearanceLabel('material')+'  ·  속 '+appearanceLabel('core')+'  ·  '+appearanceLabel('pattern')+(state.appearance.material==='fur'?'  ·  털 길이 '+Math.round(state.appearance.furLength*100)+' / 밀도 '+Math.round(state.appearance.furDensity*100):''),1430),85,256);
    const ratio=Math.min(1450/source.width,880/source.height),w=source.width*ratio,h=source.height*ratio;
    ctx.drawImage(source,(1600-w)/2,280+(880-h)/2,w,h);
    ctx.strokeStyle=light?'#33234526':'#ffffff20';ctx.beginPath();ctx.moveTo(85,1190);ctx.lineTo(1515,1190);ctx.stroke();
    MOOD.forEach((def,i)=>{const x=85+i*290,y=1245;ctx.fillStyle=muted;ctx.font='400 21px '+sans;ctx.fillText(def.name,x,y);ctx.fillStyle=ink;ctx.font='500 28px '+sans;ctx.fillText(def.anchors[anchorIndex(state.mood[def.key])],x,y+40);ctx.fillStyle=faint;ctx.font='400 18px '+sans;ctx.fillText(Math.round(state.mood[def.key]*100)+' / 100',x,y+70);});
    const col=1430/DEFINITIONS.length;
    DEFINITIONS.forEach((def,i)=>{const x=85+i*col,y=1420;ctx.fillStyle=faint;ctx.font='400 19px '+sans;ctx.fillText(def.name,x,y);ctx.fillStyle=ink;ctx.font='500 24px '+sans;ctx.fillText(Math.round(state.axes[def.key]*100)+' / 100',x,y+34);});
    output.toBlob(blob=>{if(blob){downloadBlob(blob,savedFilename);toast('지금의 형태와 마음, 겉과 속을 이미지로 저장했어요.');}else toast('이미지 저장에 실패했어요. 다시 시도해 주세요.');},'image/png');
  }
  function setupOrbit(){
    const canvas=$('matter');let dragging=null;
    canvas.addEventListener('pointerdown',event=>{if(event.button!==0)return;dragging={x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);});
    canvas.addEventListener('pointermove',event=>{if(!dragging)return;state.yaw+=(event.clientX-dragging.x)*.007;state.pitch=clamp(state.pitch+(event.clientY-dragging.y)*.007,-1.35,1.35);dragging={x:event.clientX,y:event.clientY};invalidate();});
    const stop=()=>{if(dragging){dragging=null;persist();}};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);
    canvas.addEventListener('keydown',event=>{const moves={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]};if(!moves[event.key])return;event.preventDefault();/* Shift+←→ tilts sideways (옆 기울기), as in the app */if(event.shiftKey&&moves[event.key][0]){state.roll=clamp((state.roll||0)-moves[event.key][0]*1.2,-.8,.8);invalidate();persist();return;}state.yaw+=moves[event.key][0];state.pitch=clamp(state.pitch+moves[event.key][1],-1.35,1.35);invalidate();persist();});
  }
  $('task-name').addEventListener('input',event=>{state.task=event.target.value;state.preset=null;$('object-name').textContent=state.task.trim()||'이름 없는 과업';syncPresets();persist();});
  $('task-name').addEventListener('input',()=>checkFamily());
  $('reset-all').addEventListener('click',()=>{OWN={};state.axes={...BASE};state.mood={...BASE_MOOD};state.geo={...BASE_GEO};state.appearance={...DEFAULT_APPEARANCE};state.yaw=.28;state.pitch=-.12;state.roll=0;state.preset=null;syncUI();invalidate();persist();toast('마음, 기하 요소, 5개 축, 겉과 속, 시점을 처음 상태로 되돌렸어요.');});
  $('reset-view').addEventListener('click',()=>{state.yaw=.28;state.pitch=-.12;state.roll=0;invalidate();persist();});
  $('toggle-motion').addEventListener('click',()=>{state.motion=!state.motion;syncMotion();persist();});
  $('toggle-cut').addEventListener('click',()=>{state.appearance.cut=!state.appearance.cut;syncAppearance();invalidate();persist();});
  $('suggest-shape').addEventListener('click',suggestFromMood);
  $('retry-render').addEventListener('click',initRenderer);
  $('export-png').addEventListener('click',exportPNG);
  $('save-config').addEventListener('click',()=>{downloadBlob(new Blob([JSON.stringify(serialise(),null,2)],{type:'application/json'}),filename()+'.json');toast('마음, 기하 요소, 5개 축과 재질 설정을 저장했어요.');});
  $('load-config').addEventListener('click',()=>$('config-file').click());
  $('config-file').addEventListener('change',async event=>{
    const file=event.target.files[0];if(!file)return;
    try{if(file.size>100000)throw new Error('설정 파일은 100KB 이하여야 합니다.');const data=JSON.parse(await file.text());applyConfiguration(data);syncUI();invalidate();persist();toast('과업의 마음과 형태, 재질을 불러왔어요.');}
    catch(error){toast('불러오기 실패: '+error.message);}finally{event.target.value='';}
  });
  restore();createLookControls();createMoodControls();createGeoControls();createShapeLayer();createControls();createPresets();createAppearanceControls();createColourControls();createLibrary();createAutoShape();createFlow();createExplain();initAccount();setupOrbit();initRenderer();try{if(ruled())applyAxisShape('re');}catch{}syncUI();openFromApp();
  new ResizeObserver(resize).observe($('canvas-shell'));
  window.addEventListener('beforeunload',()=>{if(IS_QA)return;try{localStorage.setItem(STORAGE_KEY,JSON.stringify(serialise()));}catch{}});
  window.TaskMatter={getState:serialise,
    getDefinitions:()=>({mood:MOOD.map(({key,name,question,anchors,description})=>({key,name,question,anchors,description})),geometry:{prims:PRIMS.map(p=>p.id),folds:FOLDS,sliders:GEO_SLIDERS.map(({key,name,low,high,description})=>({key,name,low,high,description}))},shape:DEFINITIONS.map(({key,name,low,high,description})=>({key,name,low,high,description}))}),
    setAxes:axes=>{state.axes=cleanAxes(axes);state.preset=null;syncUI();renderNow();persist();},
    setMood:mood=>{state.mood=cleanMood({...state.mood,...mood});state.preset=null;syncUI();renderNow();persist();},
    setGeo:geo=>{state.geo=cleanGeo({...state.geo,...geo});state.preset=null;syncUI();renderNow();persist();},
    setAppearance:appearance=>{state.appearance=cleanAppearance({...state.appearance,...appearance});syncAppearance();renderNow();persist();},
    setMotion:on=>{state.motion=!!on;syncMotion();},
    shapeDescriptor:()=>renderer?.shapeDescriptor?.(),nameShape,
    setQuality:q=>{if(renderer){renderer.quality=Math.round(clamp(q,40,128));renderNow();}},
    suggest:suggestFromMood,suggestLook,generateTasks,autoShape,heuristicForm,
    records:()=>RECORDS.map(r=>({task:r.task,kind:r.kind||null,prim:r.final.geo.prim,icon:r.final.geo.icon||0,material:r.final.appearance.material,chip:!!r.chip})),addRecord:(task,base,final)=>{RECORDS.unshift({id:'t'+RECORDS.length,task,at:Date.now(),base,final,thumb:''});renderRecords();},
    personalise:(text,base)=>personalise(base||snapshot(),text),partialOptions,embedSim:(a,b)=>sim(embedText(a),embedText(b)),openSave,confirmSave,
    applyPreset:id=>document.querySelector(`.preset[data-preset="${id}"]`)?.click(),
    getDiagnostics:()=>({renderFailed,renderer:renderer?.getDiagnostics?.(),rangeControls:document.querySelectorAll('.axis-range,.mood-range,.fur-range').length})};
})();
