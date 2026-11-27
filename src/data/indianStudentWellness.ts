import type {
  BadgeDefinition,
  DailyChallenge,
  SchoolLifeTip,
  SeasonalTip,
  TiffinIdea,
} from '../types/healthBuddy';

export const MANDATORY_DISCLAIMER =
  'I am not a doctor. This is only general wellness advice. Please talk to a parent or doctor for any real health problem.';

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    id: 'water_warrior',
    titleEn: 'Water Warrior',
    titleHi: 'जल योद्धा',
    descEn: 'Reached 8+ glasses of water in a day.',
    descHi: 'एक दिन में 8+ गिलास पानी पिया।',
    colorClass: 'bg-sky-500/12 text-sky-200 border-sky-500/30',
    iconKey: 'droplets',
  },
  {
    id: 'early_sleeper',
    titleEn: 'Early Sleeper',
    titleHi: 'जल्दी सोने वाले',
    descEn: 'Logged 8+ hours of restful sleep or early bedtime.',
    descHi: '8+ घंटे अच्छी नींद या समय पर सोना दर्ज किया।',
    colorClass: 'bg-indigo-500/12 text-indigo-200 border-indigo-500/30',
    iconKey: 'moon',
  },
  {
    id: 'exercise_star',
    titleEn: 'Exercise Star',
    titleHi: 'एक्सरसाइज़ स्टार',
    descEn: 'Completed 3+ days of sports, yoga, or active exercise.',
    descHi: '3+ दिन खेल, योग या शारीरिक गतिविधि पूरी की।',
    colorClass: 'bg-emerald-500/12 text-emerald-200 border-emerald-500/30',
    iconKey: 'dumbbell',
  },
  {
    id: 'stress_free_hero',
    titleEn: 'Stress Free Hero',
    titleHi: 'तनाव-मुक्त हीरो',
    descEn: 'Took mindful screen-free breaks for a calm mind.',
    descHi: 'शांत मन के लिए स्क्रीन-फ्री और रिलैक्स ब्रेक लिया।',
    colorClass: 'bg-teal-500/12 text-teal-200 border-teal-500/30',
    iconKey: 'sparkles',
  },
  {
    id: 'tiffin_champ',
    titleEn: 'Healthy Meal Champ',
    titleHi: 'हेल्दी भोजन चैंप',
    descEn: 'Enjoyed nutritious homemade Indian meals 3+ days.',
    descHi: '3+ दिन घर का पौष्टिक भारतीय भोजन खाया।',
    colorClass: 'bg-amber-500/12 text-amber-200 border-amber-500/30',
    iconKey: 'utensils',
  },
  {
    id: 'streak_master',
    titleEn: '5-Day Streak Hero',
    titleHi: '5-दिन स्ट्रीक हीरो',
    descEn: 'Kept a 5-day healthy habit streak going strong!',
    descHi: 'लगातार 5 दिनों तक हेल्दी आदतों की स्ट्रीक बनाए रखी!',
    colorClass: 'bg-orange-500/12 text-orange-200 border-orange-500/30',
    iconKey: 'flame',
  },
];

