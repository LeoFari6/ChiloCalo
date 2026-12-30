// Valori medi indicativi per 100 g: nome, porzione tipica (g), kcal, carboidrati, proteine, grassi.
export const FOODS = `Pasta cotta|200|157|31|5.8|0.9
Pasta (peso a crudo)|80|353|71|12.5|1.5
Pasta integrale (peso a crudo)|80|348|66|13.5|2.5
Riso bianco cotto|180|130|28|2.7|0.3
Riso (peso a crudo)|80|358|79|6.7|0.6
Pane bianco|50|270|54|8.5|2
Pane integrale|50|247|41|12|3.4
Fette biscottate|30|408|82|11|6
Cracker|25|430|70|10|12
Pizza margherita|300|250|33|10.5|8.5
Patate lesse|200|86|20|1.8|0.1
Patatine fritte|120|312|41|3.4|15
Gnocchi di patate|200|150|32|3.8|0.4
Fiocchi d'avena|40|379|67|13|6.5
Corn flakes|30|370|84|7|0.9
Cornetto semplice|60|406|46|8.2|21
Biscotti secchi|30|435|74|7|12
Petto di pollo alla piastra|150|165|0|31|3.6
Tacchino, petto cotto|150|147|0|30|2.1
Manzo magro cotto|150|200|0|30|8.5
Macinato di manzo cotto|120|250|0|26|16
Maiale, lonza cotta|150|195|0|29|8.5
Prosciutto cotto|60|145|1|19|7.5
Prosciutto crudo|60|235|0|27|14
Bresaola|60|150|0.4|32|2
Salame|40|400|1|24|33
Salmone cotto|150|206|0|22|12
Tonno in scatola al naturale|80|108|0|25|0.8
Tonno sott'olio sgocciolato|80|195|0|27|9
Merluzzo cotto|180|100|0|23|0.8
Gamberi cotti|120|99|0.2|24|0.3
Uovo|60|143|0.7|12.6|9.5
Mozzarella|100|253|1|18|19
Mozzarella di bufala|100|285|0.5|16|24
Parmigiano Reggiano|20|400|0|33|29
Ricotta vaccina|100|150|3.5|9|11
Feta|50|264|4|14|21
Yogurt bianco intero|125|61|4.7|3.5|3.3
Yogurt greco 0%|150|59|3.6|10|0.4
Latte intero|200|62|4.8|3.2|3.4
Latte parzialmente scremato|200|47|4.9|3.3|1.6
Bevanda di soia|200|40|2|3.3|1.8
Lenticchie cotte|150|116|20|9|0.4
Ceci cotti|150|164|27|8.9|2.6
Fagioli cotti|150|127|23|8.7|0.5
Tofu|120|120|2|12.5|7
Insalata verde|80|16|2.8|1.4|0.2
Pomodori|200|18|3.9|0.9|0.2
Zucchine cotte|200|17|2.7|1.1|0.4
Broccoli cotti|200|35|7|2.4|0.4
Spinaci cotti|200|23|3.8|3|0.3
Carote|100|41|9.6|0.9|0.2
Peperoni|150|28|6|1|0.3
Melanzane cotte|200|35|8.7|0.8|0.2
Mela|180|52|14|0.3|0.2
Banana|120|89|23|1.1|0.3
Arancia|180|47|12|0.9|0.1
Fragole|150|32|7.7|0.7|0.3
Uva|150|69|18|0.7|0.2
Pera|180|57|15|0.4|0.1
Kiwi|80|61|15|1.1|0.5
Avocado|80|160|8.5|2|15
Noci|20|654|14|15|65
Mandorle|20|579|22|21|50
Burro di arachidi|20|588|20|25|50
Olio extravergine d'oliva|10|884|0|0|100
Burro|10|717|0.1|0.9|81
Maionese|15|680|1|1|75
Zucchero|5|392|100|0|0
Miele|15|304|82|0.3|0
Marmellata|20|250|62|0.4|0.1
Cioccolato fondente 70%|20|598|46|7.8|43
Crema di nocciole e cacao|20|539|57|6.3|31
Gelato alla crema|100|207|24|3.5|11
Tiramisù|120|290|28|5.5|17
Lasagne al ragù|300|150|13|8.5|7
Risotto alla parmigiana|300|150|21|4|5.5
Minestrone|300|45|7|2|1
Hummus|50|166|14|7.9|9.6
Vino rosso|125|85|2.6|0.1|0
Birra chiara|330|43|3.6|0.5|0
Cola|330|42|10.6|0|0
Succo d'arancia|200|45|10|0.7|0.2
Cappuccino|150|45|4|2.6|2`.split('\n').map(r => {
  const [name, ...v] = r.split('|'); const [portion, kcal, c, p, f] = v.map(Number);
  return { name, portion, kcal, c, p, f };
});
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function search(q, recent) {
  const names = new Set(recent.map(r => r.name.toLowerCase()));
  const all = [...recent, ...FOODS.filter(f => !names.has(f.name.toLowerCase()))];
  const words = plain(q).split(/\s+/).filter(Boolean);
  const whole = f => plain(f.name).split(/[\s,()']+/).filter(w => words.includes(w)).length;
  return all.filter(f => words.every(w => plain(f.name).includes(w))).sort((a, b) => whole(b) - whole(a)).slice(0, 40);
}
