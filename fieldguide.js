"use strict";
const FieldGuide=(()=>{
  const translations={
    "Реки":"Rivers|河流|Ríos|川",
    "Океан":"Ocean|海洋|Océano|海",
    "Горное озеро":"Mountain lake|高山湖泊|Lago de montaña|山の湖",
    "Равнинные озера":"Lowland lakes|平原湖泊|Lagos de llanura|平地の湖",
    "Кусты":"Bushes|灌木|Arbustos|低木",
    "Цветочный куст":"Flowering bush|花丛|Arbusto en flor|花の茂み",
    "Деревья":"Trees|树木|Árboles|木",
    "В воздухе":"In the air|空中|En el aire|空中",
    "Камень":"Rock|石头|Piedra|石",
    "Земля":"Ground|地面|Suelo|地面",
    "Скалы":"Cliffs|悬崖|Acantilados|崖",
    "Культурное растение":"Crops|作物|Cultivos|作物",
    "Прибрежная зона":"Shoreline|海岸|Costa|海岸",
    "Диковинка островка Снежного сезона":"Snow season islet|雪季星屿|Islastro de la temporada de nieve|雪の季節のスターランド",
    "Все области":"All regions|全部区域|Todas las regiones|全エリア",
    "Хэся":"Hexia|禾夏|Hexia|ヘシャ",
    "Тафис":"Taffeh|塔法|Taffeh|タファ",
    "Диковинка островка зоны Хэся H83":"Hexia islet H83|禾夏星屿 H83|Islastro de Hexia H83|ヘシャのスターランド H83",
    "Диковинка островка":"Islet specialty|星屿特产|Especialidad de islastros|スターランド特産",
    "Диковинка островка зоны Тафис T31":"Taffeh islet T31|塔法星屿 T31|Islastro de Taffeh T31|タファのスターランド T31",
    "Любая погода":"Any weather|任何天气|Cualquier clima|天候不問",
    "Дождь":"Rain|雨天|Lluvia|雨",
    "Снег":"Snow|雪天|Nieve|雪"
  };
  const key=x=>x.group+"/"+x.slug;
  const habitat=x=>habitats[key(x)];
  const label=s=>WikiLang.index()?translations[s].split("|")[WikiLang.index()-1]:s;
  const place=x=>habitat(x).map(label);
  const period=x=>["День","Ночь","Круглосуточно"].indexOf(x.info[0]);
  const when=x=>[WikiLang.word("day")+" 06:00–18:00",WikiLang.word("night")+" 18:00–06:00",WikiLang.word("anyTime")][period(x)];
  return {key,habitat,label,place,period,when};
})();
