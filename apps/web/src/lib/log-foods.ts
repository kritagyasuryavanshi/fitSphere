// Foods for the meal log only. The planner cannot use them: they have no price, portion, diet or full ingredient list.
// Source: Composition of Foods Integrated Dataset (CoFID) 2021, sheet 1.3, Public Health England, Open Government Licence v3.0.
// Values are for 100 g of food as eaten, and are UK reference estimates. `state` says so where the food can also be weighed raw.
export const cofid = {
  url: 'https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid',
  licence: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
};

export type LogFood = {
  /** The dataset version and its food code. Saved in journals, so a new version of the data needs new ids. */
  id: string;
  code: string;
  name: string;
  /** What the person can type for it. Only names for this exact food, never for a dish that has it. */
  words: string;
  state: 'ready' | 'cooked';
  /** Known allergens, or null for a recipe, where we do not know every ingredient. */
  allergens: readonly string[] | null;
  protein: number;
  fat: number;
  carbs: number;
  kcal: number;
};

const row = (code: string, name: string, words: string, [protein, fat, carbs, kcal]: [number, number, number, number], state: LogFood['state'] = 'cooked', allergens: LogFood['allergens'] = null): LogFood => ({
  id: `cofid-2021:${code}`,
  code,
  name,
  words,
  state,
  allergens,
  protein,
  fat,
  carbs,
  kcal,
});

