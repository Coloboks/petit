"use strict";
const Profile=(()=>{
  const dict={
    title:"Мой профиль|My profile|我的档案|Mi perfil|マイプロフィール",
    none:"Подключи свою статистику HoYoLAB|Import your HoYoLAB statistics|导入你的HoYoLAB数据|Importa tus estadísticas de HoYoLAB|HoYoLABの統計を取り込む",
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
  const label=c=>dict["type"+c.type]?t("type"+c.type):c.name;
  function advice(p,esc,btn){
    if(!p)return esc(t("missing"));
    const unfinished=p.collections.filter(c=>c.total>c.collected).sort((a,b)=>(b.collected/b.total)-(a.collected/a.total));
    return (unfinished.length?'<p>'+esc(label(unfinished[0]))+' · '+esc(t("collectionTip"))+' '+(unfinished[0].total-unfinished[0].collected)+'</p>':"")+
      '<p>'+esc(t("treeTip"))+' ('+p.tree+')</p>'+btn("profile-wiki","Wiki Petit","secondary");
  }
  return {t,normalize,label,advice};
})();