export const DAILY_CHALLENGES: DailyChallenge[] = [
  {
    id: 'hydrate_fruit',
    points: 25,
    titleEn: 'Hydration & Fruit Boost',
    titleHi: 'पानी और ताज़ा फल बूस्ट',
    descEn: 'Finish 8 glasses of water today and eat 1 serving of fresh fruit.',
    descHi: 'आज 8 गिलास पानी पिएं और 1 ताज़ा फल ज़रूर खाएं।',
  },
  {
    id: 'posture_stretch',
    points: 25,
    titleEn: 'Hourly Posture Stretch',
    titleHi: 'हर घंटे पॉश्चर स्ट्रेच',
    descEn: 'Stand up, roll your shoulders, and gently stretch your back every hour.',
    descHi: 'हर घंटे उठकर कंधे घुमाएं और पीठ की हल्की स्ट्रेचिंग करें।',
  },
  {
    id: 'no_screen_sleep',
    points: 30,
    titleEn: '30-Min Screen-Free Bedtime',
    titleHi: 'सोने से 30 मिनट पहले स्क्रीन बंद',
    descEn: 'Keep phones and TV off 30 minutes before sleeping tonight.',
    descHi: 'रात को सोने से 30 मिनट पहले फ़ोन और टीवी बंद रखें।',
  },
  {
    id: 'outdoor_play',
    points: 25,
    titleEn: '30 Mins Sunshine & Movement',
    titleHi: '30 मिनट धूप और व्यायाम',
    descEn: 'Play your favourite outdoor sport, cycle, or walk briskly for 30 minutes.',
    descHi: 'अपना पसंदीदा खेल खेलें, साइकिल चलाएं या 30 मिनट तेज़ चलें।',
  },
  {
    id: 'canteen_swap',
    points: 25,
    titleEn: 'Smart Snack Swap',
    titleHi: 'स्मार्ट स्नैक बदलाव',
    descEn: 'Pick roasted chana, fruit, or nimbu pani instead of fried chips or soda.',
    descHi: 'तले चिप्स या कोल्ड ड्रिंक की जगह भुना चना, फल या नींबू पानी चुनें।',
  },
  {
    id: 'deep_breath',
    points: 20,
    titleEn: '5-Minute Calm Breathing',
    titleHi: '5 मिनट शांत गहरी सांस',
    descEn: 'Take 10 slow deep breaths to relax your body and calm your mind.',
    descHi: 'मन और शरीर को तरोताज़ा रखने के लिए 10 गहरी शांत सांसें लें।',
  },
  {
    id: 'homemade_tiffin',
    points: 30,
    titleEn: 'Rainbow Homemade Meal',
    titleHi: 'रंग-बिरंगा घर का भोजन',
    descEn: 'Add at least 2 colourful veggies or sprouts to your lunch today.',
    descHi: 'आज अपने लंच में कम से कम 2 रंगीन सब्ज़ियां या स्प्राउट्स शामिल करें।',
  },
];