export const logFoods: readonly LogFood[] = [
  row('12-495', 'Plain paneer', 'paneer, panir, पनीर', [26, 24.5, 0.9, 328], 'ready', ['Milk']),
  row('11-1104', 'Plain homemade paratha', 'homemade paratha, homemade parantha, homemade parathas, homemade paranthas, paratha, parathas, parantha, paranthas, पराठा, पराठे, परांठा', [7.8, 14.4, 45.8, 333]),
  row('11-912', 'Mooli paratha', 'mooli paratha, mooli parantha, muli paratha, मूली पराठा', [5.9, 2.3, 33.8, 171]),
  row('11-973', 'Naan', 'naan, naans, नान', [7.8, 7.3, 50.2, 285]),
  row('11-910', 'Peshwari naan', 'peshwari naan, पेशावरी नान', [7.6, 7.9, 39.8, 251]),
  row('11-911', 'Puri', 'puri, puris, poori, pooris, पूरी, पूड़ी', [7.2, 22.3, 36.5, 366]),
  row('15-679', 'Aloo gobi', 'aloo gobi, aloo gobhi, alu gobi, आलू गोभी', [3.3, 6.8, 10.1, 106]),
  row('15-685', 'Bhindi sabzi', 'bhindi sabzi, bhindi ki sabzi, bhindi bhaji, okra bhaji, भिंडी सब्जी, भिंडी की सब्जी', [2.4, 6.4, 7.7, 97]),
  row('12-472', 'Vegetable pulao', 'veg pulao, vegetable pulao, veg pulav, veg pilau, vegetable pilau, वेज पुलाव', [3.3, 1.5, 22.6, 112]),
  row('19-454', 'Chicken biryani', 'chicken biryani, chicken biriyani, चिकन बिरयानी', [8.5, 7.4, 16.6, 163]),
  row('19-591', 'Lamb biryani', 'lamb biryani, lamb biriyani', [7.1, 9.2, 20.9, 195]),
  row('15-528', 'Khichdi with ghee', 'khichdi with ghee, ghee khichdi, khichadi with ghee, घी खिचड़ी', [4.8, 5.2, 27.3, 169]),
  row('15-305', 'Vegetable samosa', 'veg samosa, veg samosas, vegetable samosa, vegetable samosas, वेज समोसा', [5.1, 9.3, 30, 217]),
  row('15-653', 'Vegetable pakora', 'veg pakora, veg pakoras, vegetable pakora, vegetable pakoras, वेज पकोड़ा', [6.4, 14.7, 21.4, 238]),
  row('12-373', 'Sweet lassi', 'sweet lassi, meethi lassi, mithi lassi, मीठी लस्सी', [2.6, 0.9, 12.3, 65], 'ready'),
  row('15-669', 'Aloo baingan', 'aloo baingan, alu baingan, baingan aloo, आलू बैंगन', [1.8, 8.8, 13.4, 135]),
  row('15-671', 'Cabbage sabzi', 'cabbage sabzi, patta gobi sabzi, cabbage bhaji, पत्ता गोभी सब्जी', [2.8, 4.5, 6.8, 77]),
  row('15-678', 'Gobi sabzi', 'gobi sabzi, gobhi sabzi, cauliflower bhaji, गोभी सब्जी', [2.9, 20.1, 5.5, 211]),
  row('15-681', 'Mushroom sabzi', 'mushroom sabzi, mushroom bhaji, mushroom sabji, मशरूम सब्जी', [1.2, 16.6, 4.1, 168]),
  row('15-688', 'Aloo methi', 'aloo methi, alu methi, methi aloo, आलू मेथी', [3.7, 15.9, 18.8, 222]),
  row('15-690', 'Aloo pyaz', 'aloo pyaz, aloo pyaaz, aloo onion, आलू प्याज', [2.1, 10.1, 16.7, 162]),
  row('15-695', 'Aloo palak', 'aloo palak, palak aloo, alu palak, आलू पालक', [3.6, 14.1, 13.4, 192]),
  row('15-694', 'Palak sabzi', 'palak sabzi, palak bhaji, spinach bhaji, पालक सब्जी', [3.3, 6.9, 2.5, 83]),
  row('15-738', 'Lobia curry', 'lobia curry, lobia masala, lobiya curry, लोबिया करी', [8.1, 4.4, 18.4, 139]),
  row('15-739', 'Bombay potato', 'bombay potato, bombay potatoes, bombay aloo, बॉम्बे आलू', [1.8, 6.7, 13.8, 118]),
  row('15-641', 'Chana dal', 'chana dal, chana daal, chane ki dal, चना दाल, चने की दाल', [7.9, 6.1, 17.8, 152]),
  row('15-745', 'Aloo chana', 'aloo chana, aloo chole, chana aloo, आलू चना', [5.9, 5.4, 12.6, 119]),
  row('15-108', 'Punjabi chole', 'punjabi chole, punjabi chhole, punjabi chana masala, पंजाबी छोले', [5.6, 4.9, 12.4, 112]),
  row('19-565', 'Chicken korma', 'chicken korma, chicken qorma, चिकन कोरमा', [14.6, 5.1, 4.6, 127]),
  row('19-296', 'Chicken tikka masala', 'chicken tikka masala, chicken tika masala, चिकन टिक्का मसाला', [12.4, 9.8, 4.9, 156]),
  row('19-567', 'Chicken vindaloo', 'chicken vindaloo, chicken vindalu, चिकन विंदालू', [18.5, 12.5, 2.6, 192]),
  row('19-520', 'Chicken curry', 'chicken curry, chicken kari, चिकन करी', [12.1, 8.9, 5.4, 149]),
  row('15-750', 'Aloo egg curry', 'aloo egg curry, egg potato curry, aloo anda curry, आलू अंडा करी', [7.5, 9.3, 6.5, 138]),
  row('15-754', 'Egg curry', 'egg curry, anda curry, anda kari, अंडा करी', [5.3, 12.2, 4.7, 149]),
  row('15-762', 'Punjabi masoor dal', 'punjabi masoor dal, masoor dal, masoor daal, मसूर दाल', [7.2, 4.6, 19.3, 141]),
  row('15-490', 'Whole moong curry', 'whole moong curry, sabut moong curry, green gram curry, साबुत मूंग करी', [4.2, 2.8, 8.8, 74]),
  row('15-780', 'Toor dal', 'toor dal, arhar dal, tuvar dal, toor daal, तूर दाल, अरहर दाल', [4.6, 5.5, 13.5, 116]),
  row('15-781', 'Aloo matar', 'aloo matar, aloo mattar, matar aloo, आलू मटर', [2.7, 3.7, 13.0, 92]),
  row('15-146', 'Rajma curry', 'rajma curry, punjabi rajma, rajma masala, राजमा करी, राजमा मसाला', [4.7, 5.6, 10.1, 106]),
  row('15-529', 'Khichdi with oil', 'khichdi with oil, oil khichdi, khichadi with oil, तेल खिचड़ी', [4.8, 5.2, 27.0, 169]),
  row('15-827', 'Gobi pakora', 'gobi pakora, gobhi pakora, gobi pakoda, गोभी पकोड़ा', [9.2, 23.9, 18.2, 320]),
  row('15-828', 'Onion pakora', 'onion pakora, pyaz pakora, pyaaz pakoda, onion bhaji, प्याज पकोड़ा', [11.2, 14.7, 24.6, 270]),
  row('15-831', 'Aloo pakora', 'aloo pakora, aloo pakoda, potato pakora, आलू पकोड़ा', [9.2, 19.6, 28.4, 315]),
  row('15-832', 'Palak pakora', 'palak pakora, palak pakoda, spinach pakora, पालक पकोड़ा', [14.6, 22.2, 30.0, 360]),
  row('15-846', 'Mushroom pulao', 'mushroom pulao, mushroom pilau, mushroom pulav, मशरूम पुलाव', [2.5, 3.5, 23.9, 138]),
  row('17-832', 'Raita', 'raita, homemade raita, रायता', [4.4, 2.4, 5.8, 57]),
  row('15-629', 'Saag', 'saag, homemade saag, साग', [3.3, 8.8, 5.0, 111]),
];

export const logFood = (id: string) => logFoods.find((f) => f.id === id);
