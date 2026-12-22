"use strict";
const Profile=(()=>{
  const dict={
    title:"Мой профиль|My profile|我的档案|Mi perfil|マイプロフィール",
    none:"Подключи свою статистику HoYoLAB|Import your HoYoLAB statistics|导入你的HoYoLAB数据|Importa tus estadísticas de HoYoLAB|HoYoLABの統計を取り込む",
    browserIntro:"Войди на официальном HoYoLAB и импортируй статистику через браузер. Бесплатно, без установки программ.|Sign in on the official HoYoLAB site and import your statistics in the browser. Free, with no installation.|登录官方 HoYoLAB 网站并在浏览器中导入统计数据。免费，无需安装。|Inicia sesión en HoYoLAB oficial e importa tus estadísticas en el navegador. Gratis, sin instalación.|公式 HoYoLAB にログインし、ブラウザーで統計を取り込めます。無料・インストール不要。",
    official:"Открыть HoYoLAB|Open HoYoLAB|打开 HoYoLAB|Abrir HoYoLAB|HoYoLAB を開く",
    browserImport:"Импорт из HoYoLAB|Import from HoYoLAB|从 HoYoLAB 导入|Importar de HoYoLAB|HoYoLAB から取り込む",
    browserHelp:"1. Войди в HoYoLAB и открой игровую статистику Petit Planet. 2. На странице статистики открой F12 → Network, обнови страницу. 3. Найди запросы role/basicInfo и index с данными Petit Planet. Скопируй содержимое вкладки Response каждого запроса в соответствующее поле ниже.|1. Sign in to HoYoLAB and open the Petit Planet game record. 2. Open F12 → Network and refresh. 3. Find the Petit Planet role/basicInfo and index requests and copy their Response bodies into the respective fields below.|1. 登录 HoYoLAB 并打开 Petit Planet 游戏记录。2. F12 → Network，刷新页面。3. 找到 role/basicInfo 和 index 请求，将 Response 内容分别粘贴到下方。|1. Inicia sesión en HoYoLAB y abre las estadísticas de Petit Planet. 2. Abre F12 → Network y actualiza. 3. Busca role/basicInfo e index de Petit Planet y pega el contenido de Response en cada campo.|1. HoYoLAB にログインして Petit Planet のゲーム記録を開きます。2. F12 → Network で再読み込み。3. role/basicInfo と index の Response を下の欄に貼り付けます。",
    browserPrivacy:"Вставляй только JSON из вкладки Response. Данные обрабатываются в браузере и сохраняются локально. Автоматический вход через HoYoLAB пока недоступен.|Paste only JSON from the Response tab. Data is processed and saved locally. Automatic HoYoLAB sign-in is currently unavailable.|仅粘贴 Response 中的 JSON，数据在本地处理和保存。目前无法自动登录 HoYoLAB。|Pega únicamente el JSON de Response. Los datos se procesan y guardan localmente. El inicio automático de HoYoLAB aún no está disponible.|Response の JSON だけを貼り付けてください。データはブラウザー内で処理・保存されます。自動ログインは現在利用できません。",
    basic:"Профиль · role/basicInfo|Profile · role/basicInfo|档案 · role/basicInfo|Perfil · role/basicInfo|プロフィール · role/basicInfo",
    stats:"Статистика · index|Statistics · index|统计 · index|Estadísticas · index|統計 · index",
    apply:"Импортировать статистику|Import statistics|导入统计|Importar estadísticas|統計を取り込む",
    responseError:"Проверь, что вставлены два успешных JSON-ответа Petit Planet.|Check that both Petit Planet JSON responses are complete and successful.|请检查两个 Petit Planet JSON 响应是否成功且完整。|Comprueba que ambas respuestas JSON de Petit Planet sean correctas.|Petit Planet の JSON レスポンスが2つとも正常か確認してください。",
    intro:"Локальный помощник получает статистику и создаёт файл профиля. При обновлении он может открыть сайт и импортировать данные автоматически.|The local companion fetches statistics and creates a profile file. It can open the site and import refreshed data automatically.|本地工具获取数据并生成档案文件，也可打开网站自动导入更新。|El asistente local obtiene estadísticas y crea un archivo de perfil. Puede abrir el sitio e importar datos automáticamente.|ローカルツールが統計ファイルを作成し、サイトを開いて更新データを取り込めます。",
    download:"Скачать Petit Sync|Download Petit Sync|下载 Petit Sync|Descargar Petit Sync|Petit Sync をダウンロード",
    import:"Импортировать JSON|Import JSON|导入 JSON|Importar JSON|JSON を取り込む",
    update:"Обновить данные|Refresh data|刷新数据|Actualizar datos|データ更新",
    synced:"Последняя синхронизация|Last synced|最近同步|Última sincronización|最終同期",
    level:"Уровень игрока|Player level|玩家等级|Nivel de jugador|プレイヤーレベル",
    tree:"Лука-древо|Luca Arbor|露卡树|Árbol Luca|ルカの木",
    days:"Дней в игре|Days played|登录天数|Días jugados|プレイ日数",
    points:"Очки достижений|Achievement points|成就点数|Puntos de logros|実績ポイント",
    codex:"Коллекции|Collections|收藏|Colecciones|コレクション",
    recommend:"Советы Petit AI|Petit AI tips|Petit AI 建议|Consejos de Petit AI|Petit AI のヒント",
    missing:"Импортируй профиль, чтобы получить персональные советы.|Import your profile for personalized tips.|导入档案获取个性化建议。|Importa tu perfil para recibir consejos.|プロフィールを取り込むとヒントが表示されます。",
    treeTip:"Посмотри награды следующих уровней Лука-древа.|Check the rewards for upcoming Luca Arbor levels.|查看露卡树后续等级奖励。|Consulta las recompensas de los próximos niveles del Árbol Luca.|ルカの木の次のレベル報酬を確認しよう。",
    collectionTip:"До полного сбора осталось|Items remaining|尚未收集|Faltan|残り",
    type1:"Существа|Creatures|生物|Criaturas|生き物",
    type2:"Растения|Plants|植物|Plantas|植物",
    type3:"Блюда|Dishes|料理|Platos|料理",
    type4:"Мебель|Furniture|家具|Muebles|家具",
    type5:"Одежда|Clothing|服饰|Ropa|服",
    type6:"Другое|Other|其他|Otros|その他",
    source:"HoYoLAB показывает общий прогресс категорий. Для отметок конкретных существ используй Wiki Petit.|HoYoLAB provides category totals. Track individual creatures in Wiki Petit.|HoYoLAB 提供分类统计。具体生物记录请使用 Wiki Petit。|HoYoLAB muestra totales por categoría. Registra cada criatura en Wiki Petit.|HoYoLAB は分類別集計を表示します。個別の生き物は Wiki Petit で管理できます。",
    invalid:"Не удалось прочитать профиль Petit Sync|Invalid Petit Sync profile|无法读取 Petit Sync 档案|Perfil de Petit Sync no válido|Petit Sync プロフィールを読み込めません",
    imported:"Профиль обновлён|Profile updated|档案已更新|Perfil actualizado|プロフィールを更新しました",
    confirm:"Импортировать этот профиль HoYoLAB?|Import this HoYoLAB profile?|导入此 HoYoLAB 档案？|¿Importar este perfil de HoYoLAB?|この HoYoLAB プロフィールを取り込みますか？",
    help:"Инструкция подключения|Connection guide|连接指南|Guía de conexión|接続ガイド"
  };
  const t=k=>dict[k].split("|")[WikiLang.index()];
  const int=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000000;
  const str=x=>typeof x==="string"&&x.length<=160;
  function normalize(p){
    if(!p||p.schema!=="petit-profile-v1"||!str(p.nickname)||!p.nickname||!str(p.server)||!str(p.galaxy)||!str(p.land)||
      ![p.level,p.tree,p.days,p.points].every(int)||typeof p.synced!=="string"||!Number.isFinite(Date.parse(p.synced))||!Array.isArray(p.collections)||p.collections.length>100)return null;
    const collections=[];
    for(const c of p.collections){
      if(!c||!int(c.type)||!str(c.name)||!int(c.collected)||!int(c.total)||c.collected>c.total)return null;
      collections.push({type:c.type,name:c.name,collected:c.collected,total:c.total});
    }
    let avatar="";
    try {const u=new URL(p.avatar);if(u.protocol==="https:"&&/^(?:[a-z0-9-]+\.)*(?:hoyolab\.com|hoyoverse\.com|mihoyo\.com|yuanshen\.com|hoyoverse\.cloud|hoyolab\.cloud)$/.test(u.hostname)&&!u.username&&!u.password)avatar=u.href;}catch{}
    return {schema:p.schema,nickname:p.nickname,server:p.server,galaxy:p.galaxy,land:p.land,level:p.level,tree:p.tree,days:p.days,points:p.points,synced:new Date(p.synced).toISOString(),avatar,collections};
  }
  function fromResponses(basicText,statsText){
    if(basicText.length>250000||statsText.length>250000)return null;
    try{
      const unwrap=text=>{
        const parsed=JSON.parse(text);
        if(!parsed||typeof parsed!=="object"||("retcode" in parsed&&parsed.retcode!==0))throw Error();
        return "data" in parsed?parsed.data:parsed;
      };
      const user=unwrap(basicText),stats=unwrap(statsText);
      const categories=stats.codex.list??stats.codex.categories;
      if(!Array.isArray(categories))return null;
      return normalize({
        schema:"petit-profile-v1",nickname:user.nickname,server:user.region??user.server,
        galaxy:user.galaxy_name,land:user.main_land_name,avatar:user.avatar??user.icon,
        level:user.level,tree:user.planet_tree_level,days:user.cumulative_login_days??user.login_days,
        points:stats.achievement.most_recent_score,synced:new Date().toISOString(),
        collections:categories.map(c=>({type:c.codex_type??c.type,name:c.name,collected:c.cur??c.collected,total:c.total}))
      });
    }catch{return null;}
  }
  const label=c=>dict["type"+c.type]?t("type"+c.type):c.name;
  function advice(p,esc,btn){
    if(!p)return esc(t("missing"));
    const unfinished=p.collections.filter(c=>c.total>c.collected).sort((a,b)=>(b.collected/b.total)-(a.collected/a.total));
    return (unfinished.length?'<p>'+esc(label(unfinished[0]))+' · '+esc(t("collectionTip"))+' '+(unfinished[0].total-unfinished[0].collected)+'</p>':"")+
      '<p>'+esc(t("treeTip"))+' ('+p.tree+')</p>'+btn("profile-wiki","Wiki Petit","secondary");
  }
  return {t,normalize,fromResponses,label,advice};
})();