export const INDIAN_TIFFIN_IDEAS: TiffinIdea[] = [
  {
    id: 'veg_poha',
    nameEn: 'Vegetable Poha with Roasted Peanuts',
    nameHi: 'मूंगफली और सब्ज़ियों वाला पोहा',
    prepTime: '12 mins',
    bestForEn: 'Light morning energy without feeling sluggish',
    bestForHi: 'सुबह हल्की और ताज़ा ऊर्जा के लिए बेहतरीन नाश्ता',
    benefitsEn:
      'Flattened rice gives gentle energy while peas, carrots, and peanuts add crunch, fibre, and plant protein.',
    benefitsHi:
      'पोहा भारीपन लाए बिना ऊर्जा देता है; मटर, गाजर और मूंगफली फाइबर व प्रोटीन बढ़ाते हैं।',
    examFriendly: false,
  },
  {
    id: 'moong_cheela',
    nameEn: 'Moong Dal Cheela + Mint Chutney',
    nameHi: 'मूंग दाल चीला और पुदीना चटनी',
    prepTime: '15 mins',
    bestForEn: 'Protein-rich balanced meal for active days',
    bestForHi: 'सक्रिय दिनों के लिए प्रोटीन से भरपूर संतुलित भोजन',
    benefitsEn:
      'Yellow moong dal is easy to digest and keeps you satisfied, while grated paneer or spinach adds extra iron.',
    benefitsHi:
      'मूंग दाल पचने में हल्की होती है और पेट भरा रखती है; पनीर या पालक आयरन बढ़ाते हैं।',
    examFriendly: false,
  },
  {
    id: 'idli_sambar',
    nameEn: 'Mini Steamed Idli & Veggie Sambar',
    nameHi: 'मिनी इडली और सब्ज़ियों वाला सांभर',
    prepTime: '15 mins',
    bestForEn: 'Gut-friendly steamed meal',
    bestForHi: 'पाचन के लिए हल्का और पौष्टिक भोजन',
    benefitsEn:
      'Steamed and fermented batter supports healthy digestion and leaves you feeling light and energized.',
    benefitsHi:
      'भाप में बनी इडली पेट के लिए हल्की होती है और दिन भर ताज़गी बनाए रखती है।',
    examFriendly: false,
  },
  {
    id: 'paneer_paratha',
    nameEn: 'Paneer & Methi Chapati Roll + Curd',
    nameHi: 'पनीर-मेथी रोटी रोल और दही',
    prepTime: '15 mins',
    bestForEn: 'High-calcium meal for strength & recovery',
    bestForHi: 'ताकत और कैल्शियम के लिए बढ़िया भोजन',
    benefitsEn:
      'Whole-wheat chapati with homemade paneer bhurji provides calcium and steady strength without excess oil.',
    benefitsHi:
      'गेहूं की रोटी और घर का पनीर बिना ज़्यादा तेल के कैल्शियम और ताकत देता है।',
    examFriendly: false,
  },
  {
    id: 'sprouts_chaat',
    nameEn: 'Moong Sprouts, Corn & Cucumber Chaat',
    nameHi: 'अंकुरित मूंग, कॉर्न और खीरे की चाट',
    prepTime: '8 mins',
    bestForEn: 'Refreshing evening snack',
    bestForHi: 'शाम के लिए ताज़गी भरा हेल्दी स्नैक',
    benefitsEn:
      'Fresh lemon juice helps absorb plant iron and keeps afternoon tiredness away naturally.',
    benefitsHi:
      'नींबू के रस के साथ अंकुरित मूंग थकान दूर रखता है और आयरन सोखने में मदद करता है।',
    examFriendly: false,
  },
  {
    id: 'upma_fruit',
    nameEn: 'Veggie Suji Upma + Seasonal Fruit Bowl',
    nameHi: 'वेजिटेबल सूजी उपमा + मौसमी फल',
    prepTime: '12 mins',
    bestForEn: 'Balanced everyday nutrition',
    bestForHi: 'रोज़मर्रा के लिए संतुलित और स्वादिष्ट भोजन',
    benefitsEn:
      'Pair warm veggie upma with guava, banana, or orange slices for natural vitamins and lasting energy.',
    benefitsHi:
      'गर्म उपमा के साथ अमरूद, केला या संतरा खाने से प्राकृतिक विटामिन और अच्छी ऊर्जा मिलती है।',
    examFriendly: false,
  },
];

