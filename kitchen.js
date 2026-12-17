"use strict";

const Kitchen = (() => {
  const vegetables = ["Помидор","Морковь","Картофель","Огурец","Баклажан","Капуста","Чеснок","Острый перчик","Гриб","Побег бамбука"];
  const fruit = ["Яблоко","Слива","Клубника","Манго","Черника","Ананас","Дыня","Питахайя","Авокадо","Маракуйя","Плод кактуса"];
  const grains = ["Пшеница","Рис","Кукуруза"];
  const seafood = ["Краб","Моллюск","Креветка","Лобстер","Морской ёж"];
  const fish = ["Речная рыба","Морская рыба"];
  const animal = ["Мясо","Молоко","Яйцо","Морепродукты","Рыба", ...seafood, ...fish];
  const colors = {
    "Красный фрукт": ["Клубника","Яблоко","Питахайя"],
    "Жёлтый фрукт": ["Ананас","Дыня","Манго","Плод кактуса"],
    "Зелёный фрукт": ["Дыня"],
    "Синий фрукт": ["Черника"],
    "Красный овощ": ["Острый перчик","Помидор"],
    "Зелёный овощ": ["Огурец","Капуста","Побег бамбука"],
    "Жёлтый овощ": ["Картофель","Морковь","Чеснок"]
  };
  const fruitColors = Object.keys(colors).filter(n => n.endsWith("фрукт"));
  const vegColors = Object.keys(colors).filter(n => n.endsWith("овощ"));
  const any = "Вегетарианская еда или Мясное блюдо";
  const groups = {
    ...colors,
    "Фрукты": [...fruit, ...fruitColors],
    "Овощи": [...vegetables, ...vegColors],
    "Рыба": fish,
    "Морепродукты": seafood,
    "Зерновые": grains,
    "Пресноводная рыба": ["Речная рыба"],
    "Мясное блюдо": animal,
    "Фрукты или Цветок": ["Фрукты", ...fruit, ...fruitColors, "Цветок"]
  };
  const sections = {
    "Овощи": vegetables,
    "Фрукты": fruit,
    "Рыба и море": [...fish, ...seafood],
    "Другое": [...grains,"Мясо","Яйцо","Молоко","Цветок"],
    "Группы": ["Овощи","Фрукты","Рыба","Морепродукты","Зерновые", ...fruitColors, ...vegColors]
  };
  const products = Object.values(sections).flat();
  groups[any] = products;
  const matches = (slot, item) => item === slot || !!groups[slot]?.includes(item);
  const title = name => name === any ? "Любой продукт" : name;
  const isPlannable = r => r.ingredients.length > 0 && !r.special && r.kind !== "Чудесные пиры";
  const quality = ["Обычное","Превосходное","Высшее"];
  quality[-1]="Невзрачное";
  const key = (name, q) => name + "|" + q;
  function stockItems(stock) {
    return Object.entries(stock).filter(([,n]) => n > 0).map(([id,n]) => {
      const [name, q] = id.split("|");
      return {id, name, q: +q, n};
    }).sort((a,b) => a.q - b.q || products.indexOf(a.name) - products.indexOf(b.name));
  }
  function needs(entries) {
    const combined = new Map();
    for (const [r, qty] of entries) {
      if (!isPlannable(r) || !qty) continue;
      for (const x of r.ingredients) {
        const id = key(x.name, x.q);
        if (!combined.has(id)) combined.set(id, {...x, n: 0});
        combined.get(id).n += qty * x.n;
      }
    }
    return [...combined.values()];
  }

  // Min-cost maximum flow. Each unit can fill just one slot across the entire menu.
  // Residual edges let a later, stricter slot reclaim a product from a flexible one.
  function allocate(required, supply) {
    const rows = required.map(x => ({...x, missing: x.n, used: []}));
    const total = rows.reduce((sum, r) => sum + r.n, 0);
    const used = {};
    let flow = 0;
    if (total && supply.length) {
      const start = 0, end = 1 + supply.length + rows.length;
      const graph = Array.from({length: end + 1}, () => []);
      const assignments = [];
      function edge(u, v, cap, cost) {
        const forward = { to: v, cap, cost, index: graph[v].length };
        const backward = { to: u, cap: 0, cost: -cost, index: graph[u].length };
        graph[u].push(forward);
        graph[v].push(backward);
        return backward;
      }
      supply.forEach((s,i) => edge(start, i+1, s.n, s.q * 5));
      rows.forEach((r,j) => {
        const v = 1 + supply.length + j;
        const flexibility = groups[r.name]?.length || 0;
        edge(v, end, r.n, (2 - r.q) * 100 + flexibility);
        supply.forEach((s,i) => {
          if (Math.max(0,s.q) < r.q || !matches(r.name,s.name)) return;
          const ref = edge(i+1, v, r.n, s.name === r.name ? 0 : 1);
          assignments.push({s, r, ref});
        });
      });
      while (flow < total) {
        const dist = graph.map(() => Infinity), prev = [], queue = [start];
        const inQueue = new Set(queue);
        dist[start] = 0;
        for (let k=0; k < queue.length; k++) {
          const u = queue[k];
          inQueue.delete(u);
          if (u === end) continue;
          for (const e of graph[u]) {
            if (!e.cap || dist[u] + e.cost >= dist[e.to]) continue;
            dist[e.to] = dist[u] + e.cost;
            prev[e.to] = {u, e};
            if (!inQueue.has(e.to)) { queue.push(e.to); inQueue.add(e.to); }
          }
        }
        if (!prev[end]) break;
        let delta = total - flow;
        for (let v=end; v !== start; v=prev[v].u) delta = Math.min(delta, prev[v].e.cap);
        for (let v=end; v !== start; v=prev[v].u) {
          const e = prev[v].e;
          e.cap -= delta;
          graph[v][e.index].cap += delta;
        }
        flow += delta;
      }
      for (const {s,r,ref} of assignments) {
        if (!ref.cap) continue;
        r.missing -= ref.cap;
        r.used.push({...s, n:ref.cap});
        used[s.id] = (used[s.id] || 0) + ref.cap;
      }
    }
    return {rows, used, total, missing: total - flow, ready: total > 0 && total === flow};
  }
  return { sections, groups, products, key, quality, stockItems, needs, allocate, isPlannable, matches, title, any };
})();
if (typeof module !== "undefined") module.exports = Kitchen;