export const SCHOOL_LIFE_TIPS: SchoolLifeTip[] = [
  {
    id: 'sitting_hours',
    categoryEn: 'Posture & Screen Care',
    categoryHi: 'सही पॉश्चर और आंखों की देखभाल',
    headlineEn: 'Protect your back, neck & eyes during long sitting hours',
    headlineHi: 'लंबे समय तक बैठने के दौरान पीठ, गर्दन और आंखों की रक्षा करें',
    pointsEn: [
      'Sit with both feet flat on the floor and keep your lower back comfortably supported.',
      'Follow the 20-20-20 eye rule: every 20 minutes, look 20 feet away for 20 seconds.',
      'Stand up once every hour to roll your shoulders and stretch your neck gently.',
    ],
    pointsHi: [
      'दोनों पैर ज़मीन पर सीधे रखकर और कमर को सहारा देकर आराम से बैठें।',
      'आंखों के लिए 20-20-20 नियम अपनाएं: हर 20 मिनट में 20 सेकंड के लिए दूर बाहर देखें।',
      'हर घंटे उठकर कंधे घुमाएं और गर्दन को हल्का स्ट्रेच करें।',
    ],
    iconKey: 'chair',
  },
  {
    id: 'bag_weight',
    categoryEn: 'Shoulder & Spine Comfort',
    categoryHi: 'कंधे और रीढ़ की देखभाल',
    headlineEn: 'Carry weight evenly so your shoulders stay pain-free',
    headlineHi: 'सामान संतुलित तरीके से उठाएं ताकि कंधों में दर्द न हो',
    pointsEn: [
      'Use both padded straps when carrying a backpack instead of hanging it on one shoulder.',
      'Keep heavier items closer to your back so your posture stays upright.',
      'Do simple chest-opener and shoulder-roll stretches after getting home.',
    ],
    pointsHi: [
      'बैकपैक हमेशा दोनों कंधों पर पहनें — एक तरफ भार डालने से बचें।',
      'भारी सामान पीठ के सबसे पास रखें ताकि शरीर का संतुलन बना रहे।',
      'घर आने के बाद कंधों को घुमाएं और हल्की स्ट्रेचिंग करें।',
    ],
    iconKey: 'backpack',
  },
  {
    id: 'canteen_choices',
    categoryEn: 'Smart Snack & Drink Swaps',
    categoryHi: 'स्मार्ट स्नैक और ड्रिंक विकल्प',
    headlineEn: 'Choose steady natural energy instead of sudden sugar crashes',
    headlineHi: 'तेज़ शुगर क्रैश से बचने के लिए प्राकृतिक और हल्का स्नैक चुनें',
    pointsEn: [
      'Choose nimbu pani, chaas (buttermilk), coconut water, or plain water over fizzy sodas.',
      'Pick roasted makhana, boiled corn, sprouts, or fruit over deep-fried snacks every day.',
      'Enjoy fried treats only occasionally while keeping daily meals balanced.',
    ],
    pointsHi: [
      'फ़िज़ी कोल्ड ड्रिंक की जगह नींबू पानी, छाछ, नारियल पानी या सादा पानी चुनें।',
      'रोज़ तली चीज़ों के बजाय भुना मखाना, भुट्टा, स्प्राउट्स या फल चुनें।',
      'तले हुए स्नैक्स कभी-कभी खाएं और रोज़ का भोजन संतुलित रखें।',
    ],
    iconKey: 'store',
  },
  {
    id: 'pe_period',
    categoryEn: 'Sports & Active Play',
    categoryHi: 'खेलकूद और सक्रिय दिनचर्या',
    headlineEn: 'Warm up, stay hydrated, and protect your joints while playing',
    headlineHi: 'खेलते समय वॉर्म-अप करें, पानी पिएं और जोड़ों को सुरक्षित रखें',
    pointsEn: [
      'Do 3–5 minutes of ankle rotations, arm circles, and light jogging before playing sports.',
      'Take small sips of water before and after outdoor exercise instead of gulping at once.',
      'Wear well-fitting, supportive shoes to prevent ankle twists.',
    ],
    pointsHi: [
      'खेल शुरू करने से पहले 3–5 मिनट हल्का वॉर्म-अप और स्ट्रेचिंग ज़रूर करें।',
      'व्यायाम से पहले और बाद में एक साथ ज़्यादा पानी पीने के बजाय घूंट-घूंट कर पानी पिएं।',
      'मोच से बचने के लिए सही फ़िटिंग वाले आरामदायक स्पोर्ट्स शूज़ पहनें।',
    ],
    iconKey: 'trophy',
  },
];

export const SEASONAL_TIPS: SeasonalTip[] = [
  {
    season: 'summer',
    titleEn: 'Summer & Heatwave Care',
    titleHi: 'गर्मी और लू से बचाव',
    monthsEn: 'March – June',
    monthsHi: 'मार्च – जून',
    dosEn: [
      'Carry a water bottle and sip nimbu pani, coconut water, or chaas after outdoor time.',
      'Wear breathable light cotton clothes and use shade or a cap in strong afternoon sun.',
      'Eat hydrating fruits like watermelon, cucumber, mango, and muskmelon.',
    ],
    dosHi: [
      'पानी की बोतल साथ रखें और बाहर से आने के बाद नींबू पानी, नारियल पानी या छाछ पिएं।',
      'हल्के सूती कपड़े पहनें और दोपहर की तेज़ धूप में टोपी या छांव का इस्तेमाल करें।',
      'तरबूज, खीरा, आम और खरबूजे जैसे पानी से भरपूर फल खाएं।',
    ],
    avoidEn: [
      'Avoid ice-cold sugary drinks immediately after being in hot sun.',
      'Never skip a light breakfast before stepping out in summer heat.',
    ],
    avoidHi: [
      'धूप से आकर तुरंत बहुत ठंडे मीठे कोल्ड ड्रिंक न पिएं।',
      'गर्मियों में सुबह बिना हल्का नाश्ता किए बाहर न निकलें।',
    ],
  },
  {
    season: 'monsoon',
    titleEn: 'Monsoon Wellness & Hygiene',
    titleHi: 'मानसून में सेहत और सफाई',
    monthsEn: 'July – September',
    monthsHi: 'जुलाई – सितंबर',
    dosEn: [
      'Drink only clean filtered or boiled water.',
      'Dry wet shoes and socks promptly so your feet stay clean and comfortable.',
      'Wash hands thoroughly with soap before meals and after returning home.',
    ],
    dosHi: [
      'हमेशा साफ़ फ़िल्टर्ड या उबला हुआ पानी ही पिएं।',
      'गीले जूते-मोज़े जल्दी सुखाएं ताकि पैरों में इन्फेक्शन न हो।',
      'खाना खाने से पहले और बाहर से घर आकर साबुन से अच्छी तरह हाथ धोएं।',
    ],
    avoidEn: [
      'Avoid uncovered roadside cut fruits or stagnant puddles.',
      'Do not sit in damp clothes inside air-conditioned rooms.',
    ],
    avoidHi: [
      'सड़क किनारे खुले रखे कटे फल या जमा पानी से बचें।',
      'भीगे हुए कपड़ों में देर तक एसी या ठंडे कमरे में न बैठें।',
    ],
  },
  {
    season: 'winter',
    titleEn: 'Winter Immunity & Morning Energy',
    titleHi: 'सर्दियों में ऊर्जा और इम्युनिटी',
    monthsEn: 'November – February',
    monthsHi: 'नवंबर – फरवरी',
    dosEn: [
      'Spend 15 minutes in gentle morning sunlight for natural Vitamin D.',
      'Include amla, oranges, peanuts, jaggery (gur), til, and warm homemade dal-soup.',
      'Keep drinking water regularly — even in winter, your body needs steady hydration.',
    ],
    dosHi: [
      'विटामिन डी के लिए सुबह 15 मिनट हल्की धूप में ज़रूर बैठें या टहलें।',
      'आंवला, संतरा, मूंगफली, गुड़, तिल और गर्म दाल-सूप डाइट में शामिल करें।',
      'सर्दियों में प्यास कम लगने पर भी पानी पीते रहें — शरीर को हाइड्रेशन की ज़रूरत होती है।',
    ],
    avoidEn: [
      'Avoid stepping out in chilly morning air without warm layers.',
      'Avoid staying up too late scrolling on screens under blankets.',
    ],
    avoidHi: [
      'सुबह की ठंडी हवा में बिना गर्म कपड़ों के बाहर न निकलें।',
      'देर रात तक रज़ाई में स्क्रीन देखकर अपनी नींद खराब न करें।',
    ],
  },
];

export function getTodaysChallenge(): DailyChallenge {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return DAILY_CHALLENGES[dayOfYear % DAILY_CHALLENGES.length];
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPastDateKeys(days: number): string[] {
  const keys: string[] = [];
  const base = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    keys.push(`${y}-${m}-${d}`);
  }
  return keys;
}
